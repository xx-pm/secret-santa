// Two Postgres functions exposed by Supabase's REST API (PostgREST) are all this app needs,
// so a plain fetch replaces the much larger supabase-js client.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

async function callTokenRpc(
  fn: "get_participant_name" | "reveal_partner",
  token: string,
): Promise<string | null> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ access_token: token }),
  });
  if (!response.ok) throw new Error(`RPC ${fn} failed with status ${response.status}`);

  const data: unknown = await response.json();
  return typeof data === "string" ? data : null;
}

/** Name of the link owner, or null if the token is unknown. */
export function fetchParticipantName(token: string): Promise<string | null> {
  return callTokenRpc("get_participant_name", token);
}

/** Name of the person the link owner gives a present to, or null if the token is unknown. */
export function fetchPartnerName(token: string): Promise<string | null> {
  return callTokenRpc("reveal_partner", token);
}
