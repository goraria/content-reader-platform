import { expect, it, vi } from "vitest"
vi.mock("@/services/reader-platform", () => ({
  rawReaderPlatformRequest: vi.fn(),
}))
vi.mock("@/utils/environment", () => ({
  isProduction: true,
  appUrl: "https://reader.example.test",
  awsEndpointUrlS3: "https://reader-storage.example.test",
  awsBucket: "reader-private",
  awsRegion: "ap-southeast-1",
  awsAccessKeyId: "fixture-key-not-real",
  awsSecretAccessKey: "fixture-secret-not-real",
}))
import { rawReaderStorageCredential } from "@/services/reader-media"
import { storageCredentialsSchema } from "../../media-storage/schemas/storage-profile"
import { readerIndexText } from "@/utils/reader-search"
import { readerStorageInput } from "@/schemas/reader"
it("returns the exact credential DTO consumed by the existing Media SDK boundary", () => {
  const result = rawReaderStorageCredential("reader-private")
  expect(storageCredentialsSchema.safeParse(result).success).toBe(true)
  expect(result).toMatchObject({
    bucketName: "reader-private",
    region: "ap-southeast-1",
  })
  expect(result).not.toHaveProperty("bucket")
  expect(readerStorageInput.parse({ bucketName: "reader-private" })).toEqual({
    bucketName: "reader-private",
  })
  expect(() => readerStorageInput.parse({ bucket: "reader-private" })).toThrow()
})
it("never releases storage credentials for an arbitrary bucket", () => {
  expect(() => rawReaderStorageCredential("foreign-bucket")).toThrow(
    "storage_profile_mismatch"
  )
})
it("keeps a long chapter or title within the actual Discovery ingestion limits", () => {
  expect(readerIndexText("A".repeat(600), 500)).toHaveLength(500)
  expect(readerIndexText("A".repeat(1000000), 50000)).toHaveLength(50000)
  expect(readerIndexText("A".repeat(499) + "😀", 500)).toHaveLength(499)
  expect(readerIndexText(null, 500)).toBe("")
})
