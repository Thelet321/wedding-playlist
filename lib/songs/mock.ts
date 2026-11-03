import type { SongProvider, Track } from "@/lib/songs/types";

// A built-in catalog so the whole app (search, dedup, quotas, export) works
// end to end with zero external accounts. Swap SONG_PROVIDER=spotify once
// real Spotify credentials exist — see lib/songs/spotify.ts.
const CATALOG: Track[] = [
  // Israeli pop / mainstream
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
  { id: "mock-28", name: "ילדה טובה", artistName: "סטטיק ובן אל תבורי", durationMs: 196000, albumArtUrl: null },
  { id: "mock-29", name: "רוצה בך", artistName: "עומר אדם", durationMs: 207000, albumArtUrl: null },
  { id: "mock-30", name: "כוכב נולד", artistName: "עדן חסון", durationMs: 212000, albumArtUrl: null },
  { id: "mock-31", name: "חיים טובים", artistName: "אייל גולן", durationMs: 221000, albumArtUrl: null },
  { id: "mock-32", name: "שיר לשלום", artistName: "מירי אלוני", durationMs: 240000, albumArtUrl: null },
  { id: "mock-36", name: "תתחדשי", artistName: "עומר אדם", durationMs: 211000, albumArtUrl: null },
  { id: "mock-37", name: "אם תרצי", artistName: "אייל גולן", durationMs: 218000, albumArtUrl: null },
  { id: "mock-38", name: "חכי לי", artistName: "סטטיק ובן אל תבורי", durationMs: 202000, albumArtUrl: null },
  { id: "mock-39", name: "מילים יפות", artistName: "עדן בן זקן", durationMs: 206000, albumArtUrl: null },
  { id: "mock-40", name: "לב פתוח", artistName: "נועה קירל", durationMs: 188000, albumArtUrl: null },
  { id: "mock-41", name: "אהבתיה", artistName: "עברי לידר", durationMs: 214000, albumArtUrl: null },
  { id: "mock-42", name: "זה קורה", artistName: "דודו אהרון", durationMs: 199000, albumArtUrl: null },
  { id: "mock-43", name: "יש בי אהבה", artistName: "ישי ריבו", durationMs: 227000, albumArtUrl: null },
  { id: "mock-44", name: "בלי מילים", artistName: "שרית חדד", durationMs: 216000, albumArtUrl: null },
  { id: "mock-45", name: "פרפרים", artistName: "שרית חדד", durationMs: 203000, albumArtUrl: null },
  { id: "mock-46", name: "אל תוותר", artistName: "קובי פרץ", durationMs: 210000, albumArtUrl: null },
  { id: "mock-47", name: "מכונת זמן", artistName: "קובי פרץ", durationMs: 198000, albumArtUrl: null },
  { id: "mock-48", name: "אלוהים שלי", artistName: "עדן חסון", durationMs: 220000, albumArtUrl: null },
  { id: "mock-49", name: "סימן שבאת", artistName: "עומר אדם", durationMs: 205000, albumArtUrl: null },
  { id: "mock-50", name: "מי אני בלעדיך", artistName: "אייל גולן", durationMs: 213000, albumArtUrl: null },
  { id: "mock-51", name: "כל מילה", artistName: "נטע ברזילי", durationMs: 191000, albumArtUrl: null },
  { id: "mock-52", name: "טוי", artistName: "נטע ברזילי", durationMs: 177000, albumArtUrl: null },
  { id: "mock-53", name: "היא לא יודעת", artistName: "עדן בן זקן", durationMs: 208000, albumArtUrl: null },
  { id: "mock-54", name: "רק איתך", artistName: "סטטיק ובן אל תבורי", durationMs: 200000, albumArtUrl: null },
  { id: "mock-55", name: "שיר האהבה היפה בעולם", artistName: "להקת כוורת", durationMs: 232000, albumArtUrl: null },

  // Israeli classics / slow dance
  { id: "mock-56", name: "הפרח בגני", artistName: "אריק איינשטיין", durationMs: 223000, albumArtUrl: null },
  { id: "mock-57", name: "עיר מקלט", artistName: "אריק איינשטיין", durationMs: 245000, albumArtUrl: null },
  { id: "mock-58", name: "בואי", artistName: "שלמה ארצי", durationMs: 228000, albumArtUrl: null },
  { id: "mock-59", name: "נשימה", artistName: "שלמה ארצי", durationMs: 234000, albumArtUrl: null },
  { id: "mock-60", name: "אני חוזר הביתה", artistName: "שלמה ארצי", durationMs: 250000, albumArtUrl: null },
  { id: "mock-61", name: "ירושלים של זהב", artistName: "נעמי שמר", durationMs: 260000, albumArtUrl: null },
  { id: "mock-62", name: "אוהב להיות בבית", artistName: "אהוד בנאי", durationMs: 219000, albumArtUrl: null },
  { id: "mock-63", name: "בן אדם", artistName: "אהוד בנאי", durationMs: 215000, albumArtUrl: null },
  { id: "mock-64", name: "היי איזה יום יפה", artistName: "להקת כוורת", durationMs: 190000, albumArtUrl: null },
  { id: "mock-65", name: "שיר השכונה", artistName: "להקת כוורת", durationMs: 205000, albumArtUrl: null },
  { id: "mock-66", name: "אהבה ראשונה", artistName: "ריטה", durationMs: 222000, albumArtUrl: null },
  { id: "mock-67", name: "בואי", artistName: "ריטה", durationMs: 217000, albumArtUrl: null },
  { id: "mock-68", name: "הללויה", artistName: "גלי עטרי", durationMs: 195000, albumArtUrl: null },

  // International pop / party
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
  { id: "mock-33", name: "Shut Up and Dance", artistName: "Walk the Moon", durationMs: 198000, albumArtUrl: null },
  { id: "mock-34", name: "I Gotta Feeling", artistName: "The Black Eyed Peas", durationMs: 289000, albumArtUrl: null },
  { id: "mock-35", name: "Dancing Queen", artistName: "ABBA", durationMs: 230000, albumArtUrl: null },
  { id: "mock-69", name: "Mamma Mia", artistName: "ABBA", durationMs: 212000, albumArtUrl: null },
  { id: "mock-70", name: "Can't Help Falling in Love", artistName: "Elvis Presley", durationMs: 182000, albumArtUrl: null },
  { id: "mock-71", name: "At Last", artistName: "Etta James", durationMs: 181000, albumArtUrl: null },
  { id: "mock-72", name: "Signed, Sealed, Delivered", artistName: "Stevie Wonder", durationMs: 160000, albumArtUrl: null },
  { id: "mock-73", name: "I Want You Back", artistName: "The Jackson 5", durationMs: 174000, albumArtUrl: null },
  { id: "mock-74", name: "September Song", artistName: "Earth, Wind & Fire", durationMs: 208000, albumArtUrl: null },
  { id: "mock-75", name: "Brown Eyed Girl", artistName: "Van Morrison", durationMs: 185000, albumArtUrl: null },
  { id: "mock-76", name: "Isn't She Lovely", artistName: "Stevie Wonder", durationMs: 384000, albumArtUrl: null },
  { id: "mock-77", name: "Y.M.C.A.", artistName: "Village People", durationMs: 232000, albumArtUrl: null },
  { id: "mock-78", name: "Celebration", artistName: "Kool & The Gang", durationMs: 238000, albumArtUrl: null },
  { id: "mock-79", name: "I'm a Believer", artistName: "The Monkees", durationMs: 167000, albumArtUrl: null },
  { id: "mock-80", name: "Love on Top", artistName: "Beyoncé", durationMs: 267000, albumArtUrl: null },
  { id: "mock-81", name: "Happy", artistName: "Pharrell Williams", durationMs: 233000, albumArtUrl: null },
  { id: "mock-82", name: "Walking on Sunshine", artistName: "Katrina and the Waves", durationMs: 239000, albumArtUrl: null },
  { id: "mock-83", name: "September Rain", artistName: "Faithless", durationMs: 275000, albumArtUrl: null },
  { id: "mock-84", name: "Can't Stop", artistName: "Red Hot Chili Peppers", durationMs: 269000, albumArtUrl: null },
  { id: "mock-85", name: "Valerie", artistName: "Amy Winehouse", durationMs: 233000, albumArtUrl: null },
  { id: "mock-86", name: "Golden", artistName: "Harry Styles", durationMs: 207000, albumArtUrl: null },
  { id: "mock-87", name: "As It Was", artistName: "Harry Styles", durationMs: 167000, albumArtUrl: null },
  { id: "mock-88", name: "Blinding Lights", artistName: "The Weeknd", durationMs: 200000, albumArtUrl: null },
  { id: "mock-89", name: "Good as Hell", artistName: "Lizzo", durationMs: 219000, albumArtUrl: null },
  { id: "mock-90", name: "Shut Up and Dance With Me", artistName: "Walk the Moon", durationMs: 198000, albumArtUrl: null },
  { id: "mock-91", name: "Sweet Caroline", artistName: "Neil Diamond", durationMs: 201000, albumArtUrl: null },
  { id: "mock-92", name: "Here Comes the Sun", artistName: "The Beatles", durationMs: 185000, albumArtUrl: null },
  { id: "mock-93", name: "Three Little Birds", artistName: "Bob Marley & The Wailers", durationMs: 180000, albumArtUrl: null },

  // International slow / first-dance
  { id: "mock-94", name: "Make You Feel My Love", artistName: "Adele", durationMs: 212000, albumArtUrl: null },
  { id: "mock-95", name: "Lover", artistName: "Taylor Swift", durationMs: 221000, albumArtUrl: null },
  { id: "mock-96", name: "La Vie en Rose", artistName: "Édith Piaf", durationMs: 196000, albumArtUrl: null },
  { id: "mock-97", name: "Your Song", artistName: "Elton John", durationMs: 242000, albumArtUrl: null },
  { id: "mock-98", name: "Just the Way You Are", artistName: "Bruno Mars", durationMs: 221000, albumArtUrl: null },
  { id: "mock-99", name: "Wonderful Tonight", artistName: "Eric Clapton", durationMs: 222000, albumArtUrl: null },
  { id: "mock-100", name: "Unchained Melody", artistName: "The Righteous Brothers", durationMs: 216000, albumArtUrl: null },
  { id: "mock-101", name: "I Don't Want to Miss a Thing", artistName: "Aerosmith", durationMs: 298000, albumArtUrl: null },
  { id: "mock-102", name: "Stand by Me", artistName: "Ben E. King", durationMs: 178000, albumArtUrl: null },
  { id: "mock-103", name: "Can't Help Myself (Sugar Pie, Honey Bunch)", artistName: "Four Tops", durationMs: 161000, albumArtUrl: null },

  // Mizrahi / dance-floor staples
  { id: "mock-104", name: "חיוך", artistName: "אייל גולן", durationMs: 209000, albumArtUrl: null },
  { id: "mock-105", name: "אדמה אדמתי", artistName: "זוהר ארגוב", durationMs: 245000, albumArtUrl: null },
  { id: "mock-106", name: "התקווה", artistName: "זוהר ארגוב", durationMs: 230000, albumArtUrl: null },
  { id: "mock-107", name: "פרח הלילך", artistName: "זוהר ארגוב", durationMs: 238000, albumArtUrl: null },
  { id: "mock-108", name: "בוא נדבר", artistName: "עמיר בניון", durationMs: 214000, albumArtUrl: null },
  { id: "mock-109", name: "עשה למעני", artistName: "עמיר בניון", durationMs: 206000, albumArtUrl: null },
];

export class MockSongProvider implements SongProvider {
  name = "mock" as const;

  async search(query: string): Promise<Track[]> {
    const q = query.trim().toLowerCase();
    if (!q) return CATALOG.slice(0, 20);
    return CATALOG.filter(
      (track) => track.name.toLowerCase().includes(q) || track.artistName.toLowerCase().includes(q),
    );
  }
}
