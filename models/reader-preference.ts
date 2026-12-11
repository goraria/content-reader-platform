import "server-only"
import { and, eq, sql } from "drizzle-orm"
import type { z } from "@gorth-com/structure/cores/zod"
import { getDatabase } from "@/database"
import { readerPreferencesTable as table } from "@/database/schema"
import { preferenceInput } from "@/schemas/reader"
import { rawReaderError, type ReaderActor } from "@/models/index"
export async function rawGetReaderPreference(actor: ReaderActor) {
  const [r] = await getDatabase().select({version:table.version,metadata:table.metadata}).from(table).where(eq(table.userId,actor.id))
  return preferenceInput.strip().parse({...((r?.metadata as object)??{}),version:r?.version??0})
}
export async function rawSaveReaderPreference(actor: ReaderActor,input:z.infer<typeof preferenceInput>) {
  const v=preferenceInput.parse(input),{version,...metadata}=v,db=getDatabase()
  if(version===0){
    const [inserted]=await db.insert(table).values({userId:actor.id,preferredLanguageCode:v.language,dataSaver:v.dataSaver,metadata}).onConflictDoNothing({target:table.userId}).returning({version:table.version})
    if(inserted)return {...metadata,version:inserted.version}
  }
  const [updated]=await db.update(table).set({metadata,preferredLanguageCode:v.language,dataSaver:v.dataSaver,version:sql`${table.version}+1`,updatedAt:sql`clock_timestamp()`}).where(and(eq(table.userId,actor.id),eq(table.version,version))).returning({version:table.version})
  if(!updated)rawReaderError(409,"preference_version_conflict")
  return {...metadata,version:updated.version}
}
export async function hasReaderPreferenceByUserIdWithMatureAccess(userId?:string){
  if(!userId)return false
  const [p]=await getDatabase().select({userId:table.userId}).from(table).where(and(eq(table.userId,userId),sql`${table.metadata}->>'showMature'='true'`,sql`${table.metadata}->>'adultConfirmed'='true'`))
  return Boolean(p)
}
