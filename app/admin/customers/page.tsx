"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from '../section.module.css'
import { Button } from '@/components/ui/button'
import PageOverlay from '@/components/ui/page-overlay'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Pencil, Save, X, Search, ExternalLink } from 'lucide-react'

type Customer = {
  _id?: string
  id?: string
  firstName: string
  lastName: string
  phone: string
  email?: string | null
  city?: string
  street?: string
  building?: string
  apartment?: string | null
  entrance?: string | null
  floor?: string | null
  addressComment?: string | null
  totalOrders?: number
  lastOrderAt?: string | Date | null
  loyaltyLevel?: string | null
  discountPercent?: string | number | null
  notes?: string | null
}

export default function AdminCustomersPage() {
  const [items, setItems] = useState<Customer[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState<string>('')

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'create'|'edit'>('create')
  const [current, setCurrent] = useState<Customer | null>(null)
  const [form, setForm] = useState<Omit<Customer, '_id' | 'id' | 'totalOrders' | 'lastOrderAt'>>({
    firstName: '', lastName: '', phone: '', email: '',
    city: '', street: '', building: '', apartment: '', entrance: '', floor: '', addressComment: '',
    loyaltyLevel: '', discountPercent: '', notes: ''
  })

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (debouncedQuery) params.set('q', debouncedQuery)
      try {
        const res = await fetch(`/api/admin/customers?${params.toString()}`, { cache: 'no-store' })
        const data = await res.json()
        if (!ignore) {
          if (!res.ok) {
            setError(data?.error || 'Сервіс недоступний. Перевірте підключення до БД.')
            setItems([]); setTotal(0)
          } else {
            setItems(data.items ?? [])
            setTotal(data.total ?? 0)
          }
          setLoading(false)
        }
      } catch (e) {
        if (!ignore) {
          setError('Немає звʼязку з сервером або БД. Спробуйте пізніше.')
          setItems([]); setTotal(0); setLoading(false)
        }
      }
    }
    load()
    return () => { ignore = true }
  }, [page, limit, refresh, debouncedQuery])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  function openCreate() {
    setMode('create')
    setCurrent(null)
    setForm({ firstName: '', lastName: '', phone: '', email: '', city: '', street: '', building: '', apartment: '', entrance: '', floor: '', addressComment: '', loyaltyLevel: '', discountPercent: '', notes: '' })
    setModalOpen(true)
  }

  function openEdit(c: Customer) {
    setMode('edit')
    setCurrent(c)
    setForm({
      firstName: c.firstName || '', lastName: c.lastName || '', phone: c.phone || '', email: c.email || '',
      city: c.city || '', street: c.street || '', building: c.building || '', apartment: c.apartment || '', entrance: c.entrance || '', floor: c.floor || '', addressComment: c.addressComment || '',
      loyaltyLevel: (c.loyaltyLevel as any) || '', discountPercent: (c.discountPercent as any) || '', notes: c.notes || ''
    })
    setModalOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim() || !form.phone.trim()) {
      alert('Заповніть обовʼязкові поля: Імʼя, Прізвище, Телефон')
      return
    }
    if (mode === 'create') {
      const res = await fetch('/api/admin/customers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form)
      })
      if (!res.ok) { alert('Не вдалося створити клієнта'); return }
      setModalOpen(false)
      setPage(1)
      setRefresh(x => x + 1)
    } else if (mode === 'edit' && current) {
      const id = (current as any)._id || (current as any).id
      const res = await fetch(`/api/admin/customers?id=${id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form)
      })
      if (!res.ok) { alert('Не вдалося оновити клієнта'); return }
      setModalOpen(false)
      setRefresh(x => x + 1)
    }
  }

  function formatDate(dt: string | Date | null | undefined) {
    if (!dt) return '—'
    const d = new Date(dt)
    if (isNaN(d.getTime())) return '—'
    return d.toLocaleString()
  }

  return (
    <div className={styles.section}>
      <PageOverlay visible={loading} label="Завантаження клієнтів..." />
      <div className={styles.headerRow}>
        <h1>Клієнти</h1>
        <div className={styles.pager}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search width={16} height={16} style={{ position: 'absolute', left: 10, color: 'var(--muted-foreground)' }} />
            <input
              value={query}
              onChange={e => { setPage(1); setQuery(e.target.value) }}
              placeholder="Пошук (імʼя/телефон/email)"
              style={{ padding: '8px 28px', border: '1px solid var(--border)', borderRadius: 8, minWidth: 260 }}
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus style={{ marginRight: 6 }} width={16} height={16} /> Додати
          </Button>
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>« Назад</Button>
          <span>{page} / {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Вперед »</Button>
        </div>
      </div>

      {error && (
        <div style={{
          margin: '10px 0', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8,
          background: 'var(--muted)', color: 'var(--foreground)'
        }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className={styles.list}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={styles.item}>
              <div style={{ display: 'grid', gap: '.4rem', width: '60%' }}>
                <Skeleton style={{ height: 16, width: '70%' }} />
                <Skeleton style={{ height: 12, width: '50%' }} />
              </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Рівень лояльності</label>
              <input value={(form as any).loyaltyLevel as any} onChange={e => setForm(f => ({ ...f, loyaltyLevel: e.target.value as any }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Знижка, %</label>
              <input value={(form as any).discountPercent as any} onChange={e => setForm(f => ({ ...f, discountPercent: e.target.value as any }))} className="input" type="number" step="0.1" min="0" max="100" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Нотатки</label>
              <textarea value={(form as any).notes as any} onChange={e => setForm(f => ({ ...f, notes: e.target.value as any }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, minHeight: 80 }} />
            </div>
              <div className={styles.actions}>
                <Skeleton style={{ height: 28, width: 90 }} />
                <Skeleton style={{ height: 28, width: 100 }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.list}>
          {items.map((c, idx) => (
            <div key={(c._id ?? c.id ?? 'customer') + idx} className={styles.item}>
              <div>
                <div className={styles.title}>{c.firstName} {c.lastName}</div>
                <div className={styles.meta}>
                  Телефон: {c.phone || '—'} • Email: {c.email || '—'}
                </div>
                <div className={styles.meta}>
                  Замовлень: {c.totalOrders ?? 0} • Останнє: {formatDate(c.lastOrderAt)}
                </div>
                {(c.loyaltyLevel || c.discountPercent || c.notes) && (
                  <div className={styles.meta}>
                    Рівень: {c.loyaltyLevel || '—'} • Знижка: {c.discountPercent || '—'}% {c.notes ? `• Нотатки: ${c.notes}` : ''}
                  </div>
                )}
              </div>
              <div className={styles.actions}>
                <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
                  <Pencil style={{ marginRight: 6 }} width={14} height={14} /> Редагувати
                </Button>
                <a href={`/admin/customers/${c._id ?? c.id}`}>
                  <Button size="sm" style={{ marginLeft: 8 }}>
                    <ExternalLink style={{ marginRight: 6 }} width={14} height={14} /> Відкрити
                  </Button>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent style={{ maxWidth: 720 }}>
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Створити клієнта' : 'Редагувати клієнта'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitForm} style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Імʼя</label>
              <input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Прізвище</label>
              <input value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Телефон</label>
              <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Email</label>
              <input value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Місто</label>
              <input value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Вулиця</label>
              <input value={form.street || ''} onChange={e => setForm(f => ({ ...f, street: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Будинок</label>
              <input value={form.building || ''} onChange={e => setForm(f => ({ ...f, building: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Квартира</label>
              <input value={form.apartment || ''} onChange={e => setForm(f => ({ ...f, apartment: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Підʼїзд</label>
              <input value={form.entrance || ''} onChange={e => setForm(f => ({ ...f, entrance: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Поверх</label>
              <input value={form.floor || ''} onChange={e => setForm(f => ({ ...f, floor: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Коментар до адреси</label>
              <input value={form.addressComment || ''} onChange={e => setForm(f => ({ ...f, addressComment: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                <X style={{ marginRight: 6 }} width={14} height={14} /> Скасувати
              </Button>
              <Button type="submit">
                <Save style={{ marginRight: 6 }} width={16} height={16} /> Зберегти
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
