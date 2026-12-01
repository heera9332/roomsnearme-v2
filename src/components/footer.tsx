import Image from 'next/image'
import Link from 'next/link'
import Script from 'next/script'
import { MapPin, Phone, ArrowUpRight, MessageCircle } from 'lucide-react'

const EXPLORE_LINKS = [
  { href: '/rooms', label: 'Browse Rooms' },
  { href: '/blogs', label: 'Blogs & Guides' },
  { href: '/about', label: 'About Us' },
  { href: '/auth?action=register', label: 'List Your Property' },
] as const

const ACCOUNT_LINKS = [
  { href: '/my-account', label: 'My Account' },
  { href: '/dashboard', label: 'Vendor Dashboard' },
  { href: '/cart', label: 'Saved Cart' },
  { href: '/checkout', label: 'Checkout' },
] as const

const SUPPORT_LINKS = [
  { href: '/help', label: 'Help Center' },
  { href: '/contact', label: 'Contact Us' },
  { href: '/faq', label: 'FAQ' },
  { href: '/terms', label: 'Terms of Service' },
  { href: '/privacy-and-policy', label: 'Privacy Policy' },
  { href: '/cancellation', label: 'Cancellation Policy' },
] as const

const SOCIAL_LINKS = [
  {
    href: 'https://www.facebook.com/profile.php?id=61554823514977',
    icon: '/icons/facebook.svg',
    label: 'Facebook',
  },
  {
    href: 'https://twitter.com',
    icon: '/icons/twitter.svg',
    label: 'Twitter',
  },
  {
    href: 'https://instagram.com/heera9332',
    icon: '/icons/instagram.svg',
    label: 'Instagram',
  },
  {
    href: 'https://linkedin.com/in/heera9331/',
    icon: '/icons/linkedin.svg',
    label: 'LinkedIn',
  },
  {
    href: 'https://wa.me/+918085589371',
    icon: '/icons/whatsapp.svg',
    label: 'WhatsApp',
  },
] as const

function FooterLinkGroup({
  title,
  links,
}: {
  title: string
  links: readonly { href: string; label: string }[]
}) {
  return (
    <div>
      <h3 className="!text-white text-xs font-semibold uppercase tracking-wider mb-4">
        {title}
      </h3>
      <ul className="space-y-2.5 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-slate-400 hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <span>{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-10">
        {/* Top Banner */}
        <div className="mb-12 rounded-2xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-1">
              Find Your Next Stay
            </p>
            <h2 className="!text-white text-xl sm:text-2xl font-bold mb-1">
              Looking for an affordable room or have one to list?
            </h2>
            <p className="text-sm text-slate-300">
              Explore verified rooms, PGs, and hostels across cities or connect with renters directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/rooms"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
            >
              <span>Explore Rooms</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition"
            >
              <span>Talk to Us</span>
            </Link>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-5">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="bg-white rounded-xl p-1.5 shadow-sm">
                <Image
                  src="/images/logo.png"
                  alt="Rooms Near Me"
                  width={36}
                  height={36}
                  className="w-9 h-9 object-contain"
                />
              </div>
              <div>
                <span className="text-white font-bold text-lg tracking-tight block leading-tight">
                  Rooms Near Me
                </span>
                <span className="text-xs text-slate-400">Affordable Stays &amp; Rentals</span>
              </div>
            </Link>

            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Discover and book verified rooms, PGs, and shared accommodations easily. Compare
              monthly rent, inspect amenities, and reserve your stay with confidence.
            </p>

            {/* Quick Contact Details */}
            <div className="flex flex-col gap-2 text-sm text-slate-400">
              <div className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Sagar, Bhopal, Indore &amp; Bundelkhand, MP</span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="tel:+918085589371"
                  className="inline-flex items-center gap-2 hover:text-white transition-colors"
                >
                  <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>+91 80855 89371</span>
                </Link>
                <Link
                  href="https://wa.me/+918085589371"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-white transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>WhatsApp Support</span>
                </Link>
              </div>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5 pt-1">
              {SOCIAL_LINKS.map((social) => (
                <Link
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  title={social.label}
                  className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-600 hover:bg-slate-800 flex items-center justify-center transition"
                >
                  <Image
                    width={18}
                    height={18}
                    src={social.icon}
                    alt={social.label}
                    className="w-4 h-4 object-contain"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* Link Columns */}
          <div className="lg:col-span-2">
            <FooterLinkGroup title="Explore" links={EXPLORE_LINKS} />
          </div>

          <div className="lg:col-span-2">
            <FooterLinkGroup title="Account" links={ACCOUNT_LINKS} />
          </div>

          <div className="lg:col-span-3">
            <FooterLinkGroup title="Support & Legal" links={SUPPORT_LINKS} />
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800/80 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Rooms Near Me. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy-and-policy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/cancellation" className="hover:text-white transition-colors">
              Cancellation
            </Link>
            <Link href="/help" className="hover:text-white transition-colors">
              Help
            </Link>
          </div>
        </div>
      </div>

      <Script id="tawk-to" strategy="afterInteractive">
        {`
          var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();
          (function(){
          var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
          s1.async=true;
          s1.src='https://embed.tawk.to/68fd8c228f570d1956b50cd8/1j8f6mq2o';
          s1.charset='UTF-8';
          s1.setAttribute('crossorigin','*');
          s0.parentNode.insertBefore(s1,s0);
          })();
        `}
      </Script>
    </footer>
  )
}
