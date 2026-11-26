export function readerDatabaseErrorCode(error: unknown) {
  let current = error
  for (let n = 0; n < 3; n++) {
    if (!current || typeof current !== "object") return ""
    if ("code" in current && typeof current.code === "string")
      return current.code
    current = "cause" in current ? current.cause : undefined
  }
  return ""
}
