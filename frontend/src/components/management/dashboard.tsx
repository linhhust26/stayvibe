import type { PortfolioMetrics } from "@/lib/api/management-api";
import { BOOKING_STATUS_LABELS } from "@/lib/booking-status";
import { formatCurrency } from "@/lib/format";
import { Empty, Panel } from "./workspace";

export const HOTEL_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp", PENDING_APPROVAL: "Chờ duyệt", ACTIVE: "Đang hoạt động",
  REJECTED: "Bị từ chối", SUSPENDED: "Tạm ngưng",
};

export function Dashboard({ metrics }: { metrics: PortfolioMetrics }) {
  const cards = [
    ["Cơ sở lưu trú", metrics.hotels], ["Phòng vật lý", metrics.rooms],
    ["Tổng đơn", metrics.bookings], ["Doanh thu giả lập", formatCurrency(metrics.simulatedRevenue)],
    ...(metrics.users === null ? [] : [["Người dùng", metrics.users], ["Chủ khách sạn", metrics.vendors], ["Nhân viên", metrics.staff]]),
  ];
  const max = Math.max(1, ...metrics.months.map((item) => item.bookings));
  return <>
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {cards.map(([label, value]) => <div key={label} className="min-w-0 rounded-2xl border bg-white p-4">
        <dt className="text-sm text-zinc-600">{label}</dt>
        <dd className="mt-2 break-words text-lg font-semibold sm:text-2xl">{value}</dd>
      </div>)}
    </dl>
    <div className="grid gap-4 sm:grid-cols-2">
      <Panel title="Trạng thái khách sạn"><Breakdown values={metrics.hotelStatuses} labels={HOTEL_STATUS_LABELS} /></Panel>
      <Panel title="Trạng thái đơn"><Breakdown values={metrics.bookingStatuses} labels={BOOKING_STATUS_LABELS} /></Panel>
    </div>
    <Panel title="Đơn và doanh thu giả lập theo tháng nhận phòng">
      {metrics.months.length === 0 ? <Empty>Chưa có đơn trong kỳ thống kê.</Empty> : <ol className="space-y-3">
        {metrics.months.map((month) => <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 text-sm" key={`${month.year}-${month.month}`}>
          <span>{month.month}/{month.year}</span>
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap gap-x-3"><span>{month.bookings} đơn</span><strong>{formatCurrency(month.simulatedRevenue)}</strong></div>
            <div className="h-2 rounded bg-zinc-100" aria-hidden><div className="h-2 rounded bg-brand-600" style={{ width: `${100 * month.bookings / max}%` }} /></div>
          </div>
        </li>)}
      </ol>}
    </Panel>
  </>;
}

function Breakdown({ values, labels }: { values: Record<string, number>; labels: Record<string, string> }) {
  if (!Object.keys(values).length) return <Empty>Chưa có dữ liệu.</Empty>;
  return <dl className="grid gap-2">{Object.entries(values).map(([key, count]) =>
    <div key={key} className="flex justify-between gap-3 text-sm"><dt>{labels[key] ?? key}</dt><dd className="font-semibold">{count}</dd></div>,
  )}</dl>;
}
