import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ShutdownPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("app_settings")
    .select("is_live, message")
    .eq("id", 1)
    .single();

  if (settings?.is_live) {
    // Appen er faktisk live igen — vis en simpel besked i stedet for redirect-loop.
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-3 px-6 text-center">
        <p>Appen er tilbage. Gå til forsiden.</p>
        <Link href="/" className="underline">Til forsiden</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-2xl font-semibold">S.P.O.T.S. er midlertidigt lukket</h1>
      <p className="text-neutral-500">
        {settings?.message || "Vi er tilbage snarest. Prøv igen senere."}
      </p>
    </main>
  );
}
