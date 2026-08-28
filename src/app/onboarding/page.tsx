"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const AVATARS = ["🙂", "😎", "🌿", "🦊", "🐢", "🌙", "🔥", "🌊", "🍃", "🐝", "🌵", "⚡"];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [pseudonym, setPseudonym] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Din session er udløbet. Log ind igen.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      pseudonym: pseudonym.trim(),
      avatar_emoji: avatar,
    });

    setLoading(false);
    if (error) {
      setError(
        error.code === "23505"
          ? "Det kaldenavn er allerede taget — vælg et andet."
          : "Noget gik galt. Prøv et andet kaldenavn."
      );
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <div>
        <h1 className="text-2xl font-semibold">Vælg din identitet</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Dette er det ENESTE andre brugere kommer til at se af dig. Din email
          bliver aldrig vist.
        </p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label className="mb-2 block text-sm font-medium">Vælg avatar</label>
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button
                type="button"
                key={a}
                onClick={() => setAvatar(a)}
                className={`grid h-11 w-11 place-items-center rounded-full border-2 text-xl ${
                  avatar === a ? "border-neutral-900" : "border-transparent bg-neutral-100"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">Kaldenavn</label>
          <input
            required
            minLength={2}
            maxLength={24}
            placeholder="fx NattenUgle"
            value={pseudonym}
            onChange={(e) => setPseudonym(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-4 py-2 outline-none focus:border-neutral-900"
          />
        </div>

        <button
          type="submit"
          disabled={loading || pseudonym.trim().length < 2}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Gemmer…" : "Kom i gang"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </main>
  );
}
