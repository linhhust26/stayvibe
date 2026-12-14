import { BadgePercent, Headphones, ShieldCheck, Sparkles } from "lucide-react";

const VALUE_PROPOSITIONS = [
  {
    icon: BadgePercent,
    title: "Giá tốt nhất",
    description: "Giá trực tiếp từ chuỗi khách sạn, không phí ẩn. Hoàn tiền chênh lệch nếu bạn tìm thấy giá rẻ hơn.",
  },
  {
    icon: ShieldCheck,
    title: "Đặt phòng an toàn",
    description: "Thanh toán được mã hóa, xác nhận tức thì và chính sách hủy linh hoạt cho hầu hết chỗ nghỉ.",
  },
  {
    icon: Sparkles,
    title: "Chỗ nghỉ tuyển chọn",
    description: "Mọi khách sạn đều được đội ngũ StayVibe duyệt trước khi lên sàn để đảm bảo chất lượng.",
  },
  {
    icon: Headphones,
    title: "Hỗ trợ 24/7",
    description: "Đội ngũ chăm sóc khách hàng luôn sẵn sàng hỗ trợ bạn bằng tiếng Việt mọi lúc.",
  },
];

export function ValuePropositionSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 lg:px-8">
      <div className="grid gap-6 rounded-3xl bg-zinc-100/70 p-6 sm:grid-cols-2 sm:p-10 lg:grid-cols-4">
        {VALUE_PROPOSITIONS.map((valueProposition) => (
          <div key={valueProposition.title} className="group">
            <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-zinc-200 transition-all duration-300 group-hover:-translate-y-1 group-hover:bg-brand-600 group-hover:text-white">
              <valueProposition.icon className="size-5" />
            </span>
            <h3 className="mt-4 font-semibold text-zinc-900">{valueProposition.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">{valueProposition.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
