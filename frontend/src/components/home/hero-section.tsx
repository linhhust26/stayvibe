import Image from "next/image";
import { Sparkles } from "lucide-react";
import { HotelSearchBar } from "@/components/search/hotel-search-bar";
import { unsplashImageUrl } from "@/lib/mock/mock-data";

const HERO_IMAGE_URL = unsplashImageUrl("1528127269322-539801943592").replace("w=1200", "w=2400");

const HIGHLIGHT_STATISTICS = [
  { value: "2.500+", label: "Chỗ nghỉ đối tác" },
  { value: "63", label: "Tỉnh thành" },
  { value: "4,8/5", label: "Mức hài lòng" },
];

export function HeroSection() {
  return (
    <section className="relative isolate">
      <div className="relative flex min-h-[640px] items-center overflow-hidden bg-zinc-950 pt-18 lg:min-h-[720px]">
        <Image
          src={HERO_IMAGE_URL}
          alt="Vịnh Hạ Long nhìn từ trên cao"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/70 via-zinc-950/30 to-zinc-950/80" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/60 via-transparent to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-32 sm:px-6 lg:px-8">
          <div className="max-w-3xl animate-in fade-in-0 slide-in-from-bottom-4 duration-700">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-md">
              <Sparkles className="size-4 text-brand-100" />
              Ưu đãi mùa lễ hội – giảm đến 30%
            </span>
            <h1 className="mt-6 text-4xl leading-tight font-extrabold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl">
              Tìm chốn dừng chân <span className="bg-gradient-to-r from-brand-100 to-white bg-clip-text text-transparent">đúng vibe</span> của bạn
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-200">
              Hàng nghìn khách sạn, resort, biệt thự và homestay được tuyển chọn trên khắp Việt Nam – đặt nhanh, giá
              minh bạch, xác nhận tức thì.
            </p>

            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
              {HIGHLIGHT_STATISTICS.map((statistic) => (
                <div key={statistic.label}>
                  <dt className="text-sm text-zinc-300">{statistic.label}</dt>
                  <dd className="text-2xl font-bold text-white">{statistic.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm nổi, đè lên mép dưới của banner. */}
      <div className="relative z-20 mx-auto -mt-20 max-w-5xl px-4 sm:px-6 md:-mt-12 lg:px-8">
        <HotelSearchBar variant="hero" />
      </div>
    </section>
  );
}
