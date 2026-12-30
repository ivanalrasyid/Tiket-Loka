import { TiketLokaLogoLoader } from "@/components/ui/tiketloka-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function OrdersLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28 rounded-full" />
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <TiketLokaLogoLoader compact label="Memuat portal tiket..." />
      </div>

      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-64 rounded-3xl" />
    </div>
  );
}
