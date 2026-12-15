import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div className="mx-auto max-w-5xl space-y-4 px-4 pt-24 pb-16" aria-busy="true" aria-label="Đang tải đơn đặt phòng">
    <Skeleton className="h-10 w-64" />
    {[1, 2, 3].map((item) => <Skeleton className="h-28 w-full rounded-2xl" key={item} />)}
  </div>;
}
