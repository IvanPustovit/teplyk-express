'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import styles from './track.module.css'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'
import { tDeliveryType, tOrderStatus } from '@/lib/labels'

interface TrackResponse {
  order?: any
  history?: Array<{ id?: string; status: string; timestamp?: string | Date; note?: string }>
  message?: string
}

export default function TrackPage() {
  const [orderNumber, setOrderNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const { data, isFetching, refetch, error } = useQuery<TrackResponse>({
    queryKey: ['/api/orders/track', orderNumber, phone],
    enabled: false,
    queryFn: async () => {
      const params = new URLSearchParams()
      if (orderNumber) params.set('orderNumber', orderNumber)
      if (phone) params.set('phone', phone)
      const controller = new AbortController()
      const t = setTimeout(() => controller.abort(), 7000)
      const res = await fetch(`/api/orders/track?${params.toString()}` , { signal: controller.signal, cache: 'no-store' })
      clearTimeout(t)
      if (!res.ok) {
        // Allow 404 to surface as a friendly message
        const payload = await res.json().catch(() => ({}))
        throw new Error(payload?.message || 'Помилка запиту')
      }
      return res.json()
    }
  })

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    await refetch()
  }

  const order = data?.order
  const history = (data?.history || []).map(h => ({
    ...h,
    timestamp: h.timestamp ? new Date(h.timestamp) : undefined,
  }))

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <PageOverlay visible={isFetching} label="Пошук замовлення..." />
        <header className={styles.header}>
          <h1 className={styles.title}>Статус замовлення</h1>
          <p className={styles.subtitle}>Введіть номер замовлення та, за потреби, номер телефону для перевірки статусу.</p>
        </header>

        <form onSubmit={onSubmit} className={styles.form}>
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>Номер замовлення</label>
              <Input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="ТД-0001" required />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Телефон (необов'язково)</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+380 ХХ ХХХ ХХ ХХ" />
            </div>
            <div className={styles.actions}>
              <Button type="submit" disabled={!orderNumber || isFetching}>Перевірити</Button>
            </div>
          </div>
        </form>

        <div className={styles.result}>
          {isFetching && (
            <div className={styles.grid}>
              <section className={styles.card}>
                <Skeleton style={{ height: 20, width: 160, marginBottom: 12 }} />
                <div className={styles.orderInfo}>
                  <Skeleton style={{ height: 14, width: '40%', marginBottom: 8 }} />
                  <Skeleton style={{ height: 14, width: '30%', marginBottom: 8 }} />
                  <Skeleton style={{ height: 14, width: '50%' }} />
                </div>
              </section>
              <section className={styles.card}>
                <Skeleton style={{ height: 20, width: 180, marginBottom: 12 }} />
                <div>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                      <Skeleton style={{ height: 10, width: 10, borderRadius: 999 }} />
                      <div style={{ display: 'grid', gap: 6, width: '100%' }}>
                        <Skeleton style={{ height: 14, width: '40%' }} />
                        <Skeleton style={{ height: 12, width: '30%' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
          {!isFetching && submitted && error && (
            <div className={styles.error}>{(error as Error).message}</div>
          )}

          {!isFetching && submitted && !error && order && (
            <div className={styles.grid}>
              <section className={styles.card}>
                <h2 className={styles.h2}>Замовлення</h2>
                <div className={styles.orderInfo}>
                  <div>
                    <span className={styles.kv}>Номер:</span> <span>{order.orderNumber}</span>
                  </div>
                  <div>
                    <span className={styles.kv}>Статус:</span> <span className={styles.badge}>{tOrderStatus(order.status)}</span>
                  </div>
                  <div>
                    <span className={styles.kv}>Сума:</span> <span>{order.totalAmount} ₴</span>
                  </div>
                  {order.deliveryType && (
                    <div>
                      <span className={styles.kv}>Доставка:</span> <span>{tDeliveryType(order.deliveryType)}</span>
                    </div>
                  )}
                </div>
              </section>

              <section className={styles.card}>
                <h2 className={styles.h2}>Історія статусів</h2>
                {history.length === 0 ? (
                  <div className={styles.note}>Історія відсутня</div>
                ) : (
                  <ul className={styles.timeline}>
                    {history.map((h, idx) => (
                      <li key={idx} className={styles.timelineItem}>
                        <div className={styles.timelineDot} />
                        <div className={styles.timelineBody}>
                          <div className={styles.timelineTop}>
                            <span className={styles.status}>{tOrderStatus(h.status)}</span>
                            {h.timestamp && (
                              <span className={styles.time}>
                                {h.timestamp.toLocaleString('uk-UA')}
                              </span>
                            )}
                          </div>
                          {h.note && <div className={styles.noteSmall}>{h.note}</div>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
