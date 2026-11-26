import { ReaderRandom } from "@/features/reader/random"
export const metadata = { title: "Truyện ngẫu nhiên" }
export default function Page() {
  return <ReaderRandom source="gorth" />
}
