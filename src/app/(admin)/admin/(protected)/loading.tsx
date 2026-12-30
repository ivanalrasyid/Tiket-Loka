import { TiketLokaLogoLoader } from "@/components/ui/tiketloka-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminSectionLoading() {
  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-32 rounded-full" />
          <Skeleton className="h-8 w-60" />
        </div>
        <TiketLokaLogoLoader compact label="Memuat data CMS..." />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-card"
          >
            <div className="flex items-start justify-between">
              <Skeleton className="h-3.5 w-28 rounded-full" />
              <Skeleton className="w-10 h-10 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-3 w-24 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Skeleton className="xl:col-span-8 h-80 rounded-2xl" />
        <Skeleton className="xl:col-span-4 h-80 rounded-2xl" />
      </div>

      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}
