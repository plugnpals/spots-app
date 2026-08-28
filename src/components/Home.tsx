"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile, Spot } from "@/lib/types";
import NewSpotForm from "@/components/NewSpotForm";
import CheckInPanel from "@/components/CheckInPanel";
import ChatPanel from "@/components/ChatPanel";

const Map = dynamic(() => import("@/components/Map"), { ssr: false });

export default function Home({
  profile,
  initialSpots,
}: {
  profile: Profile;
  initialSpots: Spot[];
}) {
  const supabase = createClient();
  const router = useRouter();

  const [spots, setSpots] = useState<Spot[]>(initialSpots);
  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null);
  const [pendingPin, setPendingPin] = useState<{ lat: number; lng: number } | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const upsertSpot = useCallback((spot: Spot) => {
    setSpots((prev) => (prev.some((s) => s.id === spot.id) ? prev : [...prev, spot]));
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("spots:all")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "spots" },
        (payload) => upsertSpot(payload.new as Spot)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, upsertSpot]);

  function handleMapClick(lat: number, lng: number) {
    setSelectedSpot(null);
    setConversationId(null);
    setPendingPin({ lat, lng });
  }

  function handleSelectSpot(spot: Spot) {
    setPendingPin(null);
    setConversationId(null);
    setSelectedSpot(spot);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex h-screen w-screen">
      <div className="relative flex-1">
        <header className="absolute left-0 right-0 top-0 z-[1000] flex items-center justify-between bg-white/90 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="text-xl">{profile.avatar_emoji}</span>
            <span className="text-sm font-medium">{profile.pseudonym}</span>
          </div>
          <h1 className="text-sm font-semibold tracking-wide text-neutral-500">
            S.P.O.T.S.
          </h1>
          <button onClick={logout} className="text-sm text-neutral-500 underline">
            Log ud
          </button>
        </header>

        <Map
          spots={spots}
          onSelectSpot={handleSelectSpot}
          onMapClick={handleMapClick}
          pendingPin={pendingPin}
        />

        {pendingPin && (
          <NewSpotForm
            lat={pendingPin.lat}
            lng={pendingPin.lng}
            onCreated={(spot) => {
              upsertSpot(spot);
              setPendingPin(null);
              setSelectedSpot(spot);
            }}
            onCancel={() => setPendingPin(null)}
          />
        )}
      </div>

      {selectedSpot && !conversationId && (
        <CheckInPanel
          spot={selectedSpot}
          myUserId={profile.id}
          onClose={() => setSelectedSpot(null)}
          onOpenChat={(id) => setConversationId(id)}
        />
      )}

      {conversationId && (
        <ChatPanel
          conversationId={conversationId}
          myUserId={profile.id}
          onClose={() => setConversationId(null)}
        />
      )}
    </div>
  );
}
