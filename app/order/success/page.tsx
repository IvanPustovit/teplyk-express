"use client"

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import styles from './success.module.css'
import { tDeliveryType, tOrderStatus, tPaymentMethod } from '@/lib/labels'
import { Button } from '@/components/ui/button'
import PageOverlay from '@/components/ui/page-overlay'

export default function OrderSuccessPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderNumber = searchParams.get('orderNumber') || ''
  const phone = searchParams.get('phone') || ''

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    let ignore = false
    async function load() {
      if (!orderNumber) {
        setError('Номер замовлення не вказано')
        setLoading(false)
        return
      }
      try {
        const qs = new URLSearchParams({ orderNumber, ...(phone ? { phone } : {}) })
        const res = await fetch(`/api/orders/track?${qs.toString()}`, { cache: 'no-store' })
        const json = await res.json()
        if (!ignore) {
          if (!res.ok) {
            setError(json?.message || 'Не вдалося отримати дані замовлення')
          } else {
            setData(json)
          }
          setLoading(false)
        }
      } catch (e) {
        if (!ignore) {
          setError('Помилка мережі. Спробуйте пізніше.')
          setLoading(false)
        }
      }
    }
    load()
    return () => { ignore = true }
  }, [orderNumber, phone])

  const order = data?.order
  const history = data?.history || []

  return (
    <div className={styles.page}>
      <PageOverlay visible={loading} label="Завантаження..." />
      <div className={styles.container}>
        <h1 className={styles.title}>Замовлення оформлено!</h1>
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          order && (
            <div className={styles.card}>
              <div className={styles.rowBetween}>
                <div>
                  <div className={styles.label}>Номер замовлення</div>
                  <div className={styles.value}>{order.orderNumber}</div>
                </div>
                <Button onClick={() => router.push(`/track?orderNumber=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(order.phone || '')}`)}>Відстежити</Button>
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Клієнт</div>
                <div className={styles.grid2}>
                  <div><span className={styles.muted}>Імʼя</span><br />{order.firstName} {order.lastName}</div>
                  <div><span className={styles.muted}>Телефон</span><br />{order.phone}</div>
                </div>
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Адреса</div>
                <div className={styles.grid2}>
                  <div><span className={styles.muted}>Населений пункт</span><br />{order.city}</div>
                  <div><span className={styles.muted}>Вулиця, будинок</span><br />{order.street}, {order.building}</div>
                </div>
                {(order.apartment || order.entrance || order.floor) && (
                  <div className={styles.grid3}>
                    {order.apartment && <div><span className={styles.muted}>Квартира</span><br />{order.apartment}</div>}
                    {order.entrance && <div><span className={styles.muted}>Підʼїзд</span><br />{order.entrance}</div>}
                    {order.floor && <div><span className={styles.muted}>Поверх</span><br />{order.floor}</div>}
                  </div>
                )}
                {order.addressComment && <div className={styles.mutedBox}>{order.addressComment}</div>}
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Оплата та доставка</div>
                <div className={styles.grid3}>
                  <div><span className={styles.muted}>Спосіб оплати</span><br />{tPaymentMethod(order.paymentMethod)}</div>
                  <div><span className={styles.muted}>Тип доставки</span><br />{tDeliveryType(order.deliveryType)}</div>
                  <div><span className={styles.muted}>Статус</span><br />{tOrderStatus(order.status)}</div>
                </div>
                {order.deliveryType === 'scheduled' && (
                  <div className={styles.grid2}>
                    <div><span className={styles.muted}>Дата</span><br />{order.scheduledDate ? new Date(order.scheduledDate).toLocaleDateString() : '—'}</div>
                    <div><span className={styles.muted}>Час</span><br />{order.scheduledTime || '—'}</div>
                  </div>
                )}
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Сума</div>
                <div className={styles.grid2}>
                  <div><span className={styles.muted}>Доставка</span><br />{order.deliveryFee} ₴</div>
                  <div><span className={styles.muted}>Разом</span><br /><b>{order.totalAmount} ₴</b></div>
                </div>
              </div>

              {Array.isArray(history) && history.length > 0 && (
                <div className={styles.section}>
                  <div className={styles.sectionTitle}>Історія статусів</div>
                  <ul className={styles.history}>
                    {history.map((h: any, idx: number) => (
                      <li key={idx}>
                        <div className={styles.historyRow}>
                          <span className={styles.badge}>{tOrderStatus(h.status)}</span>
                          <span className={styles.timestamp}>{h.timestamp ? new Date(h.timestamp).toLocaleString() : ''}</span>
                        </div>
                        {h.note && <div className={styles.muted}>{h.note}</div>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className={styles.actions}>
                <Button variant="outline" onClick={() => router.push('/')}>На головну</Button>
                <Button onClick={() => router.push('/catalog')}>Повернутись до каталогу</Button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  )
}
