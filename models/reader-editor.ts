import "server-only"
import {and,asc,eq,isNull,sql} from "drizzle-orm"
import type {z} from "@gorth-com/structure/cores/zod"
import {editorInput} from "@/schemas/reader"
import {rawCheckReaderOwner,rawLockReaderActor,type ReaderActor} from "@/models/index"
import {rawAssertReaderWriteAllowed} from "@/services/reader-policy"
import {getDatabase} from "@/database"
import {readerEditorsTable as table,userTable,contributorsTable} from "@/database/schema"
export async function rawListReaderEditors(actor:ReaderActor,storyId:string,page=1){
 await rawCheckReaderOwner(actor,storyId)
 return {data:await getDatabase().select({id:table.id,userId:table.userId,groupId:table.groupId,language:table.languageCode,role:table.role,name:sql<string>`coalesce(${userTable.name},${contributorsTable.name})`}).from(table).leftJoin(userTable,eq(userTable.id,table.userId)).leftJoin(contributorsTable,eq(contributorsTable.id,table.groupId)).where(eq(table.storyId,storyId)).orderBy(asc(table.languageCode),asc(table.id)).limit(100).offset((page-1)*100)}
}
export async function rawManageReaderEditor(actor:ReaderActor,storyId:string,input:z.infer<typeof editorInput>){
 const v=editorInput.parse(input);await rawAssertReaderWriteAllowed(actor)
 return getDatabase().transaction(async tx=>{
  await rawLockReaderActor(actor,tx);await rawCheckReaderOwner(actor,storyId,tx)
  await tx.delete(table).where(and(eq(table.storyId,storyId),v.userId?eq(table.userId,v.userId):isNull(table.userId),v.groupId?eq(table.groupId,v.groupId):isNull(table.groupId),eq(table.languageCode,v.language)))
  if(!v.remove)await tx.insert(table).values({storyId,userId:v.userId??null,groupId:v.groupId??null,role:v.role,languageCode:v.language})
  return {saved:true}
 })
}
