import type { SongProvider, Track } from "@/lib/songs/types";

// Client Credentials flow (app-only auth, no user login) — this is enough
// for catalog *search*, unlike playlist creation which needs the couple's own
// account consent (not wired up yet; see README "Spotify integration").
let cachedToken: { value: string; expiresAt: number } | undefined;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      "SPOTIFY_CLIENT_ID/SPOTIFY_CLIENT_SECRET are not set. Create a free app at " +
        "https://developer.spotify.com/dashboard and put its credentials in .env, " +
        'or set SONG_PROVIDER="mock" to use the built-in catalog.',
    );
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    throw new Error(`Spotify token request failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    value: data.access_token,
    // Refresh a little early so a request never races an expiring token.
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return cachedToken.value;
}

interface SpotifySearchResponse {
  tracks: {
    items: Array<{
      id: string;
      name: string;
      duration_ms: number;
      artists: Array<{ name: string }>;
      album: { images: Array<{ url: string }> };
    }>;
  };
}

export class SpotifySongProvider implements SongProvider {
  name = "spotify" as const;

  async search(query: string): Promise<Track[]> {
    const q = query.trim();
    if (!q) return [];

    const token = await getAccessToken();
    const url = new URL("https://api.spotify.com/v1/search");
    url.searchParams.set("q", q);
    url.searchParams.set("type", "track");
    url.searchParams.set("limit", "15");

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      throw new Error(`Spotify search failed: ${res.status} ${await res.text()}`);
    }

    const data = (await res.json()) as SpotifySearchResponse;
    return data.tracks.items.map((item) => ({
      id: item.id,
      name: item.name,
      artistName: item.artists.map((a) => a.name).join(", "),
      durationMs: item.duration_ms,
      albumArtUrl: item.album.images[0]?.url ?? null,
    }));
  }
}
