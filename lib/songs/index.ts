import type { SongProvider } from "@/lib/songs/types";
import { MockSongProvider } from "@/lib/songs/mock";
import { SpotifySongProvider } from "@/lib/songs/spotify";

let cached: SongProvider | undefined;

export function getSongProvider(): SongProvider {
  if (!cached) {
    cached = process.env.SONG_PROVIDER === "spotify" ? new SpotifySongProvider() : new MockSongProvider();
  }
  return cached;
}
