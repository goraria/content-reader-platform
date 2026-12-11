import {beforeEach,expect,it,vi} from "vitest"
import {drizzle} from "drizzle-orm/postgres-js"

const fixture=vi.hoisted(()=>({database:{} as unknown,queries:[] as Array<{sql:string;params:unknown[]}>}))
vi.mock("@/database",()=>({getDatabase:()=>fixture.database}))
vi.mock("@/services/reader-policy",()=>({rawFilterReaderPolicy:async(value:unknown)=>value,rawAssertReaderWriteAllowed:async()=>{}}))
vi.mock("@/services/reader-media",()=>({rawInspectReaderAssets:async()=>{}}))
vi.mock("@/utils/environment",()=>({appUrl:"https://reader.invalid"}))
vi.mock("@/services/reader-platform",()=>({rawReaderPlatformRequest:vi.fn()}))
import {rawListReaderCatalog} from "@/models/story"
import {rawPublishReaderScheduled,rawDispatchReaderEvents} from "@/models/reader-outbox"

beforeEach(()=>{
 fixture.queries=[]
 const compiler=drizzle.mock()
 function capture(target:object,rows:unknown[]):object{
  return new Proxy(target,{get(value,key){
   if(key==="then")return (resolve:(rows:unknown[])=>void)=>{
    fixture.queries.push(Reflect.apply(Reflect.get(value,"toSQL"),value,[]));resolve(rows)
   }
   const member=Reflect.get(value,key)
   if(typeof member!=="function")return member
   return (...args:unknown[])=>{
    const result=Reflect.apply(member,value,args)
    return result&&typeof result==="object"?capture(result,rows):result
   }
  }})
 }
 const db={
  select:(fields:Record<string,unknown>)=>capture(compiler.select(fields as never),"total" in fields?[{total:0}]:[]),
  transaction:async(run:(transaction:unknown)=>Promise<unknown>)=>run(db),
 }
 fixture.database=db
})
it("builds correlated catalog visibility and taxonomy filters through Drizzle",async()=>{
 await rawListReaderCatalog(null,{q:"Exact % query",tags:"Fantasy",exclude:"Horror",language:"en",sort:"latest"})
 expect(fixture.queries).toHaveLength(2)
 const query=fixture.queries[0]
 expect(query.sql).toContain('"story_tag"')
 expect(query.sql).toContain('"story_genre"')
 expect(query.sql).toContain('"edition"')
 expect(query.sql).toContain("exists")
 expect(query.sql).not.toContain("Exact % query")
 expect(query.params).toContain("Exact % query")
 expect(query.params).toContain("Fantasy")
 expect(query.params).toContain("Horror")
})
it("keeps scheduled chapter locks scoped and skips concurrently locked jobs",async()=>{
 expect(await rawPublishReaderScheduled()).toEqual({published:0})
 expect(fixture.queries).toHaveLength(1)
 expect(fixture.queries[0].sql).toContain('for update of "chapter" skip locked')
 expect(fixture.queries[0].params).toContain(25)
})
it("claims only a single outbox job using a transaction and skip-locked rows",async()=>{
 expect(await rawDispatchReaderEvents()).toEqual({claimed:0,delivered:0,failed:0})
 expect(fixture.queries).toHaveLength(2)
 expect(fixture.queries[1].sql).toContain('"reader_outbox"')
 expect(fixture.queries[1].sql).toContain("for update skip locked")
 expect(fixture.queries[1].params).toContain(1)
})
