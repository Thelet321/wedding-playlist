export interface Track {
  id: string;
  name: string;
  artistName: string;
  durationMs: number;
  albumArtUrl: string | null;
}

export interface SongProvider {
  name: "mock" | "spotify";
  search(query: string): Promise<Track[]>;
}
