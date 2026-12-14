import { ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PartnerCallToActionSection() {
  return (
    <section id="partner" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-zinc-950 px-6 py-14 sm:px-12">
        <div aria-hidden className="absolute -top-24 -right-24 size-72 rounded-full bg-brand-500/30 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-zinc-950/40 blur-3xl" />

        <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-brand-100">
              <Building2 className="size-4" /> Dành cho chủ chuỗi khách sạn
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Quản lý mọi chi nhánh trên một nền tảng
            </h2>
            <p className="mt-3 text-base leading-relaxed text-brand-100/90">
              Đăng chỗ nghỉ, quản lý loại phòng, giá và nhân viên theo từng chi nhánh – tiếp cận hàng triệu du khách
              trên sàn StayVibe.
            </p>
          </div>
          <Button
            size="lg"
            className="group h-12 shrink-0 rounded-full bg-white px-7 text-base font-semibold text-brand-800 hover:bg-brand-50"
          >
            Trở thành đối tác
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </div>
    </section>
  );
}
