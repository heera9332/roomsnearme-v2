import { Suspense } from 'react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import Image from 'next/image'
import Link from 'next/link'
import type { Metadata, Viewport } from 'next'
import { queryPosts, queryCategories } from '@/utils/api'
import type { Category, Post } from '@/payload-types'
import { PostsSearch } from '@/components/posts-search'
import { getSafeMediaUrl } from '@/lib/utils'
import { Calendar, User, ArrowRight, Tag, BookOpen, Layers } from 'lucide-react'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

interface BlogsPageProps {
  searchParams: Promise<{
    q?: string
    cat?: string
    page?: string
  }>
}

export async function generateMetadata({ searchParams }: BlogsPageProps): Promise<Metadata> {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q : ''
  const cat = typeof sp.cat === 'string' ? sp.cat : ''

  let title = 'Blogs & Guides | RoomsNearMe'
  let description =
    'Browse the latest articles, rental advice, city living guides, and tenant tips on RoomsNearMe.'

  if (q) {
    title = `Search: "${q}" | Blogs - RoomsNearMe`
    description = `Blog articles matching "${q}" on RoomsNearMe.`
  } else if (cat) {
    title = `${cat.charAt(0).toUpperCase() + cat.slice(1)} Blogs | RoomsNearMe`
    description = `Read our latest articles and insights on ${cat}.`
  }

  return {
    title,
    description,
    keywords: ['rooms near me blog', 'rental tips', 'student accommodation', 'hostel guides', 'tenant advice'],
    openGraph: {
      title,
      description,
      url: 'https://roomsnearme.in/blogs',
      type: 'website',
    },
  }
}

export default async function BlogsPage({ searchParams }: BlogsPageProps) {
  const sp = await searchParams
  const query = typeof sp.q === 'string' ? sp.q : ''
  const categoryParam = typeof sp.cat === 'string' ? sp.cat : ''
  const currentPage = Number(typeof sp.page === 'string' ? sp.page : 1) || 1
  const limit = 9

  // SSR Data Fetching in parallel
  const [postsData, categories] = await Promise.all([
    queryPosts({
      q: query,
      category: categoryParam,
      page: currentPage,
      limit,
    }),
    queryCategories(),
  ])

  const { docs: posts, totalDocs, totalPages, page, hasPrevPage, hasNextPage } = postsData

  // Helper to build URL with preserved query parameters
  const buildPageUrl = (targetPage: number) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (categoryParam) params.set('cat', categoryParam)
    if (targetPage > 1) params.set('page', String(targetPage))
    const qs = params.toString()
    return `/blogs${qs ? `?${qs}` : ''}`
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Top Banner / Heading */}
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Articles & Insights</h1>
        <p className="text-gray-600 mt-2 text-sm md:text-base max-w-2xl">
          Helpful tips, city relocation guides, rental budgeting advice, and tenant stories from the RoomsNearMe community.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-1 space-y-6">
          {/* Categories Card */}
          <Card className="rounded-xl border shadow-sm overflow-hidden">
            <CardHeader className="bg-gray-50/70 border-b py-3 px-4">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                Categories
              </h2>
            </CardHeader>
            <CardContent className="p-3">
              <ul className="space-y-1 text-sm font-medium">
                <li>
                  <Link
                    href={query ? `/blogs?q=${encodeURIComponent(query)}` : '/blogs'}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg transition ${
                      !categoryParam
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <span>All Articles</span>
                  </Link>
                </li>
                {categories.map((cat: Category) => {
                  const catName = cat.name || ''
                  const isActive = categoryParam.toLowerCase() === catName.toLowerCase()
                  const href = `/blogs?cat=${encodeURIComponent(catName)}${
                    query ? `&q=${encodeURIComponent(query)}` : ''
                  }`

                  return (
                    <li key={cat.id}>
                      <Link
                        href={href}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg transition ${
                          isActive
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <span className="capitalize">{cat.name}</span>
                        {cat.posts && Array.isArray(cat.posts) && cat.posts.length > 0 && (
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${
                              isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {cat.posts.length}
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>

          {/* Quick Help Card */}
          <Card className="p-5 rounded-xl border-0 bg-gradient-to-br from-blue-900 to-indigo-900 text-white shadow-sm">
            <BookOpen className="w-8 h-8 text-amber-400 mb-3" />
            <h3 className="font-bold text-base mb-1 text-white">Looking for a Room?</h3>
            <p className="text-xs text-blue-100 leading-relaxed mb-4">
              Explore verified 1 RK, 1 BHK, 2 BHK, and PG listings in top cities.
            </p>
            <Link
              href="/rooms"
              className="inline-block bg-amber-400 text-gray-900 font-semibold px-4 py-2 rounded-lg text-xs hover:bg-amber-300 transition"
            >
              Browse Rooms Catalog →
            </Link>
          </Card>
        </aside>

        {/* Main Content Area */}
        <main className="lg:col-span-3 min-w-0">
          {/* Search bar & Active filter indicators */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <Suspense fallback={<div className="h-10 w-full max-w-md rounded-lg bg-gray-100 animate-pulse" />}>
              <PostsSearch />
            </Suspense>

            {(query || categoryParam) && (
              <div className="flex items-center gap-2 flex-wrap text-xs text-gray-600">
                <span>Active filters:</span>
                {categoryParam && (
                  <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-medium flex items-center gap-1 border border-blue-100">
                    <Tag className="w-3 h-3" /> Category: {categoryParam}
                  </span>
                )}
                {query && (
                  <span className="bg-gray-100 text-gray-800 px-2.5 py-1 rounded-full font-medium">
                    Search: &quot;{query}&quot;
                  </span>
                )}
                <Link href="/blogs" className="text-red-600 hover:underline ml-1">
                  Reset
                </Link>
              </div>
            )}
          </div>

          {/* Posts Grid */}
          {posts.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border p-8 shadow-sm">
              <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-gray-900">No blog posts found</h2>
              <p className="text-sm text-gray-500 mt-1 mb-4">
                {query || categoryParam
                  ? 'No articles match your current search or category filter.'
                  : 'Check back soon for new articles and updates.'}
              </p>
              {(query || categoryParam) && (
                <Link
                  href="/blogs"
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-xs font-medium hover:bg-primary/90 transition inline-block"
                >
                  View All Articles
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((blog: Post) => {
                const featuredImgUrl = getSafeMediaUrl(
                  blog?.featuredImage,
                  '/images/placeholder.avif',
                )

                const authorName =
                  typeof blog?.author === 'object' && blog.author?.name
                    ? blog.author.name
                    : 'RoomsNearMe Team'

                const formattedDate = blog.publishedDate
                  ? new Date(blog.publishedDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : blog.createdAt
                  ? new Date(blog.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : null

                return (
                  <Card
                    key={blog.id}
                    className="rounded-xl overflow-hidden border shadow-sm hover:shadow-md transition flex flex-col justify-between group bg-white"
                  >
                    <CardContent className="p-0">
                      <Link href={`/blogs/${blog.slug || blog.id}`} className="block relative aspect-[16/10] bg-gray-100 overflow-hidden">
                        <Image
                          src={featuredImgUrl}
                          alt={blog.title}
                          fill
                          unoptimized={featuredImgUrl.startsWith('/api/media/')}
                          sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
                          className="object-cover group-hover:scale-105 transition duration-300"
                        />
                      </Link>
                      <div className="p-5">
                        <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                          {formattedDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              {formattedDate}
                            </span>
                          )}
                          <span className="flex items-center gap-1 truncate max-w-[120px]">
                            <User className="w-3.5 h-3.5 text-gray-400" />
                            {authorName}
                          </span>
                        </div>

                        <h2 className="text-base font-bold text-gray-900 line-clamp-2 group-hover:text-primary transition">
                          <Link href={`/blogs/${blog.slug || blog.id}`}>{blog.title}</Link>
                        </h2>

                        {blog.excerpt && (
                          <p className="text-xs text-gray-600 line-clamp-3 mt-2 leading-relaxed">
                            {blog.excerpt}
                          </p>
                        )}
                      </div>
                    </CardContent>

                    <CardFooter className="p-5 pt-0">
                      <Link
                        href={`/blogs/${blog.slug || blog.id}`}
                        className="text-xs font-semibold text-primary hover:text-primary/80 flex items-center gap-1 transition mt-auto"
                      >
                        Read Article <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          )}

          {/* SSR Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-10">
              {hasPrevPage && (
                <Link
                  href={buildPageUrl(page - 1)}
                  className="px-3 py-1.5 rounded-lg border text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                >
                  Previous
                </Link>
              )}

              {Array.from({ length: totalPages }, (_, i) => {
                const p = i + 1
                const isCurrent = p === page
                return (
                  <Link
                    key={p}
                    href={buildPageUrl(p)}
                    className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-medium transition ${
                      isCurrent
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'border text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {p}
                  </Link>
                )
              })}

              {hasNextPage && (
                <Link
                  href={buildPageUrl(page + 1)}
                  className="px-3 py-1.5 rounded-lg border text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
