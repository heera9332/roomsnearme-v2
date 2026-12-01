import Link from 'next/link'

const CTA = () => {
  return (
    <section className="bg-primary text-primary-foreground py-12 text-center flex flex-col gap-2 px-4">
      <div className="cta-content">
        <h2 className="text-2xl !text-primary-foreground font-semibold mb-2">Ready to Book Your Stay?</h2>
        <p className="mb-2 text-primary-foreground">
          Get the best deals on nearby stays – book instantly and stress-free.
        </p>
      </div>
      <div className="text-center">
        <Link
          href={'/rooms'}
          className="inline-block bg-background text-primary mt-4 px-6 py-3 rounded-md font-semibold hover:bg-secondary transition"
        >
          Get Started
        </Link>
      </div>
    </section>
  )
}

export default CTA
