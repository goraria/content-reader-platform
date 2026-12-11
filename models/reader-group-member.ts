import "server-only"
import {and,asc,eq,isNull} from "drizzle-orm"
import type {z} from "@gorth-com/structure/cores/zod"
import {getDatabase} from "@/database"
import {contributorsTable as groups,readerGroupMembersTable as members,userTable as users} from "@/database/schema"
import {groupInput,groupMemberInput} from "@/schemas/reader"
import {rawReaderError,rawLockReaderActor,type ReaderActor} from "@/models/index"
import {rawAssertReaderWriteAllowed} from "@/services/reader-policy"
export async function rawListReaderGroups(actor:ReaderActor){
 return {data:await getDatabase().select({id:groups.id,name:groups.name,ownerId:groups.ownerUserId,role:members.role}).from(groups).innerJoin(members,eq(members.groupId,groups.id)).where(and(eq(members.userId,actor.id),eq(groups.kind,"group"),isNull(groups.deletedAt))).orderBy(asc(groups.name),asc(groups.id)).limit(100)}
}
export async function rawCreateReaderGroup(actor:ReaderActor,input:z.infer<typeof groupInput>){
 await rawAssertReaderWriteAllowed(actor);const v=groupInput.parse(input)
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx)
  const [g]=await tx.insert(groups).values({ownerUserId:actor.id,kind:"group",name:v.name,slug:v.slug,biography:v.description}).returning({id:groups.id})
  await tx.insert(members).values({groupId:g.id,userId:actor.id,role:"owner"});return g
 })
}
export async function rawListReaderGroupMembers(actor:ReaderActor,id:string,page=1){
 const db=getDatabase(),[g]=await db.select({role:members.role}).from(members).where(and(eq(members.groupId,id),eq(members.userId,actor.id)))
 if(!g&&!actor.isAdmin)rawReaderError(403,"group_membership_required")
 return {permissions:{manage:actor.isAdmin||["owner","manager"].includes(String(g?.role)),manageManagers:actor.isAdmin||g?.role==="owner"},
 data:await db.select({id:users.id,name:users.name,image:users.image,role:members.role}).from(members).innerJoin(users,eq(users.id,members.userId)).where(eq(members.groupId,id)).orderBy(asc(members.role),asc(users.name),asc(users.id)).limit(100).offset((page-1)*100)}
}
export async function rawManageReaderGroupMember(actor:ReaderActor,id:string,input:z.infer<typeof groupMemberInput>){
 await rawAssertReaderWriteAllowed(actor);const v=groupMemberInput.parse(input)
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx)
  const [g]=await tx.select({ownerUserId:groups.ownerUserId}).from(groups).where(and(eq(groups.id,id),eq(groups.kind,"group"),isNull(groups.deletedAt))).for("update")
  if(!g)rawReaderError(404,"group_not_found")
  if(!actor.isAdmin&&g.ownerUserId!==actor.id){
   const [manager]=await tx.select({role:members.role}).from(members).where(and(eq(members.groupId,id),eq(members.userId,actor.id)))
   const [target]=await tx.select({role:members.role}).from(members).where(and(eq(members.groupId,id),eq(members.userId,v.userId)))
   if(manager?.role!=="manager"||v.role==="manager"||["manager","owner"].includes(String(target?.role)))rawReaderError(403,"group_manager_scope_required")
  }
  if(v.userId===g.ownerUserId)rawReaderError(409,"cannot_remove_group_owner")
  if(v.remove)await tx.delete(members).where(and(eq(members.groupId,id),eq(members.userId,v.userId)))
  else await tx.insert(members).values({groupId:id,userId:v.userId,role:v.role}).onConflictDoUpdate({target:[members.groupId,members.userId],set:{role:v.role}})
  return {saved:true}
 })
}
