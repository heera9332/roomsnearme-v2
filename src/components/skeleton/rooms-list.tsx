import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function SkeletonBox({ className }: { className?: string }) {
  return <Skeleton className={`bg-gray-200 ${className || ''}`} />
}

/**
 * Skeleton card matching `RoomCard` layout.
 */
export function RoomCardSkeleton() {
  return (
    <div className="bg-white shadow-sm rounded-xl overflow-hidden border flex flex-col">
      <div className="relative aspect-[4/3] bg-gray-100 shrink-0">
        <SkeletonBox className="absolute inset-0 rounded-none" />
      </div>
      <div className="p-4 flex flex-col flex-1">
        <SkeletonBox className="h-5 w-3/4" />
        <SkeletonBox className="h-3.5 w-1/2 mt-2" />
        <SkeletonBox className="h-3.5 w-28 mt-2.5" />
        <div className="mt-auto pt-4">
          <SkeletonBox className="h-5 w-28" />
          <SkeletonBox className="h-9 w-full mt-3 rounded-lg" />
        </div>
      </div>
    </div>
  )
}

/**
 * Skeleton matching `RoomsList` (with optional filters sidebar for `/rooms`).
 */
export function RoomsListSkeleton({ showSearch = false }: { showSearch?: boolean }) {
  const gridClassName = showSearch
    ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'
    : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6'

  const catalogSkeleton = (
    <div className="min-w-0" aria-busy="true" aria-live="polite">
      <div className="flex items-center justify-between mb-6">
        <SkeletonBox className="h-8 w-44" />
        <SkeletonBox className="h-4 w-28" />
      </div>
      <div className={gridClassName}>
        {Array.from({ length: showSearch ? 6 : 8 }).map((_, i) => (
          <RoomCardSkeleton key={`room-sk-${i}`} />
        ))}
      </div>
    </div>
  )

  if (!showSearch) {
    return catalogSkeleton
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start" aria-busy="true" aria-live="polite">
      <aside className="lg:col-span-1 lg:sticky lg:top-24">
        <Card className="rounded-xl border shadow-sm py-0 overflow-hidden gap-0">
          <CardHeader className="bg-muted/50 border-b py-3.5 px-4 flex flex-row items-center justify-between">
            <SkeletonBox className="h-5 w-24" />
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={`filter-sk-${i}`} className="space-y-1.5">
                <SkeletonBox className="h-3.5 w-20" />
                <SkeletonBox className="h-9 w-full rounded-md" />
              </div>
            ))}
            <SkeletonBox className="h-9 w-full rounded-md mt-2" />
          </CardContent>
        </Card>
      </aside>
      <div className="lg:col-span-3 min-w-0">{catalogSkeleton}</div>
    </div>
  )
}

/**
 * Page-level skeleton matching `/rooms` Suspense fallback.
 */
export function RoomsPageSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <RoomsListSkeleton showSearch={true} />
    </div>
  )
}
