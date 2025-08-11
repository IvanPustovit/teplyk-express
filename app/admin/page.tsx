'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  Store, 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  Settings,
  Plus,
  Eye
} from 'lucide-react'
import styles from './admin.module.css'

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loadingStats, setLoadingStats] = useState(true)
  const [statsData, setStatsData] = useState<{
    usersCount: number
    partnersCount: number
    productsCount: number
    ordersToday: number
    recentOrders: { orderNumber: string; totalAmount?: string; firstName?: string; lastName?: string }[]
    pendingPartners: { nameUk?: string; name?: string; categoryId?: string }[]
  } | null>(null)

  useEffect(() => {
    if (status === 'loading') return // Still loading

    if (!session) {
      router.push('/auth/login')
      return
    }

    if (session.user?.role !== 'admin') {
      router.push('/')
      return
    }
  }, [session, status, router])

  useEffect(() => {
    let ignore = false
    async function load() {
      try {
        setLoadingStats(true)
        const res = await fetch('/api/admin/stats', { cache: 'no-store' })
        if (!res.ok) throw new Error('Failed to load stats')
        const data = await res.json()
        if (!ignore) setStatsData(data)
      } catch (e) {
        console.error(e)
        if (!ignore) setStatsData(null)
      } finally {
        if (!ignore) setLoadingStats(false)
      }
    }
    if (session?.user?.role === 'admin') load()
    return () => { ignore = true }
  }, [session])

  const stats = useMemo(() => ([
    {
      title: 'Загальна кількість користувачів',
      value: statsData?.usersCount?.toLocaleString?.() ?? '—',
      change: '',
      icon: Users,
      colorKey: 'Blue'
    },
    {
      title: 'Активні партнери',
      value: statsData?.partnersCount?.toString?.() ?? '—',
      change: '',
      icon: Store,
      colorKey: 'Green'
    },
    {
      title: 'Товари в каталозі',
      value: statsData?.productsCount?.toString?.() ?? '—',
      change: '',
      icon: Package,
      colorKey: 'Purple'
    },
    {
      title: 'Замовлення сьогодні',
      value: statsData?.ordersToday?.toString?.() ?? '—',
      change: '',
      icon: ShoppingCart,
      colorKey: 'Orange'
    }
  ]), [statsData])

  if (status === 'loading') {
    return (
      <div className={styles.centeredPage}>
        <div>Завантаження...</div>
      </div>
    )
  }

  if (!session || session.user?.role !== 'admin') {
    return null
  }

  const quickActions = [
    { title: 'Управління користувачами', href: '/admin/users', icon: Users },
    { title: 'Управління партнерами', href: '/admin/partners', icon: Store },
    { title: 'Управління товарами', href: '/admin/products', icon: Package },
    { title: 'Управління замовленнями', href: '/admin/orders', icon: ShoppingCart },
    { title: 'Налаштування системи', href: '/admin/settings', icon: Settings },
    { title: 'Статистика та звіти', href: '/admin/analytics', icon: TrendingUp }
  ]

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <h1 className={styles.title}>Адмін-панель</h1>
          <p className={styles.subtitle}>
            Ласкаво просимо, {session.user?.name}! Тут ви можете управляти всіма аспектами платформи доставки.
          </p>
        </div>

        {/* Stats Grid */}
        <div className={styles.statsGrid}>
          {stats.map((stat, index) => {
            const Icon = stat.icon
            const wrapClass =
              stat.colorKey === 'Blue' ? styles.iconWrapBlue :
              stat.colorKey === 'Green' ? styles.iconWrapGreen :
              stat.colorKey === 'Purple' ? styles.iconWrapPurple :
              styles.iconWrapOrange
            const iconColorClass =
              stat.colorKey === 'Blue' ? styles.iconBlue :
              stat.colorKey === 'Green' ? styles.iconGreen :
              stat.colorKey === 'Purple' ? styles.iconPurple :
              styles.iconOrange
            return (
              <Card key={index}>
                <CardContent className={styles.cardPadding}>
                  <div className={styles.statRow}>
                    <div className={`${styles.iconWrap} ${wrapClass}`}>
                      <Icon className={`${styles.icon} ${iconColorClass}`} />
                    </div>
                    <div className={styles.statText}>
                      <p className={styles.statTitle}>{stat.title}</p>
                      <div className={styles.statValueRow}>
                        <p className={styles.statValue}>{stat.value}</p>
                        <Badge variant="secondary" className={styles.badgeMargin}>
                          {stat.change}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Quick Actions */}
        <Card className={styles.header}>
          <CardHeader>
            <CardTitle>Швидкі дії</CardTitle>
            <CardDescription>
              Основні функції управління платформою
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.quickGrid}>
              {quickActions.map((action, index) => {
                const Icon = action.icon
                return (
                  <Button
                    key={index}
                    variant="outline"
                    className={styles.actionBtn}
                    onClick={() => router.push(action.href)}
                  >
                    <Icon className={styles.actionIcon} />
                    <span>{action.title}</span>
                  </Button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <div className={styles.recentGrid}>
          <Card>
            <CardHeader>
              <CardTitle>Останні замовлення</CardTitle>
              <CardDescription>
                Нещодавно створені замовлення
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingStats && <div>Завантаження...</div>}
              {!loadingStats && (
                <div className={styles.stack}>
                  {(statsData?.recentOrders ?? []).map((order, idx) => (
                    <div key={`${order.orderNumber}-${idx}`} className={styles.recentItem}>
                      <div>
                        <p className={styles.recentTitle}>Замовлення #{order.orderNumber}</p>
                        <p className={styles.recentSub}>
                          {(order.firstName ?? '') + ' ' + (order.lastName ?? '')} • {order.totalAmount ?? '—'}
                        </p>
                      </div>
                      <div className={styles.actions}>
                        <Badge>Нове</Badge>
                        <Button size="sm" variant="ghost">
                          <Eye />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Нові партнери</CardTitle>
              <CardDescription>
                Заявки на партнерство що очікують розгляду
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingStats && <div>Завантаження...</div>}
              {!loadingStats && (
                <div className={styles.stack}>
                  {(statsData?.pendingPartners ?? []).map((p, idx) => (
                    <div key={(p.nameUk ?? p.name ?? 'partner') + idx} className={styles.recentItem}>
                      <div>
                        <p className={styles.recentTitle}>{p.nameUk ?? p.name ?? 'Партнер'}</p>
                        <p className={styles.recentSub}>Категорія: {p.categoryId ?? '—'}</p>
                      </div>
                      <div className={styles.actions}>
                        <Badge variant="outline">На розгляді</Badge>
                        <Button size="sm" variant="ghost">
                          <Eye />
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button className={styles.fullWidth} size="sm">
                    <Plus />
                    Переглянути всі заявки
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}