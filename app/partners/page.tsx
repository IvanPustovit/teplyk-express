'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Category, Partner } from '@/lib/types'
import styles from './partners.module.css'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'

export default function PartnersPage() {
  const [categoryId, setCategoryId] = useState('')

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
    queryFn: async () => {
      const controller = new AbortController()
      const t = setTimeout(() => controller.abort(), 7000)
      const res = await fetch('/api/categories', { signal: controller.signal, cache: 'no-store' })
      clearTimeout(t)
      return res.json()
    }
  })

  const { data: partners = [], isLoading } = useQuery<Partner[]>({
    queryKey: ['/api/partners', categoryId],
    queryFn: async () => {
      const qs = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : ''
      const controller = new AbortController()
      const t = setTimeout(() => controller.abort(), 7000)
      const res = await fetch(`/api/partners${qs}`, { signal: controller.signal, cache: 'no-store' })
      clearTimeout(t)
      return res.json()
    }
  })

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <PageOverlay visible={isLoading} label="Завантаження партнерів..." />
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.title}>Партнери</h1>
            <p className={styles.subtitle}>Локальні бізнеси, що співпрацюють з нами</p>
          </div>

          <div className={styles.filters}>
            <label className={styles.label}>Категорія</label>
            <Select value={categoryId} onValueChange={(v) => setCategoryId(v === 'all' ? '' : v)}>
              <SelectTrigger className={styles.select}>
                <SelectValue placeholder="Всі категорії" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Всі категорії</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.nameUk}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className={styles.grid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.card}>
                <Skeleton className={styles.image} />
                <div className={styles.body}>
                  <Skeleton style={{ height: 18, width: '70%', marginBottom: 8 }} />
                  <Skeleton style={{ height: 12, width: '90%', marginBottom: 6 }} />
                  <Skeleton style={{ height: 12, width: '60%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.grid}>
            {partners.map((p) => (
              <div key={(p as any)._id || p.id} className={styles.card}>
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt={p.nameUk || p.name} className={styles.image} />
                ) : (
                  <div className={styles.imageFallback}>{p.nameUk?.[0] || p.name?.[0] || 'P'}</div>
                )}
                <div className={styles.body}>
                  <h3 className={styles.name}>{p.nameUk || p.name}</h3>
                  <p className={styles.desc}>{p.description}</p>
                  <div className={styles.meta}>
                    {p.rating && <span>⭐ {p.rating}</span>}
                    {typeof p.deliveryTime === 'number' && <span>• ⏱ {p.deliveryTime} хв</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
