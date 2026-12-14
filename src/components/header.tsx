'use client'

import { useEffect, useState } from 'react'
import { LogIn, LogOut, User, LayoutDashboard, Shield, ChevronDown } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth-store'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/rooms', label: 'Rooms' },
  { href: '/blogs', label: 'Blogs' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const

function isNavItemActive(pathname: string | null, href: string) {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export default function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const [userDropdown, setUserDropdown] = useState(false)
  const { user, isAuthenticated, fetchMe, logout } = useAuthStore()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  const roles = (user?.roles as string[]) || []
  const isAdmin = roles.includes('admin')
  const isVendor = roles.includes('vendor')

  const handleLogout = async () => {
    await logout()
    setUserDropdown(false)
    setIsOpen(false)
    router.push('/auth?action=login')
  }

  return (
    <header className="bg-white shadow-sm border-b z-50 fixed top-0 left-0 w-full h-[72px]">
      <div className="container mx-auto px-4 py-2 md:py-0 flex justify-between items-center max-w-7xl h-full">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/images/logo.png"
            alt="roomsnearme"
            width={52}
            height={52}
            className="w-[52px] object-contain"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex gap-6 md:items-center">
          {NAV_ITEMS.map((item) => {
            const active = isNavItemActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative py-1 transition',
                  active
                    ? 'text-primary font-semibold after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-primary'
                    : 'text-gray-700 font-medium hover:text-primary',
                )}
              >
                {item.label}
              </Link>
            )
          })}

          {/* User Auth Section */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setUserDropdown(!userDropdown)}
                className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-2 rounded-lg transition text-sm font-medium"
              >
                <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold uppercase">
                  {user.name?.charAt(0) || user.email?.charAt(0) || 'U'}
                </div>
                <span className="max-w-[120px] truncate">{user.name || user.username}</span>
                <ChevronDown size={14} className="text-gray-500" />
              </button>

              {userDropdown && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border py-2 z-50 text-sm animate-in fade-in slide-in-from-top-2"
                  onMouseLeave={() => setUserDropdown(false)}
                >
                  <div className="px-4 py-2 border-b bg-gray-50/50">
                    <p className="font-semibold text-gray-900 truncate">{user.name || 'User'}</p>
                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                    <div className="mt-1.5 flex gap-1 flex-wrap">
                      {roles.map((r) => (
                        <span
                          key={r}
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold uppercase ${
                            r === 'admin'
                              ? 'bg-purple-100 text-purple-700'
                              : r === 'vendor'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      prefetch={false}
                      onClick={() => setUserDropdown(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-purple-700 hover:bg-purple-50 transition font-medium"
                    >
                      <Shield size={16} />
                      Payload Admin
                    </Link>
                  )}

                  {isVendor && (
                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdown(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-blue-700 hover:bg-blue-50 transition font-medium"
                    >
                      <LayoutDashboard size={16} />
                      Vendor Dashboard
                    </Link>
                  )}

                  <Link
                    href="/my-account"
                    onClick={() => setUserDropdown(false)}
                    aria-current={isNavItemActive(pathname, '/my-account') ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2 px-4 py-2.5 transition font-medium',
                      isNavItemActive(pathname, '/my-account')
                        ? 'bg-primary/10 text-primary'
                        : 'text-gray-700 hover:bg-gray-50',
                    )}
                  >
                    <User size={16} />
                    My Account
                  </Link>

                  <div className="border-t my-1" />

                  <button
                    onClick={handleLogout}
                    className="w-full text-left flex items-center gap-2 px-4 py-2.5 text-red-600 hover:bg-red-50 transition font-medium"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/auth?action=login"
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition flex gap-2 items-center text-sm font-medium cursor-pointer shadow-sm"
              >
                <LogIn size={15} />
                Sign In
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile Hamburger Toggle */}
        <div className="md:hidden flex items-center gap-2">
          {isAuthenticated && user && (
            <Link
              href={isAdmin ? '/admin' : isVendor ? '/dashboard' : '/my-account'}
              prefetch={isAdmin ? false : undefined}
              className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold uppercase"
            >
              {user.name?.charAt(0) || user.email?.charAt(0) || 'U'}
            </Link>
          )}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-2xl text-gray-700 hover:text-primary focus:outline-none p-1"
          >
            {isOpen ? '✕' : '☰'}
          </button>
        </div>

        {/* Mobile Dropdown */}
        <div
          className={`fixed top-[72px] left-0 w-full bg-white shadow-lg border-b transition-all duration-300 ease-in-out md:hidden ${
            isOpen ? 'opacity-100 max-h-[85vh] overflow-y-auto py-6' : 'opacity-0 max-h-0 overflow-hidden py-0'
          } z-50`}
        >
          <nav className="flex flex-col items-center gap-3 px-6">
            {NAV_ITEMS.map((item) => {
              const active = isNavItemActive(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'text-base px-4 py-1.5 rounded-full transition',
                    active
                      ? 'text-primary font-semibold bg-primary/10'
                      : 'text-gray-800 font-medium hover:text-primary',
                  )}
                >
                  {item.label}
                </Link>
              )
            })}

            <div className="w-full border-t my-2" />

            {isAuthenticated && user ? (
              <div className="w-full space-y-2">
                <div className="text-center pb-2">
                  <p className="font-semibold text-gray-900">{user.name || user.username}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>

                {isAdmin && (
                  <Link
                    href="/admin"
                    prefetch={false}
                    onClick={() => setIsOpen(false)}
                    className="flex justify-center items-center gap-2 w-full bg-purple-50 text-purple-700 py-2.5 rounded-md font-medium text-sm"
                  >
                    <Shield size={16} />
                    Payload Admin
                  </Link>
                )}

                {isVendor && (
                  <Link
                    href="/dashboard"
                    onClick={() => setIsOpen(false)}
                    className="flex justify-center items-center gap-2 w-full bg-blue-50 text-blue-700 py-2.5 rounded-md font-medium text-sm"
                  >
                    <LayoutDashboard size={16} />
                    Vendor Dashboard
                  </Link>
                )}

                <Link
                  href="/my-account"
                  onClick={() => setIsOpen(false)}
                  className="flex justify-center items-center gap-2 w-full bg-gray-100 text-gray-800 py-2.5 rounded-md font-medium text-sm"
                >
                  <User size={16} />
                  My Account
                </Link>

                <button
                  onClick={handleLogout}
                  className="flex justify-center items-center gap-2 w-full bg-red-50 text-red-600 py-2.5 rounded-md font-medium text-sm"
                >
                  <LogOut size={16} />
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/auth?action=login"
                onClick={() => setIsOpen(false)}
                className="flex justify-center items-center gap-2 w-full bg-primary text-primary-foreground py-3 rounded-md font-medium text-sm shadow-sm hover:bg-primary/90 transition"
              >
                <LogIn size={16} />
                Sign In / Register
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}
