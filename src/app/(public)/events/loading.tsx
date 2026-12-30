import { TiketLokaLogoLoader } from "@/components/ui/tiketloka-loader";
import { EventCardSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function EventsCatalogLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28 rounded-full" />
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <TiketLokaLogoLoader compact label="Memuat katalog..." />
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-card">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <Skeleton className="md:col-span-6 h-11 rounded-xl" />
          <Skeleton className="md:col-span-3 h-11 rounded-xl" />
          <Skeleton className="md:col-span-3 h-11 rounded-xl" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-8 w-28 rounded-full shrink-0" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <EventCardSkeleton key={idx} />
        ))}
      </div>
    </div>
  );
}
