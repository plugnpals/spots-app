"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { CheckInWithProfile, Spot } from "@/lib/types";

export default function CheckInPanel({
  spot,
  myUserId,
  onClose,
  onOpenChat,
}: {
  spot: Spot;
  myUserId: string;
  onClose: () => void;
  onOpenChat: (conversationId: string) => void;
}) {
  const supabase = createClient();
  const [checkIns, setCheckIns] = useState<CheckInWithProfile[]>([]);
  const [statusMessage, setStatusMessage] = useState("");
  const [peopleCount, setPeopleCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatLoadingFor, setChatLoadingFor] = useState<string | null>(null);

  const myCheckIn = checkIns.find((c) => c.user_id === myUserId);

  const loadCheckIns = useCallback(async () => {
    const { data } = await supabase
      .from("check_ins")
      .select("*, profiles(id, pseudonym, avatar_emoji)")
      .eq("spot_id", spot.id)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });
    setCheckIns((data as unknown as CheckInWithProfile[]) ?? []);
  }, [spot.id, supabase]);

  useEffect(() => {
    let active = true;

    (async () => {
      const { data } = await supabase
        .from("check_ins")
        .select("*, profiles(id, pseudonym, avatar_emoji)")
        .eq("spot_id", spot.id)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });
      if (active) setCheckIns((data as unknown as CheckInWithProfile[]) ?? []);
    })();

    const channel = supabase
      .channel(`check_ins:${spot.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "check_ins", filter: `spot_id=eq.${spot.id}` },
        () => loadCheckIns()
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [spot.id, supabase, loadCheckIns]);

  async function checkIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.from("check_ins").insert({
      spot_id: spot.id,
      user_id: myUserId,
      status_message: statusMessage.trim() || null,
      people_count: peopleCount,
    });
    setLoading(false);
    if (error) {
      setError("Kunne ikke checke ind lige nu.");
      return;
    }
    setStatusMessage("");
  }

  async function checkOut() {
    if (!myCheckIn) return;
    await supabase.from("check_ins").delete().eq("id", myCheckIn.id);
  }

  async function startChat(otherUserId: string) {
    setChatLoadingFor(otherUserId);
    const { data, error } = await supabase.rpc("start_conversation", {
      target_spot_id: spot.id,
      target_user_id: otherUserId,
    });
    setChatLoadingFor(null);
    if (error || !data) return;
    onOpenChat(data as string);
  }

  return (
    <div className="flex h-full w-full max-w-sm flex-col border-l border-neutral-200 bg-white">
      <div className="flex items-start justify-between border-b border-neutral-200 p-4">
        <div>
          <h2 className="font-semibold">{spot.name}</h2>
          {spot.description && (
            <p className="mt-1 text-sm text-neutral-500">{spot.description}</p>
          )}
        </div>
        <button onClick={onClose} className="text-neutral-400 hover:text-neutral-900">
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <h3 className="mb-2 text-sm font-medium text-neutral-500">
          Checket ind lige nu ({checkIns.length})
        </h3>
        {checkIns.length === 0 && (
          <p className="text-sm text-neutral-400">Ingen er checket ind endnu.</p>
        )}
        <ul className="flex flex-col gap-2">
          {checkIns.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between rounded-lg border border-neutral-100 p-3"
            >
              <div className="flex items-center gap-2">
                <span className="text-xl">{c.profiles.avatar_emoji}</span>
                <div>
                  <p className="text-sm font-medium">{c.profiles.pseudonym}</p>
                  {c.status_message && (
                    <p className="text-xs text-neutral-500">{c.status_message}</p>
                  )}
                  <p className="text-xs text-neutral-400">{c.people_count} person(er)</p>
                </div>
              </div>
              {c.user_id !== myUserId && (
                <button
                  onClick={() => startChat(c.user_id)}
                  disabled={chatLoadingFor === c.user_id}
                  className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs text-white disabled:opacity-50"
                >
                  {chatLoadingFor === c.user_id ? "…" : "Chat"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-neutral-200 p-4">
        {myCheckIn ? (
          <div className="flex items-center justify-between rounded-lg bg-neutral-50 p-3">
            <p className="text-sm">Du er checket ind her.</p>
            <button onClick={checkOut} className="text-sm text-red-600 underline">
              Check ud
            </button>
          </div>
        ) : (
          <form onSubmit={checkIn} className="flex flex-col gap-2">
            <input
              maxLength={140}
              placeholder="Status (fx 'her er hyggeligt')"
              value={statusMessage}
              onChange={(e) => setStatusMessage(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
            />
            <div className="flex items-center gap-2">
              <label className="text-sm text-neutral-500">Antal:</label>
              <input
                type="number"
                min={1}
                max={50}
                value={peopleCount}
                onChange={(e) => setPeopleCount(Number(e.target.value))}
                className="w-20 rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
              />
              <button
                type="submit"
                disabled={loading}
                className="ml-auto rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {loading ? "Checker ind…" : "Check ind"}
              </button>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
