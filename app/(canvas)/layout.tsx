import type { ReactNode } from "react"
import { ReaderShell } from "@/layouts/reader-shell"
export default function Layout({ children }: { children: ReactNode }) {
  return <ReaderShell canvas>{children}</ReaderShell>
}
