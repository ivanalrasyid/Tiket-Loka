import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-xl ${className}`}
    />
  );
}

export function EventCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-card">
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3.5 w-20 rounded-full" />
          <Skeleton className="h-3.5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-2/3" />
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-2.5 w-14 rounded-full" />
            <Skeleton className="h-5 w-24" />
          </div>
          <Skeleton className="h-9 w-20 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
