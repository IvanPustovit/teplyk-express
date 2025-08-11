"use client"

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import styles from '../../section.module.css'
import { Button } from '@/components/ui/button'
import { tOrderStatus } from '@/lib/labels'
import PageOverlay from '@/components/ui/page-overlay'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowLeft, ExternalLink } from 'lucide-react'

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = params?.id as string

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<{ customer: any; orders: any[]; activity: any[] } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // quick edit state
  const [loyaltyLevel, setLoyaltyLevel] = useState<string>('')
  const [discountPercent, setDiscountPercent] = useState<string>('')
  const [notes, setNotes] = useState<string>('')

  useEffect(() => {
    let ignore = false
    async function load() {
      if (!id) return
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`/api/admin/customers?id=${id}`, { cache: 'no-store' })
        const json = await res.json()
        if (!ignore) {
          if (!res.ok) {
            setError(json?.error || 'Сервіс клієнтів недоступний. Перевірте підключення до БД.')
            setData({ customer: {}, orders: [], activity: [] } as any)
          } else {
            setData(json)
            const c = json?.customer || {}
            setLoyaltyLevel(c.loyaltyLevel || '')
            setDiscountPercent(typeof c.discountPercent === 'number' ? String(c.discountPercent) : (c.discountPercent || ''))
            setNotes(c.notes || '')
          }
          setLoading(false)
        }
      } catch {
        if (!ignore) {
          setError('Немає звʼязку з сервером або БД. Спробуйте пізніше.')
          setData({ customer: {}, orders: [], activity: [] } as any)
          setLoading(false)
        }
      }
    }
    load()
    return () => { ignore = true }
  }, [id])

  const c = data?.customer

  function formatDate(dt?: string | Date | null) {
    if (!dt) return '—'
    const d = new Date(dt)
    if (isNaN(d.getTime())) return '—'
    return d.toLocaleString()
  }

  return (
    <div className={styles.section}>
      <PageOverlay visible={loading || saving} label={loading ? 'Завантаження клієнта...' : 'Збереження...'} />
      <div className={styles.headerRow}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Button size="sm" variant="outline" onClick={() => router.back()}>
            <ArrowLeft style={{ marginRight: 6 }} width={16} height={16} /> Назад
          </Button>
          <h1 style={{ margin: 0 }}>Картка клієнта</h1>
        </div>

      {error && (
        <div style={{
          margin: '10px 0', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8,
          background: 'var(--muted)', color: 'var(--foreground)'
        }}>
          {error}
        </div>
      )}
      </div>

      {!data ? (
        <div className={styles.list}>
          <Skeleton style={{ height: 22, width: '40%' }} />
          <Skeleton style={{ height: 14, width: '60%' }} />
          <Skeleton style={{ height: 14, width: '50%' }} />
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 20 }}>
          <section className={styles.card}>
            <div className={styles.title}>
              {c.firstName} {c.lastName}
            </div>
            <div className={styles.meta}>Телефон: {c.phone || '—'} • Email: {c.email || '—'}</div>
            <div className={styles.meta}>Адреса: {c.city || '—'}, {c.street || '—'} {c.building || ''}</div>
            <div className={styles.meta}>Кв.: {c.apartment || '—'} • Підʼїзд: {c.entrance || '—'} • Поверх: {c.floor || '—'}</div>
            <div className={styles.meta}>Коментар: {c.addressComment || '—'}</div>
            <div className={styles.meta}>
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ fontWeight: 600 }}>Швидке редагування</div>
                <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr', alignItems: 'end' }}>
                  <div style={{ display: 'grid', gap: 6 }}>
                    <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Рівень лояльності</label>
                    <input value={loyaltyLevel} onChange={e => setLoyaltyLevel(e.target.value)} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                  </div>
                  <div style={{ display: 'grid', gap: 6 }}>
                    <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Знижка, %</label>
                    <input type="number" value={discountPercent} onChange={e => setDiscountPercent(e.target.value)} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gap: 6 }}>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Нотатки</label>
                  <textarea value={notes} onChange={e => setNotes(e.target.value)} className="input" rows={3} style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
                <div>
                  <Button size="sm" onClick={async () => {
                    setSaving(true)
                    try {
                      const payload: any = {
                        loyaltyLevel: loyaltyLevel || null,
                        discountPercent: discountPercent === '' ? null : Number(discountPercent),
                        notes: notes || null,
                      }
                      const res = await fetch(`/api/admin/customers?id=${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
                      if (!res.ok) throw new Error('Не вдалося зберегти зміни')
                      // reload data
                      const r2 = await fetch(`/api/admin/customers?id=${id}`, { cache: 'no-store' })
                      const j2 = await r2.json()
                      setData(j2)
                    } catch (e: any) {
                      alert(e?.message || 'Помилка збереження')
                    } finally {
                      setSaving(false)
                    }
                  }}>
                    Зберегти
                  </Button>
                </div>
              </div>
            </div>
            <div className={styles.meta}>Замовлень: {c.totalOrders ?? 0} • Останнє: {formatDate(c.lastOrderAt)}</div>
          </section>

          <section>
            <h2 style={{ margin: '10px 0' }}>Останні замовлення</h2>
            <div className={styles.list}>
              {data.orders.length === 0 && (
                <div className={styles.meta}>Немає замовлень</div>
              )}
              {data.orders.map((o, i) => (
                <div key={String(o._id || i)} className={styles.item}>
                  <div>
                    <div className={styles.title}>#{o.orderNumber} • {o.totalAmount}₴</div>
                    <div className={styles.meta}>Статус: {tOrderStatus(o.status)} • Дата: {formatDate(o.createdAt)}</div>
                  </div>
                  <div className={styles.actions}>
                    <a href={`/admin/orders?orderId=${o._id}`}>
                      <Button size="sm">
                        <ExternalLink style={{ marginRight: 6 }} width={14} height={14} /> Відкрити
                      </Button>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 style={{ margin: '10px 0' }}>Активності</h2>
            <div className={styles.list}>
              {data.activity.length === 0 && (
                <div className={styles.meta}>Активностей поки немає</div>
              )}
              {data.activity.map((a, i) => (
                <div key={String(a._id || i)} className={styles.item}>
                  <div>
                    <div className={styles.title}>{a.type}</div>
                    <div className={styles.meta}>Час: {formatDate(a.timestamp)} {a.orderId ? `• Замовлення: ${a.orderId}` : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
