import { Skeleton } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <div className="bg-zinc-50 pt-18">
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <Skeleton className="h-16 w-full rounded-full" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[288px_1fr] lg:px-8">
        <Skeleton className="hidden h-[640px] rounded-2xl lg:block" />
        <div className="space-y-5">
          <Skeleton className="h-10 w-72" />
          {Array.from({ length: 4 }, (_, skeletonIndex) => (
            <Skeleton key={skeletonIndex} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
