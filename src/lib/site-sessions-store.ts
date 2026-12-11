// Module-level singleton store for site_sessions.
// Keeps state and realtime subscription alive across route remounts.
import { supabase } from "@/integrations/supabase/client";

export type Session = {
  id: string;
  session_id: string;
  city: string | null;
  state: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  status: "visit" | "product" | "cart" | "checkout" | string;
  last_product: string | null;
  last_seen_at: string;
  created_at: string;
  device: string | null;
};

type Listener = (sessions: Session[]) => void;

let sessions: Session[] = [];
let listeners = new Set<Listener>();
let started = false;
let channel: ReturnType<typeof supabase.channel> | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;

function emit() {
  const snap = sessions;
  listeners.forEach((l) => l(snap));
}

function upsert(row: Session) {
  const idx = sessions.findIndex((s) => s.id === row.id);
  if (idx === -1) sessions = [row, ...sessions];
  else {
    const next = sessions.slice();
    next[idx] = row;
    sessions = next;
  }
  emit();
}

function remove(id: string) {
  const before = sessions.length;
  sessions = sessions.filter((s) => s.id !== id);
  if (sessions.length !== before) emit();
}

async function refetch() {
  const { data } = await supabase
    .from("site_sessions")
    .select("*")
    .order("last_seen_at", { ascending: false });
  if (data) {
    sessions = data as Session[];
    emit();
  }
}

function start() {
  if (started) return;
  started = true;
  void refetch();
  channel = supabase
    .channel("site-sessions-live")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "site_sessions" },
      ({ new: row }) => upsert(row as Session),
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "site_sessions" },
      ({ new: row }) => upsert(row as Session),
    )
    .on(
      "postgres_changes",
      { event: "DELETE", schema: "public", table: "site_sessions" },
      ({ old: row }) => remove((row as Session).id),
    )
    .subscribe();

  // Fallback polling every 10s (in case realtime drops).
  pollTimer = setInterval(() => {
    void refetch();
  }, 10_000);
}

export function subscribeSessions(listener: Listener): () => void {
  start();
  listeners.add(listener);
  // Immediately hydrate new subscriber with current snapshot.
  listener(sessions);
  return () => {
    listeners.delete(listener);
  };
}

export function getSessionsSnapshot(): Session[] {
  return sessions;
}

// Manual teardown (unused; kept for completeness).
export function stopSessionsStore() {
  if (channel) {
    void supabase.removeChannel(channel);
    channel = null;
  }
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  started = false;
  listeners.clear();
  sessions = [];
}
