import Link from "next/link";
import { Button } from "@gorth-com/primitive/custom/button";
import { SettingsServices } from "@/components/settings-services";

export const metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <Button variant="outline" nativeButton={false} render={<Link href="/settings/reading" />}>
          Reading preferences
        </Button>
      </div>
      <SettingsServices />
    </>
  );
}
