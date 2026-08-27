'use client'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'

export function PostsSearch() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [value, setValue] = useState('')

  // Keep input in sync with ?q= param in URL
  useEffect(() => {
    const query = searchParams.get('q') || ''
    setValue(query)
  }, [searchParams])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams(Array.from(searchParams.entries()))
    if (value.trim()) {
      params.set('q', value.trim())
    } else {
      params.delete('q')
    }
    params.delete('page') // Reset to page 1 on new search
    const qs = params.toString()
    router.push(`/blogs${qs ? `?${qs}` : ''}`)
  }

  function handleClear() {
    setValue('')
    const params = new URLSearchParams(Array.from(searchParams.entries()))
    params.delete('q')
    params.delete('page')
    const qs = params.toString()
    router.push(`/blogs${qs ? `?${qs}` : ''}`)
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 w-full max-w-md">
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <Input
          placeholder="Search articles & guides…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="pl-9 pr-8 text-sm h-10 rounded-lg bg-white shadow-sm"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <Button type="submit" className="bg-[#003b95] text-white hover:bg-blue-800 h-10 px-5 rounded-lg text-sm font-medium shadow-sm">
        Search
      </Button>
    </form>
  )
}
