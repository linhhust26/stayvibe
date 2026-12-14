import { HeroSection } from "@/components/home/hero-section";
import { PropertyTypeSection } from "@/components/home/property-type-section";
import { FeaturedHotelsSection } from "@/components/home/featured-hotels-section";
import { ValuePropositionSection } from "@/components/home/value-proposition-section";
import { PartnerCallToActionSection } from "@/components/home/partner-call-to-action-section";
import { getFeaturedHotels, getPropertyTypes } from "@/lib/api/hotel-api";

// Render theo từng request để build không phụ thuộc backend; dữ liệu vẫn được cache qua fetch revalidate.
export const dynamic = "force-dynamic";

const FEATURED_HOTEL_LIMIT = 8;

export default async function HomePage() {
  const [propertyTypes, featuredHotels] = await Promise.all([
    getPropertyTypes(),
    getFeaturedHotels(FEATURED_HOTEL_LIMIT),
  ]);

  return (
    <>
      <HeroSection />
      <PropertyTypeSection propertyTypes={propertyTypes} />
      <FeaturedHotelsSection hotels={featuredHotels} />
      <ValuePropositionSection />
      <PartnerCallToActionSection />
    </>
  );
}
