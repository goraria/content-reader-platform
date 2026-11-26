"use client"
import { Button } from "@gorth-com/primitive/custom/button"
import { Checkbox } from "@gorth-com/primitive/default/checkbox"
import { useReaderPreference } from "@/hooks/use-reader-preference"
export function ReaderSettings() {
  const p = useReaderPreference()
  return (
    <section className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Cài đặt đọc</h1>
      <label className="flex items-center gap-3">
        <Checkbox
          checked={p.values.dataSaver}
          onCheckedChange={(v) => p.change({ dataSaver: v === true })}
        />
        Tiết kiệm dữ liệu (không tải trước ảnh)
      </label>
      <label className="flex items-center gap-3">
        <Checkbox
          checked={p.values.adultConfirmed}
          onCheckedChange={(v) =>
            p.change({
              adultConfirmed: v === true,
              showMature: v === true && p.values.showMature,
            })
          }
        />
        Tôi xác nhận đủ tuổi để xem nội dung dành cho người trưởng thành.
      </label>
      <label className="flex items-center gap-3">
        <Checkbox
          checked={p.values.showMature}
          disabled={!p.values.adultConfirmed}
          onCheckedChange={(v) => p.change({ showMature: v === true })}
        />
        Hiện truyện có nhãn mature/adult trong tài khoản này.
      </label>
      <p className="text-sm text-muted-foreground">
        Xác nhận này là lựa chọn của người dùng, không phải quy trình xác minh
        tuổi.
      </p>
      <Button disabled={p.busy} onClick={() => void p.save()}>
        Lưu cài đặt
      </Button>
      {p.error && <p role="alert">{p.error}</p>}
    </section>
  )
}
