import "../blog-style.css";
import Content from '@/components/content'
import { Post } from '@/payload-types'
import { queryPostBySlug } from '@/utils/api' 
import Image from 'next/image'
import { notFound } from 'next/navigation'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post: Post | null = await queryPostBySlug({ slug })
  if (!post) return {}

  const imgUrl =
    typeof post.featuredImage === 'object' && post.featuredImage?.url
      ? post.featuredImage.url
      : '/placeholder.jpg'

  return {
    title: post.title || 'Blog - Rooms Near Me',
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt || '',
      images: [imgUrl],
      url: `https://roomsnearme.in/blogs/${slug}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt || '',
      images: [imgUrl],
    },
  }
}

interface Args {
  params: Promise<{
    slug: string
  }>
}

export default async function Page({ params }: Args) {
  const { slug } = await params
  const post: Post | null = await queryPostBySlug({ slug })

  if (!post) return notFound()

  const featuredImgUrl =
    typeof post.featuredImage === 'object' && post.featuredImage?.url
      ? post.featuredImage.url
      : null

  return (
    <div className="mt-16 min-h-screen max-w-7xl mx-auto pt-4 md:pt-4 p-4">
      <h1 className="text-3xl font-bold mb-4">{post.title}</h1>

      {featuredImgUrl && (
        <section>
          <Image
            src={featuredImgUrl}
            width={1000}
            height={600}
            alt={post.title}
            className="w-full max-h-[400px] object-cover object-center rounded-xl mb-6 shadow-md"
            priority
          />
        </section>
      )}

      <div className="prose prose-lg max-w-none text-gray-800">
        {typeof post.content === 'string' ? (
          <div dangerouslySetInnerHTML={{ __html: post.content }} />
        ) : null}
      </div>

      <div className="mt-8 text-sm text-gray-500">
        Published: {post.createdAt && new Date(post.createdAt).toLocaleDateString()}
      </div>

      <div className='my-6'>
        <Content {...post} />
      </div>
    </div>
  )
}
