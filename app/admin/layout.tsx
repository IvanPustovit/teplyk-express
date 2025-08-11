"use client"

import Link from 'next/link'
import { ReactNode, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Users, Store, Package, ShoppingCart, Settings, TrendingUp, LayoutGrid, Menu, Layers, MapPin } from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import styles from './admin-layout.module.css'

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const nav = [
    { href: '/admin', label: 'Дашборд', icon: LayoutGrid },
    { href: '/admin/users', label: 'Користувачі', icon: Users },
    { href: '/admin/customers', label: 'Клієнти', icon: Users },
    { href: '/admin/partners', label: 'Партнери', icon: Store },
    { href: '/admin/products', label: 'Товари', icon: Package },
    { href: '/admin/categories', label: 'Категорії', icon: Layers },
    { href: '/admin/settlements', label: 'Населені пункти', icon: MapPin },
    { href: '/admin/orders', label: 'Замовлення', icon: ShoppingCart },
    { href: '/admin/analytics', label: 'Аналітика', icon: TrendingUp },
    { href: '/admin/settings', label: 'Налаштування', icon: Settings },
  ]

  return (
    <div className={styles.wrap}>
      {/* Top bar for mobile */}
      <div className={styles.topbar}>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="sm" className={styles.mobileMenuBtn}>
              <Menu className={styles.menuIcon} />
              Меню
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className={styles.mobileSheet}>
            <div className={styles.asideHeader}>Адмін-панель</div>
            <nav className={styles.nav}>
              {nav.map((item) => {
                const Icon = item.icon
                const active = pathname?.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <Icon className={styles.icon} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </SheetContent>
        </Sheet>
        <div className={styles.topbarTitle}>Адмін-панель</div>
      </div>

      <aside className={styles.aside}>
        <div className={styles.asideHeader}>Адмін-панель</div>
        <nav className={styles.nav}>
          {nav.map((item) => {
            const Icon = item.icon
            const active = pathname?.startsWith(item.href)
            return (
              <Link key={item.href} href={item.href} className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}>
                <Icon className={styles.icon} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </aside>
      <main className={styles.main}>
        {children}
      </main>
    </div>
  )
}
