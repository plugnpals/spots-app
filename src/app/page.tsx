import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Home from "@/components/Home";
import type { Profile, Spot } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  const { data: spots } = await supabase
    .from("spots")
    .select("*")
    .order("created_at", { ascending: false });

  return <Home profile={profile as Profile} initialSpots={(spots as Spot[]) ?? []} />;
}
