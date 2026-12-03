import { HomeContent } from "@/components/sections/HomeContent";
import { getActivePlans } from "@/lib/plans-service";

export default async function HomePage() {
  const plans = await getActivePlans();
  return <HomeContent plans={plans} />;
}
