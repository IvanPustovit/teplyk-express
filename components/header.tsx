'use client'

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "./ui/button"
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet"
import { Truck, Search, User, Menu } from "lucide-react"
import { useSession, signIn, signOut } from "next-auth/react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu"
import styles from './header.module.css'

export function Header() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [isOpen, setIsOpen] = useState(false)

  const navItems = [
    { href: "/", label: "Головна", id: "home" },
    { href: "/catalog", label: "Каталог", id: "catalog" },
    { href: "/partners", label: "Партнери", id: "partners" },
    { href: "/contacts", label: "Контакти", id: "contacts" },
  ]

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/"
    return pathname?.startsWith(href)
  }

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.inner}>
          <div className={styles.brandRow}>
            <Link href="/" className={styles.brandLink}>
              <h1 className={styles.brandTitle}>
                <Truck className={styles.brandIcon} />
                Теплик Delivery
              </h1>
            </Link>
            <nav className={styles.nav}>
              {navItems.map((item) => (
                <Link key={item.id} href={item.href}>
                  <span
                    className={`${styles.navLink} ${isActive(item.href) ? styles.navLinkActive : ''}`}
                  >
                    {item.label}
                  </span>
                </Link>
              ))}
            </nav>
          </div>

          <div className={styles.actions}>
            <Link href="/track">
              <Button variant="ghost" size="sm" className={styles.trackBtn}>
                <Search className={`${styles.icon4} ${styles.iconMr2}`} />
                <span>Статус замовлення</span>
              </Button>
            </Link>
            
            {session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className={styles.userBtn}>
                    <User className={styles.icon4} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className={styles.dropdownContent} align="end" forceMount>
                  <DropdownMenuLabel className={styles.dropdownLabel}>
                    <div className={styles.userInfo}>
                      <p className={styles.userName}>
                        {session.user?.name || session.user?.email}
                      </p>
                      <p className={styles.userEmail}>
                        {session.user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">Особистий кабінет</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/orders">Мої замовлення</Link>
                  </DropdownMenuItem>
                  {session.user?.role === 'admin' && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin">Адмін-панель</Link>
                    </DropdownMenuItem>
                  )}
                  {session.user?.role === 'partner' && (
                    <DropdownMenuItem asChild>
                      <Link href="/partner">Кабінет партнера</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut()}>
                    Вийти
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button onClick={() => signIn()}>
                <User className={`${styles.icon4} ${styles.iconMr2}`} />
                Увійти
              </Button>
            )}
            
            {/* Mobile menu */}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className={styles.mobileToggle}>
                  <Menu className={styles.icon5} />
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <nav className={styles.mobileNav}>
                  {navItems.map((item) => (
                    <Link key={item.id} href={item.href}>
                      <span
                        className={`${styles.mobileLink} ${isActive(item.href) ? styles.mobileLinkActive : ''}`}
                        onClick={() => setIsOpen(false)}
                      >
                        {item.label}
                      </span>
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}