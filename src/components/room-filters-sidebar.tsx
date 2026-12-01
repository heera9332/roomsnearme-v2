'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SlidersHorizontal, Search, MapPin, IndianRupee, RotateCcw } from 'lucide-react'

const ROOM_TYPES = [
  { label: 'All Types', value: 'all' },
  { label: '1 RK', value: '1rk' },
  { label: '1 BHK', value: '1bhk' },
  { label: '2 BHK', value: '2bhk' },
  { label: '3 BHK', value: '3bhk' },
  { label: 'PG (Male)', value: 'pg_male' },
  { label: 'PG (Female)', value: 'pg_female' },
  { label: 'Hostel', value: 'hostel' },
  { label: 'Shared Room', value: 'shared' },
  { label: 'Other', value: 'other' },
] as const

const FURNISHING_OPTIONS = [
  { label: 'Any Furnishing', value: 'all' },
  { label: 'Unfurnished', value: 'unfurnished' },
  { label: 'Semi-Furnished', value: 'semi' },
  { label: 'Fully Furnished', value: 'furnished' },
] as const

export interface RoomFilterValues {
  s: string
  city: string
  type: string
  furnishing: string
  minPrice: string
  maxPrice: string
}

interface RoomFiltersSidebarProps {
  values: RoomFilterValues
  onChange: (next: Partial<RoomFilterValues>) => void
  onSubmit: (e: React.FormEvent) => void
  onReset: () => void
  hasActiveFilters: boolean
}

export function RoomFiltersSidebar({
  values,
  onChange,
  onSubmit,
  onReset,
  hasActiveFilters,
}: RoomFiltersSidebarProps) {
  return (
    <aside className="lg:col-span-1 lg:sticky lg:top-24">
      <Card className="rounded-xl border shadow-sm py-0 overflow-hidden gap-0">
        <CardHeader className="bg-muted/50 border-b py-3.5 px-4 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-primary" />
            Filter Rooms
          </CardTitle>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </CardHeader>

        <CardContent className="p-4">
          <form onSubmit={onSubmit} className="space-y-4">
            {/* Keyword Search */}
            <div className="space-y-1.5">
              <Label htmlFor="filter-search" className="text-xs font-semibold uppercase text-gray-600">
                Keyword
              </Label>
              <div className="relative">
                <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="filter-search"
                  type="text"
                  placeholder="Title or locality..."
                  value={values.s}
                  onChange={(e) => onChange({ s: e.target.value })}
                  className="pl-9 bg-white"
                />
              </div>
            </div>

            {/* City */}
            <div className="space-y-1.5">
              <Label htmlFor="filter-city" className="text-xs font-semibold uppercase text-gray-600">
                City
              </Label>
              <div className="relative">
                <MapPin className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="filter-city"
                  type="text"
                  placeholder="Bhopal, Indore, Sagar..."
                  value={values.city}
                  onChange={(e) => onChange({ city: e.target.value })}
                  className="pl-9 bg-white"
                />
              </div>
            </div>

            {/* Room Type */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-gray-600">Room Type</Label>
              <Select
                value={values.type || 'all'}
                onValueChange={(val) => onChange({ type: val === 'all' ? '' : val })}
              >
                <SelectTrigger className="bg-white h-9">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  {ROOM_TYPES.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Furnishing */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-gray-600">Furnishing</Label>
              <Select
                value={values.furnishing || 'all'}
                onValueChange={(val) => onChange({ furnishing: val === 'all' ? '' : val })}
              >
                <SelectTrigger className="bg-white h-9">
                  <SelectValue placeholder="Any Furnishing" />
                </SelectTrigger>
                <SelectContent>
                  {FURNISHING_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Monthly Rent Range */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-gray-600">
                Monthly Rent (₹)
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <IndianRupee className="h-3.5 w-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="number"
                    min={0}
                    placeholder="Min"
                    aria-label="Minimum monthly rent"
                    value={values.minPrice}
                    onChange={(e) => onChange({ minPrice: e.target.value })}
                    className="pl-7 bg-white"
                  />
                </div>
                <div className="relative">
                  <IndianRupee className="h-3.5 w-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="number"
                    min={0}
                    placeholder="Max"
                    aria-label="Maximum monthly rent"
                    value={values.maxPrice}
                    onChange={(e) => onChange({ maxPrice: e.target.value })}
                    className="pl-7 bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <Button type="submit" className="w-full cursor-pointer font-medium">
                Apply Filters
              </Button>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onReset}
                  className="w-full cursor-pointer"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </aside>
  )
}
