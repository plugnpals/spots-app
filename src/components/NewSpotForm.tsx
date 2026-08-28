"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Spot } from "@/lib/types";

export default function NewSpotForm({
  lat,
  lng,
  onCreated,
  onCancel,
}: {
  lat: number;
  lng: number;
  onCreated: (spot: Spot) => void;
  onCancel: () => void;
}) {
  const supabase = createClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("spots")
      .insert({
        name: name.trim(),
        description: description.trim() || null,
        lat,
        lng,
        created_by: user.id,
      })
      .select()
      .single();

    setLoading(false);
    if (error) {
      setError("Kunne ikke oprette spot lige nu. Prøv igen.");
      return;
    }
    onCreated(data as Spot);
  }

  return (
    <div className="absolute bottom-4 left-1/2 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-neutral-200 bg-white p-4 shadow-lg">
      <h2 className="font-medium">Pin nyt spot her</h2>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
        <input
          required
          maxLength={80}
          placeholder="Navn på spot"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        />
        <textarea
          maxLength={500}
          placeholder="Beskrivelse (valgfrit)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
          rows={2}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading || name.trim().length < 1}
            className="flex-1 rounded-lg bg-neutral-900 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            {loading ? "Opretter…" : "Opret spot"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          >
            Annullér
          </button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </div>
  );
}
