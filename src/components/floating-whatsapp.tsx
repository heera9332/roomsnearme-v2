import Image from 'next/image'
import Link from 'next/link'

const WHATSAPP_URL = `https://wa.me/918085589371?text=${encodeURIComponent(
  'Hi, I need support with Rooms Near Me.',
)}`

/**
 * Floating bottom-left WhatsApp support trigger.
 */
export function FloatingWhatsApp() {
  return (
    <div className="fixed bottom-5 left-5 z-40 flex items-center">
      <Link
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with WhatsApp Support"
        title="WhatsApp Support"
        className="group flex items-center gap-2.5 focus-visible:outline-none"
      >
        <span className="relative flex size-13 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/10 transition-transform duration-200 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-emerald-500">
          <Image
            src="/icons/whatsapp.svg"
            alt="WhatsApp Support"
            width={40}
            height={40}
            className="size-10 object-contain"
          />
        </span>
        <span className="hidden sm:inline-flex items-center rounded-full bg-slate-900/95 text-white text-xs font-medium px-3 py-1.5 shadow-md opacity-0 -translate-x-1 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
          WhatsApp Support
        </span>
      </Link>
    </div>
  )
}
