'use client'

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Button } from "../ui/button"
import { Badge } from "../ui/badge"
import { OrderModal } from "../order-modal"
import { ShoppingCart, Clock, MapPin, Store, Star, Utensils, ShoppingBasket, Pill, Wrench } from "lucide-react"
import type { Category, Partner } from "../../lib/types"
import styles from "./home.module.css"

export function Home() {
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    queryFn: async () => {
      const controller = new AbortController()
      const t = setTimeout(() => controller.abort(), 7000)
      const res = await fetch('/api/categories', { signal: controller.signal, cache: 'no-store' })
      clearTimeout(t)
      if (!res.ok) throw new Error('Не вдалося завантажити категорії')
      return res.json()
    }
  })

  const { data: partners = [] } = useQuery<Partner[]>({
    queryKey: ["/api/partners"],
    queryFn: async () => {
      const controller = new AbortController()
      const t = setTimeout(() => controller.abort(), 7000)
      const res = await fetch('/api/partners', { signal: controller.signal, cache: 'no-store' })
      clearTimeout(t)
      if (!res.ok) throw new Error('Не вдалося завантажити партнерів')
      return res.json()
    }
  })

  const categoryIcons = {
    "fas fa-utensils": Utensils,
    "fas fa-shopping-basket": ShoppingBasket,
    "fas fa-pills": Pill,
    "fas fa-tools": Wrench,
  }

  const categoryColorKey: Record<string, keyof typeof colorClasses> = {
    orange: "iconWrapOrange",
    green: "iconWrapGreen",
    red: "iconWrapRed",
    blue: "iconWrapBlue",
  }
  const colorClasses = {
    iconWrapOrange: styles.iconWrapOrange,
    iconWrapGreen: styles.iconWrapGreen,
    iconWrapRed: styles.iconWrapRed,
    iconWrapBlue: styles.iconWrapBlue,
  }

  return (
    <div>
      {/* Hero Section */}
      <section className={`gradient-hero ${styles.heroSection}`}>
        <div className={styles.container}>
          <div className={styles.gridTwoCols}>
            <div>
              <h1 className={styles.heroTitle}>
                Швидка доставка по{" "}
                <span className={styles.titleAccent}>Теплицькій ОТГ</span>
              </h1>
              <p className={styles.heroText}>
                Замовляйте товари та послуги від місцевих партнерів. Доставимо за 30-60 хвилин!
              </p>
              <div className={styles.flexButtons}>
                <Button
                  onClick={() => setIsOrderModalOpen(true)}
                  className={`btn-secondary ${styles.primaryBtn}`}
                  size="lg"
                >
                  <ShoppingCart className={`${styles.iconSmall} ${styles.iconMr3}`} />
                  Зробити замовлення
                </Button>
                <Link href="/catalog">
                  <Button
                    variant="outline"
                    className={styles.outlineButton}
                    size="lg"
                  >
                    Переглянути каталог
                  </Button>
                </Link>
              </div>
            </div>

            <div className={styles.relativeWrap}>
              <div className={styles.promoPanel}>
                <div className={styles.featureGrid}>
                  <div className={styles.featureCard}>
                    <Clock className={styles.featureIcon} />
                    <div className={styles.featureTitle}>30-60 хв</div>
                    <div className={styles.featureSub}>Час доставки</div>
                  </div>
                  <div className={styles.featureCard}>
                    <MapPin className={styles.featureIcon} />
                    <div className={styles.featureTitle}>Вся ОТГ</div>
                    <div className={styles.featureSub}>Зона покриття</div>
                  </div>
                  <div className={styles.featureCard}>
                    <Store className={styles.featureIcon} />
                    <div className={styles.featureTitle}>50+</div>
                    <div className={styles.featureSub}>Партнерів</div>
                  </div>
                  <div className={styles.featureCard}>
                    <Star className={styles.featureIcon} />
                    <div className={styles.featureTitle}>4.8</div>
                    <div className={styles.featureSub}>Рейтинг</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partners Section */}
      <section className={styles.partnersSection}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Наші партнери</h2>
            <p className={styles.sectionSubtitle}>Локальні бізнеси, що вже з нами</p>
          </div>

          <div className={styles.partnersGrid}>
            {partners.map((p) => (
              <div key={(p as any)._id || p.id} className={styles.partnerCard}>
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt={p.nameUk || p.name} className={styles.partnerImage} />
                ) : (
                  <div className={styles.partnerImageFallback}> {p.nameUk?.[0] || p.name?.[0] || 'P'} </div>
                )}
                <div className={styles.partnerBody}>
                  <h3 className={styles.partnerName}>{p.nameUk || p.name}</h3>
                  <div className={styles.partnerMeta}>
                    {p.rating && <span>⭐ {p.rating}</span>}
                    {typeof p.deliveryTime === 'number' && <span>• ⏱ {p.deliveryTime} хв</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Categories */}
      <section className={styles.serviceSection}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Наші послуги</h2>
            <p className={styles.sectionSubtitle}>Все необхідне для комфортного життя в Теплицькій ОТГ</p>
          </div>

          <div className={styles.categoriesGrid}>
            {categories.map((category) => {
              const IconComponent = category.icon ? categoryIcons[category.icon as keyof typeof categoryIcons] : Store
              const colorKey = categoryColorKey[category.color as keyof typeof categoryColorKey] || "iconWrapBlue"
              const colorClass = colorClasses[colorKey]

              return (
                <Link key={category.id} href={`/catalog?category=${category.id}`}>
                  <div className={styles.categoryCard}>
                    <div className={`${styles.categoryIconWrap} ${colorClass}`}>
                      <IconComponent className={styles.categoryIcon} />
                    </div>
                    <h3 className={styles.categoryName}>{category.nameUk}</h3>
                    <p className={styles.categoryDesc}>{category.description}</p>
                    <div className={styles.categoryLink}>Переглянути товари</div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Quick Order Button */}
      <Button
        onClick={() => setIsOrderModalOpen(true)}
        className={`btn-secondary ${styles.floatingQuickBtn}`}
      >
        <ShoppingCart className={styles.iconMedium} />
      </Button>

      <OrderModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
      />
    </div>
  )
}