import '../blog-style.css'
import Content from '@/components/content'
import type { Post } from '@/payload-types'
import { queryAllPostSlugs, queryPostBySlug, queryRecentPosts } from '@/utils/api'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { Calendar, User, ArrowLeft, ArrowRight, Share2, BookOpen } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

export const revalidate = 3600
export const dynamicParams = true

export async function generateStaticParams() {
  return queryAllPostSlugs()
}

interface BlogPostPageProps {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post: Post | null = await queryPostBySlug({ slug })
  if (!post) return {}

  const metaImgUrl =
    typeof post.meta?.image === 'object' && post.meta.image?.url ? post.meta.image.url : null
  const featuredImgUrl =
    typeof post.featuredImage === 'object' && post.featuredImage?.url
      ? post.featuredImage.url
      : null
  const imgUrl = metaImgUrl || featuredImgUrl || 'https://roomsnearme.in/og/blog.png'

  const metaTitle = post.meta?.title || `${post.title} | RoomsNearMe Blog`
  const metaDescription =
    post.meta?.description || post.excerpt || `Read article: ${post.title} on RoomsNearMe.`

  return {
    title: metaTitle,
    description: metaDescription,
    alternates: {
      canonical: `https://roomsnearme.in/blogs/${slug}`,
    },
    openGraph: {
      title: post.meta?.title || post.title,
      description: post.meta?.description || post.excerpt || '',
      images: [{ url: imgUrl, width: 1200, height: 630, alt: post.title }],
      url: `https://roomsnearme.in/blogs/${slug}`,
      type: 'article',
      publishedTime: post.publishedDate || post.createdAt,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.meta?.title || post.title,
      description: post.meta?.description || post.excerpt || '',
      images: [imgUrl],
    },
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  const post: Post | null = await queryPostBySlug({ slug })

  if (!post) return notFound()

  // Fetch recent/related posts for bottom recommendations
  const recentPosts = await queryRecentPosts({ excludeId: post.id, limit: 3 })

  const featuredImgUrl =
    typeof post.featuredImage === 'object' && post.featuredImage?.url
      ? post.featuredImage.url
      : null

  const authorName =
    typeof post.author === 'object' && post.author?.name
      ? post.author.name
      : 'RoomsNearMe Team'

  const formattedDate = post.publishedDate
    ? new Date(post.publishedDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : post.createdAt
    ? new Date(post.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <article className="min-h-screen max-w-5xl mx-auto px-4 py-8">
      {/* Breadcrumbs & Back button */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/blogs"
          className="text-xs font-semibold text-gray-500 hover:text-primary flex items-center gap-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to all articles
        </Link>
      </div>

      {/* Article Header */}
      <header className="mb-8">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-tight mb-4">
          {post.title}
        </h1>

        {post.excerpt && (
          <p className="text-lg text-gray-600 leading-relaxed mb-6 font-normal">
            {post.excerpt}
          </p>
        )}

        <div className="flex items-center gap-4 text-xs sm:text-sm text-gray-500 pb-6 border-b">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs">
              {authorName.charAt(0)}
            </div>
            <span className="font-medium text-gray-800">{authorName}</span>
          </div>

          {formattedDate && (
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4 text-gray-400" />
              {formattedDate}
            </span>
          )}
        </div>
      </header>

      {/* Hero Image */}
      {featuredImgUrl && (
        <div className="relative w-full aspect-[16/9] md:aspect-[21/9] rounded-2xl overflow-hidden mb-10 shadow-sm bg-gray-100">
          <Image
            src={featuredImgUrl}
            fill
            alt={post.title}
            className="object-cover"
            priority
            sizes="(min-width: 1024px) 1024px, 100vw"
          />
        </div>
      )}

      {/* Lexical RichText Body */}
      <div className="prose prose-lg max-w-none text-gray-800 leading-relaxed mb-12 blog-content">
        <Content {...post} />
      </div>

      {/* Related / Recent Articles */}
      {recentPosts.length > 0 && (
        <section className="mt-16 pt-10 border-t">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Related Articles
            </h2>
            <Link href="/blogs" className="text-xs font-semibold text-primary hover:underline">
              Explore All →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {recentPosts.map((related) => {
              const relImg =
                typeof related.featuredImage === 'object' && related.featuredImage?.url
                  ? related.featuredImage.url
                  : '/images/placeholder.avif'

              return (
                <Card key={related.id} className="rounded-xl overflow-hidden border shadow-sm hover:shadow-md transition flex flex-col justify-between bg-white">
                  <CardContent className="p-0">
                    <Link href={`/blogs/${related.slug || related.id}`} className="block relative aspect-[16/10] bg-gray-100 overflow-hidden">
                      <Image
                        src={relImg}
                        alt={related.title}
                        fill
                        className="object-cover hover:scale-105 transition duration-300"
                      />
                    </Link>
                    <div className="p-4">
                      <h3 className="font-bold text-gray-900 text-sm line-clamp-2 hover:text-primary transition">
                        <Link href={`/blogs/${related.slug || related.id}`}>{related.title}</Link>
                      </h3>
                      {related.excerpt && (
                        <p className="text-xs text-gray-500 line-clamp-2 mt-1.5 leading-relaxed">
                          {related.excerpt}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>
      )}
    </article>
  )
}
