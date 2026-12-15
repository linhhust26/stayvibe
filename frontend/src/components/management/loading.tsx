import { Skeleton } from "@/components/ui/skeleton";

export default function ManagementLoading() {
  return <section className="mx-auto grid max-w-6xl gap-4 p-5" aria-busy="true" aria-label="Đang tải dữ liệu vận hành">
    <Skeleton className="h-9 w-48" />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {[1, 2, 3].map((item) => <Skeleton className="h-20 rounded-xl" key={item} />)}
    </div>
    <Skeleton className="h-48 rounded-xl" />
  </section>;
}
