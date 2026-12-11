import type { SQL } from "drizzle-orm"
import { getDatabase } from "@/database"
import { formatReaderValue } from "@/utils/reader-formatter"

// Cloud fixtures inspect database metadata and seeded rows independently of production model builders.
export async function fixtureReaderRows<T extends Record<string,unknown> = Record<string,unknown>>(query:SQL):Promise<T[]> {
 return formatReaderValue(Array.from(await getDatabase().execute(query))) as T[]
}
