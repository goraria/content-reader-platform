import "server-only"
import {and,eq,isNull,sql} from "drizzle-orm"
import {getDatabase,type Database} from "@/database"
import {editionsTable as table,contributorsTable} from "@/database/schema"
import type {z} from "@gorth-com/structure/cores/zod"
import {editionInput,editionUpdate} from "@/schemas/reader"
import {rawReaderRows,rawReaderColumns,rawReaderError,type ReaderActor,rawCheckReaderOwner,rawLockReaderActor,type ReaderTransaction} from "@/models/index"
import {rawAssertReaderWriteAllowed} from "@/services/reader-policy"
import {rawTouchReaderMetadata} from "@/models/story"
async function requireGroup(tx:ReaderTransaction,id:string){
 const [g]=await tx.select({id:contributorsTable.id}).from(contributorsTable).where(and(eq(contributorsTable.id,id),eq(contributorsTable.kind,"group"),isNull(contributorsTable.deletedAt)))
 if(!g)rawReaderError(404,"group_not_found")
}
export async function rawCreateReaderEdition(actor:ReaderActor,storyId:string,input:z.infer<typeof editionInput>){
 await rawAssertReaderWriteAllowed(actor);const v=editionInput.parse(input)
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx);await rawCheckReaderOwner(actor,storyId,tx)
  if(v.groupId)await requireGroup(tx,v.groupId)
  const [existing]=await tx.select({id:table.id}).from(table).where(and(eq(table.storyId,storyId),isNull(table.deletedAt))).limit(1)
  const [e]=await tx.insert(table).values({storyId,slug:v.slug,title:v.title,languageCode:v.language,type:v.type,translationGroupId:v.groupId,isPrimary:!existing}).returning({id:table.id})
  return e
 })
}
export async function rawUpdateReaderEdition(actor:ReaderActor,id:string,input:z.infer<typeof editionUpdate>){
 const v=editionUpdate.parse(input);await rawAssertReaderWriteAllowed(actor)
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx);const e=await rawRequireEditionById(id,tx)
  await rawCheckReaderOwner(actor,String(e.story_id),tx)
  if(v.groupId)await requireGroup(tx,v.groupId)
  const root=await rawTouchReaderMetadata(tx,actor,String(e.story_id),v.version)
  await tx.update(table).set({title:v.title??e.title as string,slug:v.slug??e.slug as string,languageCode:v.language??e.language_code as string,type:v.type??e.type as typeof table.$inferSelect.type,translationGroupId:(v.groupId===undefined?e.translation_group_id:v.groupId) as string|null,updatedAt:sql`clock_timestamp()`}).where(eq(table.id,id))
  return {id,version:root.version}
 })
}
export async function rawRequireEditionById(id:string,tx:Database|ReaderTransaction=getDatabase()){
 const [e]=await rawReaderRows(tx.select(rawReaderColumns(table)).from(table).where(and(eq(table.id,id),isNull(table.deletedAt))))
 if(!e)rawReaderError(404,"edition_not_found");return e
}
