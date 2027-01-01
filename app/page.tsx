import { HomeHero } from "@/components/HomeHero";
import { getEventSettings } from "@/lib/settings";

export const instant = false;

export default async function Home() {
  const { weddingDate, weddingTime, venueName, venueAddress } = await getEventSettings();
  return (
    <HomeHero weddingDate={weddingDate} weddingTime={weddingTime} venueName={venueName} venueAddress={venueAddress} />
  );
}
