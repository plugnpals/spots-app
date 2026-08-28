// Håndskrevne typer der matcher supabase/migrations/.
// (Kan senere erstattes af auto-genererede typer via `supabase gen types typescript`.)

export type Profile = {
  id: string;
  pseudonym: string;
  avatar_emoji: string;
  is_banned: boolean;
  created_at: string;
};

export type Spot = {
  id: string;
  name: string;
  description: string | null;
  lat: number;
  lng: number;
  photo_url: string | null;
  created_by: string;
  created_at: string;
};

export type CheckIn = {
  id: string;
  spot_id: string;
  user_id: string;
  status_message: string | null;
  people_count: number;
  created_at: string;
  expires_at: string;
};

export type CheckInWithProfile = CheckIn & {
  profiles: Pick<Profile, "id" | "pseudonym" | "avatar_emoji">;
};

export type Conversation = {
  id: string;
  spot_id: string;
  user_a: string;
  user_b: string;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export type AppSettings = {
  id: number;
  is_live: boolean;
  message: string;
  updated_at: string;
};

// Minimal Database-type så @supabase/ssr's generics er tilfredse.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = any;
