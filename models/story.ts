import "server-only"
import {and,asc,count,desc,eq,exists,gt,inArray,isNull,lte,max,ne,not,notInArray,or,sql} from "drizzle-orm"
import {getDatabase,type Database} from "@/database"
import {storiesTable as s,editionsTable as e,chaptersTable as c,contributorsTable as co,storyContributorsTable as sc,storyGenresTable as sg,genresTable as g,storyTagsTable as st,tagsTable as t,storyLocalizationsTable as loc,novelCharactersTable as nc,novelGlossaryEntriesTable as ng,readerEditorsTable as re,readerGroupMembersTable as gm,userTable} from "@/database/schema"
import type {z} from "@gorth-com/structure/cores/zod"
import {readerPageQuery,storyInput,storyUpdate,publicationAction,referenceInput} from "@/schemas/reader"
import {rawReaderRows,rawReaderColumns,rawReaderError,rawCheckReaderEditor,type ReaderActor,rawCheckReaderOwner,rawAppendReaderEvent,rawLockReaderActor,type ReaderTransaction} from "@/models/index"
import {hasReaderPreferenceByUserIdWithMatureAccess} from "@/models/reader-preference"
import {rawFilterReaderPolicy,rawAssertReaderWriteAllowed} from "@/services/reader-policy"
import {rawInspectReaderAssets} from "@/services/reader-media"

export function rawPublicReaderStory(){return and(isNull(s.deletedAt),eq(s.publishingState,"published"),ne(s.status,"draft"),lte(s.publishedAt,sql`clock_timestamp()`),ne(s.rightsStatus,"unknown"))!}
export function rawPublicReaderChapter(){return and(isNull(c.deletedAt),eq(c.status,"published"),lte(c.availableAt,sql`clock_timestamp()`),eq(c.isPremium,false))!}
function selection(db=getDatabase()){
 const authors=db.select({value:sql`jsonb_agg(jsonb_build_object('id',${co.id},'slug',${co.slug},'name',${co.name},'biography',${co.biography}))`}).from(sc).innerJoin(co,eq(co.id,sc.contributorId)).where(and(eq(sc.storyId,s.id),eq(sc.role,"author"),isNull(co.deletedAt)))
 const genres=db.select({value:sql`jsonb_agg(${g.name})`}).from(sg).innerJoin(g,eq(g.id,sg.genreId)).where(eq(sg.storyId,s.id))
 const tags=db.select({value:sql`jsonb_agg(${t.name})`}).from(st).innerJoin(t,eq(t.id,st.tagId)).where(eq(st.storyId,s.id))
 const chapters=db.select({value:count()}).from(c).innerJoin(e,eq(e.id,c.editionId)).where(and(eq(e.storyId,s.id),isNull(e.deletedAt),rawPublicReaderChapter()))
 return {id:s.id,slug:s.slug,title:s.title,description:s.description,type:s.type,status:s.status,rating:s.rating,direction:s.direction,releaseYear:s.releaseYear,originalLanguageCode:s.originalLanguageCode,publishedAt:s.publishedAt,createdAt:s.createdAt,updatedAt:s.updatedAt,version:s.version,publishingState:s.publishingState,rightsStatus:s.rightsStatus,rightsStatement:s.rightsStatement,sourceUrl:s.sourceUrl,ownerId:s.ownerUserId,coverUrl:sql`case when ${s.coverAssetId} is not null then '/internal/reader/cover/'||${s.id}::text else null end`,authors:sql`coalesce((${authors}),'[]'::jsonb)`,genres:sql`coalesce((${genres}),'[]'::jsonb)`,tags:sql`coalesce((${tags}),'[]'::jsonb)`,chapterCount:sql`(${chapters})`}
}
export async function rawListReaderCatalog(actor:ReaderActor|null,input:z.input<typeof readerPageQuery>={}){
 const q=readerPageQuery.parse(input),adult=await hasReaderPreferenceByUserIdWithMatureAccess(actor?.id),db=getDatabase()
 const tagMatch=(tag:string)=>or(exists(db.select({id:st.storyId}).from(st).innerJoin(t,eq(t.id,st.tagId)).where(and(eq(st.storyId,s.id),sql`lower(${t.name})=lower(${tag})`))),exists(db.select({id:sg.storyId}).from(sg).innerJoin(g,eq(g.id,sg.genreId)).where(and(eq(sg.storyId,s.id),sql`lower(${g.name})=lower(${tag})`))))!
 const where=and(rawPublicReaderStory(),adult?undefined:inArray(s.rating,["everyone","teen"]),q.collection?(q.collection==="novel"?inArray(s.type,["novel","web_novel","light_novel"]):notInArray(s.type,["novel","web_novel","light_novel"])):undefined,q.type?eq(s.type,q.type):undefined,q.status?eq(s.status,q.status):undefined,q.rating?eq(s.rating,q.rating):undefined,q.year?eq(s.releaseYear,q.year):undefined,
 q.language?exists(db.select({id:e.id}).from(e).where(and(eq(e.storyId,s.id),eq(e.languageCode,q.language),isNull(e.deletedAt)))):undefined,
 q.author?exists(db.select({id:sc.storyId}).from(sc).innerJoin(co,eq(co.id,sc.contributorId)).where(and(eq(sc.storyId,s.id),or(eq(sql<string>`${co.id}::text`,q.author),eq(co.slug,q.author))))):undefined,
 q.group?exists(db.select({id:e.id}).from(e).where(and(eq(e.storyId,s.id),eq(e.translationGroupId,q.group),isNull(e.deletedAt)))):undefined,
 or(sql`strpos(lower(${s.title}||' '||coalesce(${s.description},'')),lower(${q.q}))>0`,exists(db.select({id:loc.id}).from(loc).where(and(eq(loc.storyId,s.id),sql`strpos(lower(${loc.title}||' '||array_to_string(${loc.alternativeTitles},' ')),lower(${q.q}))>0`)))),
 ...q.tags.split(",").map(x=>x.trim()).filter(Boolean).map(tagMatch),...q.exclude.split(",").map(x=>x.trim()).filter(Boolean).map(x=>not(tagMatch(x))))
 const latest=db.select({value:max(c.publishedAt)}).from(c).innerJoin(e,eq(e.id,c.editionId)).where(and(eq(e.storyId,s.id),isNull(e.deletedAt),rawPublicReaderChapter()))
 const order=q.sort==="title"?[asc(s.title),asc(s.id)]:q.sort==="created"?[desc(s.createdAt),desc(s.id)]:q.sort==="latest"?[sql`(${latest}) desc nulls last`,desc(s.id)]:[desc(s.updatedAt),desc(s.id)]
 const [rows,totals]=await Promise.all([rawReaderRows(db.select(selection(db)).from(s).where(where).orderBy(...order).limit(q.limit+1).offset((q.page-1)*q.limit)),db.select({total:count()}).from(s).where(where)])
 return {items:await rawFilterReaderPolicy(rows.slice(0,q.limit)),total:Number(totals[0].total),page:q.page,totalPages:Math.max(1,Math.ceil(Number(totals[0].total)/q.limit)),hasMore:rows.length>q.limit}
}
export async function rawGetReaderStory(actor:ReaderActor|null,id:string,preview=false){
 const adult=await hasReaderPreferenceByUserIdWithMatureAccess(actor?.id),db=getDatabase()
 if(preview){if(!actor)rawReaderError(401,"unauthorized");await rawCheckReaderEditor(actor,id)}
 const [story]=await rawReaderRows(db.select(selection(db)).from(s).where(and(eq(s.id,id),preview?isNull(s.deletedAt):and(rawPublicReaderStory(),adult?undefined:inArray(s.rating,["everyone","teen"])))))
 if(!story||(!preview&&!(await rawFilterReaderPolicy([story])).length))rawReaderError(404,"story_not_found")
 const editions=await rawReaderRows(db.select({id:e.id,slug:e.slug,storyId:e.storyId,title:e.title,languageCode:e.languageCode,type:e.type,isPrimary:e.isPrimary,groupId:e.translationGroupId}).from(e).where(and(eq(e.storyId,id),isNull(e.deletedAt),preview?undefined:exists(db.select({id:c.id}).from(c).where(and(eq(c.editionId,e.id),rawPublicReaderChapter()))))).orderBy(desc(e.isPrimary),asc(e.createdAt),asc(e.id)))
 return {publication:story,editions,...(preview&&actor?{permissions:{manage:actor.isAdmin||story.ownerId===actor.id}}:{})}
}
export async function rawReaderReferences(actor:ReaderActor|null,storyId:string,kind:"character"|"glossary",page=1){
 await rawGetReaderStory(actor,storyId);const db=getDatabase()
 if(kind==="character")return {data:await rawReaderRows(db.select({id:nc.id,slug:nc.slug,name:nc.name,description:nc.description,spoilerChapterId:nc.firstAppearanceChapterId}).from(nc).where(and(eq(nc.storyId,storyId),or(isNull(nc.firstAppearanceChapterId),exists(db.select({id:c.id}).from(c).where(and(eq(c.id,nc.firstAppearanceChapterId),rawPublicReaderChapter())))))).orderBy(asc(nc.name),asc(nc.id)).limit(50).offset((page-1)*50))}
 return {data:await rawReaderRows(db.select({id:ng.id,name:ng.term,description:ng.definition,spoilerChapterId:ng.spoilerChapterId}).from(ng).where(and(eq(ng.storyId,storyId),or(isNull(ng.spoilerChapterId),exists(db.select({id:c.id}).from(c).where(and(eq(c.id,ng.spoilerChapterId),rawPublicReaderChapter())))))).orderBy(asc(ng.term),asc(ng.id)).limit(50).offset((page-1)*50))}
}
export async function rawCreateReaderStory(actor:ReaderActor,input:z.infer<typeof storyInput>){
 await rawAssertReaderWriteAllowed(actor);const v=storyInput.parse(input)
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx)
  const [rate]=await tx.select({n:count()}).from(s).where(and(eq(s.ownerUserId,actor.id),gt(s.createdAt,sql`clock_timestamp()-interval '1 hour'`)))
  if(Number(rate.n)>=20)rawReaderError(429,"publishing_rate_limited")
  const [story]=await tx.insert(s).values({ownerUserId:actor.id,slug:v.slug,title:v.title,description:v.description,type:v.type,status:v.status,rating:v.rating,direction:v.direction,originalLanguageCode:v.language,releaseYear:v.releaseYear??null,rightsStatus:v.rightsStatus,rightsStatement:v.rightsStatement,sourceUrl:v.sourceUrl||null}).returning({id:s.id,version:s.version})
  const [existing]=await tx.select({id:co.id}).from(co).where(and(eq(co.ownerUserId,actor.id),eq(co.kind,"person"),isNull(co.deletedAt))).orderBy(asc(co.createdAt),asc(co.id)).limit(1)
  let authorId=existing?.id
  if(!authorId){const [user]=await tx.select({name:userTable.name}).from(userTable).where(eq(userTable.id,actor.id));const [author]=await tx.insert(co).values({ownerUserId:actor.id,kind:"person",slug:"author-"+actor.id,name:user.name}).returning({id:co.id});authorId=author.id}
  await tx.insert(sc).values({storyId:story.id,contributorId:authorId,role:"author"}).onConflictDoNothing()
  for(const genreId of v.genreIds)await tx.insert(sg).values({storyId:story.id,genreId}).onConflictDoNothing()
  for(const tagId of v.tagIds)await tx.insert(st).values({storyId:story.id,tagId}).onConflictDoNothing()
  for(const contributorId of v.contributorIds)await tx.insert(sc).values({storyId:story.id,contributorId,role:"author"}).onConflictDoNothing()
  await rawAppendReaderEvent(tx,"story",story.id,1,"story.updated",actor.id);return story
 })
}
export async function rawUpdateReaderStory(actor:ReaderActor,id:string,input:z.infer<typeof storyUpdate>){
 await rawAssertReaderWriteAllowed(actor);const v=storyUpdate.parse(input)
 if(v.coverAssetId)await rawInspectReaderAssets([v.coverAssetId],actor.subject)
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx);await rawCheckReaderOwner(actor,id,tx)
  const [updated]=await tx.update(s).set({slug:v.slug,type:v.type,direction:v.direction,originalLanguageCode:v.language,releaseYear:v.releaseYear??undefined,title:v.title,description:v.description,status:v.status,rating:v.rating,rightsStatus:v.rightsStatus,rightsStatement:v.rightsStatement,sourceUrl:v.sourceUrl===undefined?undefined:v.sourceUrl||null,coverAssetId:v.coverAssetId,publishingState:sql`case when ${s.publishingState}='published' then 'draft' else ${s.publishingState} end`,version:sql`${s.version}+1`,updatedAt:sql`clock_timestamp()`}).where(and(eq(s.id,id),eq(s.version,v.version))).returning({id:s.id,version:s.version})
  if(!updated)rawReaderError(409,"story_version_conflict")
  if(v.genreIds!==undefined){await tx.delete(sg).where(eq(sg.storyId,id));for(const genreId of v.genreIds)await tx.insert(sg).values({storyId:id,genreId}).onConflictDoNothing()}
  if(v.tagIds!==undefined){await tx.delete(st).where(eq(st.storyId,id));for(const tagId of v.tagIds)await tx.insert(st).values({storyId:id,tagId}).onConflictDoNothing()}
  if(v.contributorIds!==undefined){await tx.delete(sc).where(and(eq(sc.storyId,id),eq(sc.role,"author")));for(const contributorId of v.contributorIds)await tx.insert(sc).values({storyId:id,contributorId,role:"author"}).onConflictDoNothing()}
  await rawAppendReaderEvent(tx,"story",id,updated.version,"story.updated",actor.id);return updated
 })
}
export async function rawPublishReaderStory(actor:ReaderActor,id:string,input:z.infer<typeof publicationAction>){
 await rawAssertReaderWriteAllowed(actor);const v=publicationAction.parse(input)
 if(!["publish","hide","remove"].includes(v.action))rawReaderError(400,"unsupported_story_action")
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx);const story=await rawCheckReaderOwner(actor,id,tx)
  if(v.action==="publish"){if(story.rights_status==="unknown"||!String(story.rights_statement).trim()||story.status==="draft")rawReaderError(409,"rights_and_series_status_required");if(story.rights_status!=="owned"&&(!story.source_url||!actor.isAdmin))rawReaderError(403,"licensed_content_review_required")}
  const [row]=await tx.update(s).set({publishingState:v.action==="publish"?"published":v.action==="hide"?"hidden":"removed",publishedAt:v.action==="publish"?sql`clock_timestamp()`:s.publishedAt,version:sql`${s.version}+1`,updatedAt:sql`clock_timestamp()`}).where(and(eq(s.id,id),eq(s.version,v.version))).returning({id:s.id,version:s.version})
  if(!row)rawReaderError(409,"story_version_conflict");await rawAppendReaderEvent(tx,"story",id,row.version,"story.updated",actor.id);return row
 })
}
export async function rawTouchReaderMetadata(tx:ReaderTransaction,actor:ReaderActor,storyId:string,version:number){
 const [story]=await tx.update(s).set({version:sql`${s.version}+1`,publishingState:sql`case when ${s.publishingState}='published' then 'draft' else ${s.publishingState} end`,updatedAt:sql`clock_timestamp()`}).where(and(eq(s.id,storyId),eq(s.version,version))).returning({version:s.version})
 if(!story)rawReaderError(409,"story_version_conflict");await rawAppendReaderEvent(tx,"story",storyId,story.version,"story.updated",actor.id);return story
}
export async function rawListReaderStudio(actor:ReaderActor,page=1){
 const db=getDatabase();return {data:await rawReaderRows(db.selectDistinct({id:s.id,title:s.title,slug:s.slug,version:s.version,publishingState:s.publishingState,rightsStatus:s.rightsStatus,ownerId:s.ownerUserId}).from(s).where(and(isNull(s.deletedAt),actor.isAdmin?undefined:or(eq(s.ownerUserId,actor.id),exists(db.select({id:re.id}).from(re).where(and(eq(re.storyId,s.id),or(eq(re.userId,actor.id),exists(db.select({id:gm.id}).from(gm).where(and(eq(gm.groupId,re.groupId),eq(gm.userId,actor.id))))))))))).orderBy(asc(s.title),asc(s.id)).limit(40).offset((page-1)*40))}
}
export async function rawCreateReaderReference(actor:ReaderActor,storyId:string,input:z.infer<typeof referenceInput>){
 const v=referenceInput.parse(input);await rawAssertReaderWriteAllowed(actor);await rawCheckReaderEditor(actor,storyId,v.language);const db=getDatabase()
 if(v.spoilerChapterId){const [chapter]=await db.select({id:c.id}).from(c).innerJoin(e,eq(e.id,c.editionId)).where(and(eq(c.id,v.spoilerChapterId),eq(e.storyId,storyId)));if(!chapter)rawReaderError(400,"spoiler_story_mismatch")}
 const [row]=v.kind==="character"?await db.insert(nc).values({storyId,slug:v.slug??crypto.randomUUID(),name:v.name,description:v.description,firstAppearanceChapterId:v.spoilerChapterId}).returning({id:nc.id}):await db.insert(ng).values({storyId,term:v.name,normalizedTerm:v.name.toLowerCase(),languageCode:v.language,definition:v.description,spoilerChapterId:v.spoilerChapterId}).returning({id:ng.id})
 return row
}
export async function rawRequireStoryById(id:string,tx:Database|ReaderTransaction=getDatabase()){
 const [story]=await rawReaderRows(tx.select(rawReaderColumns(s)).from(s).where(and(eq(s.id,id),isNull(s.deletedAt))))
 if(!story)rawReaderError(404,"story_not_found");return story
}
export async function rawGetReaderPolicyOwners(ids:string[]){
 const db=getDatabase()
 const [stories,chapters]=await Promise.all([
  db.select({id:s.id,external_user_id:userTable.externalUserId}).from(s).leftJoin(userTable,eq(userTable.id,s.ownerUserId)).where(inArray(s.id,ids)),
  db.select({id:c.id,external_user_id:userTable.externalUserId}).from(c).innerJoin(e,eq(e.id,c.editionId)).innerJoin(s,eq(s.id,e.storyId)).leftJoin(userTable,eq(userTable.id,s.ownerUserId)).where(inArray(c.id,ids)),
 ])
 return [...stories,...chapters]
}
export async function rawGetReaderCoverAsset(id:string){
 const [row]=await getDatabase().select({cover_asset_id:s.coverAssetId}).from(s).where(eq(s.id,id));return row
}
