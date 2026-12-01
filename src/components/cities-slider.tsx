'use client'
import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel'

const cities = [
  {
    name: 'Sagar',
    roomsLink: '/blogs/rooms-in-sagar',
    cityImages:
      'https://media.roomsnearme.in/wp-content/uploads/2025/03/Cantt_Mall_In_Sagar_City.png',
  },
  {
    name: 'Damoh',
    roomsLink: '/blogs/rooms-in-damoh',
    cityImages: 'https://media.roomsnearme.in/wp-content/uploads/2025/03/DamohGhantaghar2.jpg',
  },
  {
    name: 'Chhattarpur',
    cityImages:
      'https://media.roomsnearme.in/wp-content/uploads/2025/03/Khajuraho.KandariyaMahadeva-scaled.jpg',
  },
  {
    name: 'Teekamkamgarh',
    cityImages:
      'https://media.roomsnearme.in/wp-content/uploads/2025/03/Interior_View_of_Janaki_Temple_Janakpur-September_22_2016-IMG_7454.jpg',
  },
  {
    name: 'Panna',
    cityImages: 'https://media.roomsnearme.in/wp-content/uploads/2025/03/Parnami_temple_panna.jpg',
  },
  {
    name: 'Niwari',
    cityImages:
      'https://media.roomsnearme.in/wp-content/uploads/2025/03/Chhatris-Cenotaphs_on_the_bank_of_Betwa_RiverOrcha_Madhya_Pradesh.jpg',
  },
  {
    name: 'Jhhasi',
    cityImages: 'https://media.roomsnearme.in/wp-content/uploads/2025/03/Ram_Raja_Temple.jpg',
  },
]

function CitiesSlider() {
  const [api, setApi] = useState<CarouselApi>()
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])

  useEffect(() => {
    if (!api) return

    const updateState = () => {
      setScrollSnaps(api.scrollSnapList())
      setSelectedIndex(api.selectedScrollSnap())
    }

    updateState()
    api.on('select', updateState)
    api.on('reInit', updateState)

    return () => {
      api.off('select', updateState)
      api.off('reInit', updateState)
    }
  }, [api])

  return (
    <div className="w-full relative">
      <h2 className="text-2xl font-semibold mb-6">Rooms In Cities</h2>

      <Carousel
        setApi={setApi}
        opts={{
          align: 'start',
          loop: true,
          dragFree: true,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-2.5 sm:-ml-5 md:-ml-[30px] lg:-ml-10">
          {cities.map((city) => (
            <CarouselItem
              key={city.name}
              className="pl-2.5 sm:pl-5 md:pl-[30px] lg:pl-10 sm:basis-1/2 md:basis-1/3 lg:basis-1/4"
            >
              <Link href={`/rooms?city=${city.name}`}>
                <div className="relative overflow-hidden shadow-md rounded-lg">
                  <Image
                    width={1000}
                    height={1000}
                    src={city.cityImages}
                    alt={city.name}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-2 text-center">
                    {city.name}
                  </div>
                </div>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>

        <CarouselPrevious className="-left-5 size-10 bg-white border-0 text-gray-800 shadow-md hover:bg-gray-100 cursor-pointer" />
        <CarouselNext className="-right-5 size-10 bg-white border-0 text-gray-800 shadow-md hover:bg-gray-100 cursor-pointer" />
      </Carousel>

      {scrollSnaps.length > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => api?.scrollTo(index)}
              className={`h-2.5 w-2.5 rounded-full transition-colors cursor-pointer ${
                selectedIndex === index ? 'bg-primary' : 'bg-gray-300 hover:bg-gray-400'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default CitiesSlider
