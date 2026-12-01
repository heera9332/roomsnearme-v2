import Loader from '@/components/loader'
import RoomsList from '@/components/rooms-list'
import { Suspense } from 'react'

const RoomsPage = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <RoomsList showPagination={true} showSearch={true} />
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<Loader />}>
      <RoomsPage />
    </Suspense>
  )
}
