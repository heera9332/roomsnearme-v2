import { Card } from '../ui/card'
import { Separator } from '../ui/separator'
import { Skeleton } from '../ui/skeleton'

function SkeletonBox({ className }: { className?: string }) {
  return <Skeleton className={`bg-gray-200 ${className || ''}`} />
}

function Lines({ rows = 3, className = '' }: { rows?: number; className?: string }) {
  return (
    <div className={`space-y-2.5 ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonBox key={i} className={i === rows - 1 ? 'h-4 w-2/3' : 'h-4 w-full'} />
      ))}
    </div>
  )
}

/**
 * Page-level skeleton matching the exact layout of `/rooms/[id]`.
 */
export function RoomPageSkeleton() {
  return (
    <div className="mt-10 p-4 max-w-7xl mx-auto" aria-busy="true" aria-live="polite">
      {/* Back to Rooms */}
      <div className="mb-4">
        <SkeletonBox className="h-4 w-28" />
      </div>

      {/* Header Row: Title/Location + Price/Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-6">
        <div className="space-y-2">
          <SkeletonBox className="h-9 w-64 sm:w-96" />
          <SkeletonBox className="h-4 w-48" />
        </div>
        <div className="flex flex-col md:items-end gap-1.5">
          <SkeletonBox className="h-8 w-36" />
          <SkeletonBox className="h-5 w-16 rounded-full" />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Main content */}
        <div className="col-span-12 md:col-span-8">
          {/* Hero / Gallery */}
          <div className="relative w-full overflow-hidden shadow-sm rounded-xl mb-6 aspect-[16/10] bg-gray-100">
            <SkeletonBox className="absolute inset-0 rounded-xl" />
          </div>

          {/* About this Property */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <SkeletonBox className="h-7 w-44 mb-3" />
            <Lines rows={5} />
          </Card>

          {/* Property Highlights */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <SkeletonBox className="h-7 w-44 mb-4" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="p-3 bg-gray-50 rounded-lg space-y-2">
                  <SkeletonBox className="h-3 w-20" />
                  <SkeletonBox className="h-4 w-24" />
                </div>
              ))}
            </div>
          </Card>

          {/* Amenities Included */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <SkeletonBox className="h-7 w-44 mb-3" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonBox key={i} className="h-8 w-24 rounded-lg" />
              ))}
            </div>
          </Card>

          {/* Location on Map */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <SkeletonBox className="h-7 w-40 mb-4" />
            <div className="relative w-full overflow-hidden rounded-xl aspect-[16/9]">
              <SkeletonBox className="absolute inset-0 rounded-xl" />
            </div>
            <SkeletonBox className="h-4 w-36 mt-3" />
          </Card>

          {/* Reviews */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <SkeletonBox className="h-7 w-36 mb-4" />
            <Lines rows={3} />
          </Card>

          {/* Write a Review */}
          <Card className="p-6 border rounded-xl shadow-sm mb-6">
            <SkeletonBox className="h-6 w-36 mb-2" />
            <SkeletonBox className="h-4 w-56 mb-4" />
            <SkeletonBox className="h-6 w-32 mb-4" />
            <SkeletonBox className="h-24 w-full mb-4" />
            <SkeletonBox className="h-9 w-32" />
          </Card>

          {/* Related Rooms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="overflow-hidden rounded-xl">
                <div className="relative aspect-[4/3]">
                  <SkeletonBox className="absolute inset-0 rounded-none" />
                </div>
                <div className="p-4 space-y-2">
                  <SkeletonBox className="h-5 w-3/4" />
                  <SkeletonBox className="h-4 w-1/2" />
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-span-12 md:col-span-4 space-y-6">
          <Card className="p-6 border rounded-xl shadow-sm sticky top-24">
            {/* Reserve this Room */}
            <SkeletonBox className="h-6 w-44 mb-4" />

            <div className="space-y-4">
              {/* Date Range Picker trigger */}
              <div className="space-y-1.5">
                <SkeletonBox className="h-3.5 w-40" />
                <SkeletonBox className="h-10 w-full rounded-md" />
              </div>

              {/* Occupants / Units */}
              <div className="space-y-1.5">
                <SkeletonBox className="h-3.5 w-28" />
                <SkeletonBox className="h-9 w-full rounded-lg" />
              </div>

              {/* Proceed to Checkout */}
              <SkeletonBox className="h-10 w-full rounded-lg" />
            </div>

            <Separator className="my-6" />

            {/* Need Assistance? */}
            <div className="space-y-3">
              <SkeletonBox className="h-4 w-32" />
              <Lines rows={2} />
              <div className="flex flex-col gap-2">
                <SkeletonBox className="h-8 w-full rounded-lg" />
                <SkeletonBox className="h-8 w-full rounded-lg" />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}