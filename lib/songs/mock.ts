import type { SongProvider, Track } from "@/lib/songs/types";

// A small built-in catalog so the whole app (search, dedup, quotas, export)
// works end to end with zero external accounts. Swap SONG_PROVIDER=spotify
// once real Spotify credentials exist — see lib/songs/spotify.ts.
const CATALOG: Track[] = [
  { id: "mock-1", name: "התקווה הגדולה", artistName: "עומר אדם", durationMs: 203000, albumArtUrl: null },
  { id: "mock-2", name: "רק בוא", artistName: "סטטיק ובן אל תבורי", durationMs: 198000, albumArtUrl: null },
  { id: "mock-3", name: "תודה", artistName: "עדן בן זקן", durationMs: 210000, albumArtUrl: null },
  { id: "mock-4", name: "אהבה גדולה", artistName: "אייל גולן", durationMs: 215000, albumArtUrl: null },
  { id: "mock-5", name: "סע לאט", artistName: "שלמה ארצי", durationMs: 240000, albumArtUrl: null },
  { id: "mock-6", name: "עוף גוזל", artistName: "אריק איינשטיין", durationMs: 200000, albumArtUrl: null },
  { id: "mock-7", name: "תפתח את הלב", artistName: "עברי לידר", durationMs: 220000, albumArtUrl: null },
  { id: "mock-8", name: "עם כל הכוח", artistName: "ישי ריבו", durationMs: 230000, albumArtUrl: null },
  { id: "mock-9", name: "זה הזמן", artistName: "דודו אהרון", durationMs: 205000, albumArtUrl: null },
  { id: "mock-10", name: "נעמה", artistName: "נועה קירל", durationMs: 180000, albumArtUrl: null },
  { id: "mock-11", name: "פרפר נחמד", artistName: "נורית גלרון", durationMs: 195000, albumArtUrl: null },
  { id: "mock-12", name: "הורה", artistName: "להקת פיקוד צפון", durationMs: 185000, albumArtUrl: null },
  { id: "mock-13", name: "אני ואתה", artistName: "אריק איינשטיין", durationMs: 210000, albumArtUrl: null },
  { id: "mock-14", name: "לאהוב זה לדעת לסלוח", artistName: "אילנית", durationMs: 225000, albumArtUrl: null },
  { id: "mock-15", name: "Perfect", artistName: "Ed Sheeran", durationMs: 263000, albumArtUrl: null },
  { id: "mock-16", name: "All of Me", artistName: "John Legend", durationMs: 269000, albumArtUrl: null },
  { id: "mock-17", name: "Marry You", artistName: "Bruno Mars", durationMs: 230000, albumArtUrl: null },
  { id: "mock-18", name: "Crazy in Love", artistName: "Beyoncé", durationMs: 236000, albumArtUrl: null },
  { id: "mock-19", name: "Can't Stop the Feeling!", artistName: "Justin Timberlake", durationMs: 236000, albumArtUrl: null },
  { id: "mock-20", name: "Uptown Funk", artistName: "Mark Ronson ft. Bruno Mars", durationMs: 269000, albumArtUrl: null },
  { id: "mock-21", name: "Thinking Out Loud", artistName: "Ed Sheeran", durationMs: 281000, albumArtUrl: null },
  { id: "mock-22", name: "Levitating", artistName: "Dua Lipa", durationMs: 203000, albumArtUrl: null },
  { id: "mock-23", name: "September", artistName: "Earth, Wind & Fire", durationMs: 215000, albumArtUrl: null },
  { id: "mock-24", name: "I Wanna Dance with Somebody", artistName: "Whitney Houston", durationMs: 290000, albumArtUrl: null },
  { id: "mock-25", name: "Don't Stop Me Now", artistName: "Queen", durationMs: 209000, albumArtUrl: null },
  { id: "mock-26", name: "A Thousand Years", artistName: "Christina Perri", durationMs: 285000, albumArtUrl: null },
  { id: "mock-27", name: "L'Amour Toujours", artistName: "Gigi D'Agostino", durationMs: 218000, albumArtUrl: null },
  { id: "mock-28", name: "ילדה טובה", artistName: "סטטיק ובן אל תבורי", durationMs: 196000, albumArtUrl: null },
  { id: "mock-29", name: "רוצה בך", artistName: "עומר אדם", durationMs: 207000, albumArtUrl: null },
  { id: "mock-30", name: "כוכב נולד", artistName: "עדן חסון", durationMs: 212000, albumArtUrl: null },
  { id: "mock-31", name: "חיים טובים", artistName: "אייל גולן", durationMs: 221000, albumArtUrl: null },
  { id: "mock-32", name: "שיר לשלום", artistName: "מירי אלוני", durationMs: 240000, albumArtUrl: null },
  { id: "mock-33", name: "Shut Up and Dance", artistName: "Walk the Moon", durationMs: 198000, albumArtUrl: null },
  { id: "mock-34", name: "I Gotta Feeling", artistName: "The Black Eyed Peas", durationMs: 289000, albumArtUrl: null },
  { id: "mock-35", name: "Dancing Queen", artistName: "ABBA", durationMs: 230000, albumArtUrl: null },
];

export class MockSongProvider implements SongProvider {
  name = "mock" as const;

  async search(query: string): Promise<Track[]> {
    const q = query.trim().toLowerCase();
    if (!q) return CATALOG.slice(0, 15);
    return CATALOG.filter(
      (track) => track.name.toLowerCase().includes(q) || track.artistName.toLowerCase().includes(q),
    );
  }
}
