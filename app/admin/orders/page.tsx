"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from '../section.module.css'
import { Badge } from '@/components/ui/badge'
import { tOrderStatus } from '@/lib/labels'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command'
import { Plus, Pencil, Save, X, ExternalLink } from 'lucide-react'

type Order = {
  orderNumber: string
  totalAmount?: number | string
  status?: string
  firstName?: string
  lastName?: string
  createdAt?: string
  _id?: string
}

export default function AdminOrdersPage() {
  const [items, setItems] = useState<Order[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'create'|'edit'>('create')
  const [currentId, setCurrentId] = useState<string | null>(null)

  // Full order form
  const [form, setForm] = useState({
    status: 'pending' as 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'delivered' | 'cancelled',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    city: '',
    street: '',
    building: '',
    apartment: '',
    entrance: '',
    floor: '',
    addressComment: '',
    deliveryType: 'asap' as 'asap' | 'scheduled',
    scheduledDate: '' as string | '',
    scheduledTime: '' as string | '',
    paymentMethod: 'cash' as 'cash' | 'card' | 'online',
    comment: '',
    deliveryFee: 30 as number,
  })
  type OrderItemRow = { productId: string; quantity: number; productName?: string; price?: number }
  const [orderItems, setOrderItems] = useState<OrderItemRow[]>([])
  const [saving, setSaving] = useState(false)

  // Products for selector (server-side search)
  const [products, setProducts] = useState<Array<{ _id?: string; id?: string; nameUk?: string; name?: string; price?: number }>>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState("")
  const [pickerPage, setPickerPage] = useState(1)
  const [pickerTotal, setPickerTotal] = useState(0)
  const [pickerLoading, setPickerLoading] = useState(false)
  const pageSize = 10
  const pickerTotalPages = Math.max(1, Math.ceil(pickerTotal / pageSize))

  // Debounced server fetch for products when dialog open
  useEffect(() => {
    if (!pickerOpen) return
    const ctrl = new AbortController()
    setPickerLoading(true)
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ page: String(pickerPage), limit: String(pageSize) })
        if (pickerQuery.trim()) params.set('q', pickerQuery.trim())
        const res = await fetch(`/api/admin/products?${params.toString()}`, { cache: 'no-store', signal: ctrl.signal })
        const data = await res.json()
        if (res.ok) {
          setProducts(data.items ?? [])
          setPickerTotal(Number(data.total ?? 0))
        } else {
          setProducts([])
          setPickerTotal(0)
        }
      } catch {
        setProducts([])
        setPickerTotal(0)
      } finally {
        setPickerLoading(false)
      }
    }, 250)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [pickerOpen, pickerQuery, pickerPage])

  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`/api/admin/orders?page=${page}&limit=${limit}`, { cache: 'no-store' })
        const data = await res.json()
        if (!ignore) {
          if (!res.ok) {
            setError(data?.error || 'Сервіс замовлень недоступний. Перевірте підключення до БД.')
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
  }, [page, limit, refresh])

  // Initial prefetch is optional; picker loads on demand from server now

  const totalPages = Math.max(1, Math.ceil(total / limit))

  function openCreate() {
    setMode('create')
    setCurrentId(null)
    setForm({
      status: 'pending', firstName: '', lastName: '', phone: '', email: '', city: '', street: '', building: '', apartment: '', entrance: '', floor: '', addressComment: '',
      deliveryType: 'asap', scheduledDate: '', scheduledTime: '', paymentMethod: 'cash', comment: '', deliveryFee: 30,
    })
    setOrderItems([])
    setModalOpen(true)
  }

  async function openEdit(o: Order & { id?: string; _id?: any }) {
    const id = String((o as any)._id || (o as any).id)
    setMode('edit')
    setCurrentId(id)
    setModalOpen(true)
    // Load full order details
    try {
      const res = await fetch(`/api/admin/orders?id=${id}`, { cache: 'no-store' })
      const data = await res.json()
      if (res.ok) {
        const ord = data.order || {}
        setForm(f => ({
          status: ord.status || 'pending',
          firstName: ord.firstName || '', lastName: ord.lastName || '', phone: ord.phone || '', email: ord.email || '',
          city: ord.city || '', street: ord.street || '', building: ord.building || '', apartment: ord.apartment || '', entrance: ord.entrance || '', floor: ord.floor || '', addressComment: ord.addressComment || '',
          deliveryType: ord.deliveryType || 'asap', scheduledDate: ord.scheduledDate ? String(new Date(ord.scheduledDate).toISOString().slice(0,10)) : '', scheduledTime: ord.scheduledTime || '', paymentMethod: ord.paymentMethod || 'cash', comment: ord.comment || '',
          deliveryFee: Number(ord.deliveryFee ?? 30),
        }))
        const its: OrderItemRow[] = (data.items || []).map((it: any) => ({
          productId: String(it.productId), quantity: Number(it.quantity) || 1, productName: it.productName, price: Number(it.price) || 0,
        }))
        setOrderItems(its)
      } else {
        alert(data?.error || 'Не вдалося завантажити замовлення')
      }
    } catch {
      alert('Помилка завантаження замовлення')
    }
  }

  const productsMap = useMemo(() => {
    const m = new Map<string, { name: string; price: number }>()
    for (const p of products) {
      const id = String((p as any)._id || p.id)
      m.set(id, { name: (p as any).nameUk || (p as any).name || '', price: Number((p as any).price) || 0 })
    }
    return m
  }, [products])

  const estimatedItemsTotal = useMemo(() => orderItems.reduce((s, it) => {
    const price = (it.price ?? productsMap.get(it.productId)?.price ?? 0)
    return s + price * (Number(it.quantity) || 1)
  }, 0), [orderItems, productsMap])

  const estimatedTotal = useMemo(() => {
    return parseFloat((estimatedItemsTotal + Number(form.deliveryFee || 0)).toFixed(2))
  }, [estimatedItemsTotal, form.deliveryFee])

  function addItem(productId: string) {
    if (!productId) return
    const pr = productsMap.get(productId)
    setOrderItems(prev => {
      const existing = prev.find(i => i.productId === productId)
      if (existing) return prev.map(i => i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i)
      return [...prev, { productId, quantity: 1, productName: pr?.name, price: pr?.price }]
    })
  }

  function updateQty(index: number, qty: number) {
    setOrderItems(prev => prev.map((it, i) => i === index ? { ...it, quantity: Math.max(1, Math.floor(qty || 1)) } : it))
  }

  function removeItem(index: number) {
    setOrderItems(prev => prev.filter((_, i) => i !== index))
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      if (mode === 'create') {
        // Use public create endpoint
        // Client-side validation
        const reqErrors: string[] = []
        if (!form.firstName.trim()) reqErrors.push('Вкажіть імʼя')
        if (!form.lastName.trim()) reqErrors.push('Вкажіть прізвище')
        if (!form.phone.trim()) reqErrors.push('Вкажіть телефон')
        if (!form.city.trim()) reqErrors.push('Вкажіть місто')
        if (!form.street.trim()) reqErrors.push('Вкажіть вулицю')
        if (!form.building.trim()) reqErrors.push('Вкажіть будинок')
        if (form.deliveryType === 'scheduled') {
          if (!String(form.scheduledDate || '').trim()) reqErrors.push('Вкажіть дату доставки')
          if (!String(form.scheduledTime || '').trim()) reqErrors.push('Вкажіть час доставки')
        }
        if (!orderItems.length) reqErrors.push('Додайте принаймні один товар')
        if (reqErrors.length) { alert(reqErrors.join('\n')); return }

        const payload: any = {
          firstName: form.firstName, lastName: form.lastName, phone: form.phone, email: form.email || undefined,
          city: form.city, street: form.street, building: form.building,
          apartment: form.apartment || undefined, entrance: form.entrance || undefined, floor: form.floor || undefined, addressComment: form.addressComment || undefined,
          deliveryType: form.deliveryType,
          scheduledDate: form.deliveryType === 'scheduled' && form.scheduledDate ? form.scheduledDate : undefined,
          scheduledTime: form.deliveryType === 'scheduled' && form.scheduledTime ? form.scheduledTime : undefined,
          paymentMethod: form.paymentMethod,
          comment: form.comment || undefined,
          items: orderItems.map(i => ({ productId: i.productId, quantity: i.quantity })),
        }
        const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!res.ok) {
          try {
            const j = await res.json()
            const errLines: string[] = []
            if (j?.message) errLines.push(String(j.message))
            if (Array.isArray(j?.errors)) {
              for (const er of j.errors) {
                if (er?.message) errLines.push(String(er.message))
              }
            }
            throw new Error(errLines.join('\n') || 'Не вдалося створити замовлення')
          } catch {
            throw new Error('Не вдалося створити замовлення')
          }
        }
        setModalOpen(false)
        setPage(1)
        setRefresh(x => x + 1)
      } else if (mode === 'edit' && currentId) {
        const payload: any = {
          status: form.status,
          firstName: form.firstName, lastName: form.lastName, phone: form.phone, email: form.email || undefined,
          city: form.city, street: form.street, building: form.building, apartment: form.apartment || undefined, entrance: form.entrance || undefined, floor: form.floor || undefined, addressComment: form.addressComment || undefined,
          deliveryType: form.deliveryType,
          scheduledDate: form.deliveryType === 'scheduled' && form.scheduledDate ? form.scheduledDate : null,
          scheduledTime: form.deliveryType === 'scheduled' && form.scheduledTime ? form.scheduledTime : null,
          paymentMethod: form.paymentMethod,
          comment: form.comment || undefined,
          deliveryFee: Number(form.deliveryFee) || 0,
          items: orderItems.map(i => ({ productId: i.productId, quantity: i.quantity })),
        }
        const res = await fetch(`/api/admin/orders?id=${currentId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!res.ok) throw new Error('Не вдалося оновити замовлення')
        setModalOpen(false)
        setRefresh(x => x + 1)
      }
    } catch (err: any) {
      alert(err.message || 'Помилка збереження')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.section}>
      <PageOverlay visible={loading} label="Завантаження замовлень..." />
      <div className={styles.headerRow}>
        <h1>Замовлення</h1>
        <div className={styles.pager}>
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
 <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
        <Button size="sm" onClick={openCreate}>
          <Plus style={{ marginRight: 6 }} width={16} height={16} /> Додати замовлення
        </Button>
      </div>
      {loading ? (
        <div className={styles.list}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={styles.item}>
              <div style={{ display: 'grid', gap: '.4rem', width: '60%' }}>
                <Skeleton style={{ height: 16, width: '70%' }} />
                <Skeleton style={{ height: 12, width: '50%' }} />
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
          {items.map((o) => (
            <div key={o.orderNumber} className={styles.item}>
              <div>
                <div className={styles.title}>#{o.orderNumber}</div>
                <div className={styles.meta}>
                  {(o.firstName ?? '') + ' ' + (o.lastName ?? '')} • {(typeof o.totalAmount === 'number' ? o.totalAmount.toFixed(2) : (o.totalAmount ?? '—'))} ₴
                </div>
              </div>
              <div className={styles.actions}>
                <Badge>{tOrderStatus(o.status) ?? '—'}</Badge>
                {Boolean((o as any).customerId) && (
                  <a href={`/admin/customers/${String((o as any).customerId)}`}>
                    <Button size="sm" variant="outline">
                      <ExternalLink style={{ marginRight: 6 }} width={14} height={14} /> Клієнт
                    </Button>
                  </a>
                )}
                <Button size="sm" variant="outline" onClick={() => openEdit(o as any)}>
                  <Pencil style={{ marginRight: 6 }} width={14} height={14} /> Редагувати
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

     

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent style={{ maxWidth: 900, maxHeight: '80vh', overflow: 'auto' }}>
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Створити замовлення' : 'Редагувати замовлення'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitForm} style={{ display: 'grid', gap: 12 }}>
            <div className={styles.gridTwo} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ fontWeight: 600 }}>Клієнт</div>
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
                  <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ fontWeight: 600 }}>Адреса</div>
                <div style={{ display: 'grid', gap: 6 }}>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Місто</label>
                  <input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
                <div style={{ display: 'grid', gap: 6 }}>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Вулиця</label>
                  <input value={form.street} onChange={e => setForm(f => ({ ...f, street: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
                <div style={{ display: 'grid', gap: 6 }}>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Будинок</label>
                  <input value={form.building} onChange={e => setForm(f => ({ ...f, building: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
                <div style={{ display: 'grid', gap: 6, gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Квартира</label>
                    <input value={form.apartment} onChange={e => setForm(f => ({ ...f, apartment: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Підʼїзд</label>
                    <input value={form.entrance} onChange={e => setForm(f => ({ ...f, entrance: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gap: 6, gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Поверх</label>
                    <input value={form.floor} onChange={e => setForm(f => ({ ...f, floor: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Коментар до адреси</label>
                    <input value={form.addressComment} onChange={e => setForm(f => ({ ...f, addressComment: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ fontWeight: 600 }}>Доставка та оплата</div>
              <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr 1fr 1fr' }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Тип доставки</label>
                  <Select value={form.deliveryType} onValueChange={(v) => setForm(f => ({ ...f, deliveryType: v as any }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="asap">Якнайшвидше</SelectItem>
                      <SelectItem value="scheduled">За розкладом</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Дата (якщо розклад)</label>
                  <input type="date" value={form.scheduledDate} onChange={e => setForm(f => ({ ...f, scheduledDate: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Час (якщо розклад)</label>
                  <input type="time" value={form.scheduledTime} onChange={e => setForm(f => ({ ...f, scheduledTime: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Метод оплати</label>
                  <Select value={form.paymentMethod} onValueChange={(v) => setForm(f => ({ ...f, paymentMethod: v as any }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Готівка</SelectItem>
                      <SelectItem value="card">Картка</SelectItem>
                      <SelectItem value="online">Онлайн</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div style={{ display: 'grid', gap: 6, gridTemplateColumns: '1fr 1fr' }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Статус</label>
                  <Select value={form.status} onValueChange={(v) => setForm(f => ({ ...f, status: v as any }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Створено</SelectItem>
                      <SelectItem value="confirmed">Підтверджено</SelectItem>
                      <SelectItem value="preparing">Готується</SelectItem>
                      <SelectItem value="delivering">Доставляється</SelectItem>
                      <SelectItem value="delivered">Доставлено</SelectItem>
                      <SelectItem value="cancelled">Скасовано</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Коментар</label>
                  <input value={form.comment} onChange={e => setForm(f => ({ ...f, comment: e.target.value }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
              </div>
              <div style={{ display: 'grid', gap: 6, gridTemplateColumns: '1fr 1fr' }}>
                <div>
                  <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Доставка, грн</label>
                  <input value={String(form.deliveryFee)} onChange={e => setForm(f => ({ ...f, deliveryFee: Number(e.target.value) || 0 }))} className="input" style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }} />
                </div>
                <div style={{ alignSelf: 'end', fontWeight: 600 }}>Разом (орієнтовно): {estimatedTotal.toFixed(2)} ₴</div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ fontWeight: 600 }}>Товари</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Button type="button" variant="outline" onClick={() => setPickerOpen(true)}>
                  <Plus style={{ marginRight: 6 }} width={16} height={16} /> Додати товар
                </Button>
              </div>
              {orderItems.length ? (
                <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 120px 80px', padding: '8px 10px', background: 'var(--muted)', color: 'var(--muted-foreground)', fontSize: 12 }}>
                    <div>Товар</div>
                    <div>К-сть</div>
                    <div>Ціна</div>
                    <div>Сума</div>
                  </div>
                  {orderItems.map((it, idx) => {
                    const pr = productsMap.get(it.productId)
                    const price = it.price ?? pr?.price ?? 0
                    const name = it.productName || pr?.name || it.productId
                    const subtotal = (Number(it.quantity)||1) * price
                    return (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 100px 120px 80px', alignItems: 'center', padding: '8px 10px', borderTop: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button type="button" onClick={() => removeItem(idx)} title="Прибрати" style={{ border: '1px solid var(--border)', borderRadius: 6, width: 28, height: 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'transparent' }}>
                            <X width={14} height={14} />
                          </button>
                          <div style={{ fontWeight: 500 }}>{name}</div>
                        </div>
                        <div>
                          <input type="number" min={1} value={it.quantity} onChange={e => updateQty(idx, parseInt(e.target.value, 10))} style={{ width: 80, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }} />
                        </div>
                        <div>{price.toFixed(2)} ₴</div>
                        <div style={{ fontWeight: 600 }}>{subtotal.toFixed(2)} ₴</div>
                      </div>
                    )
                  })}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 10px', borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 700 }}>Разом за товари: {estimatedItemsTotal.toFixed(2)} ₴</div>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Позицій ще немає. Додайте товар зверху.</div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                <X style={{ marginRight: 6 }} width={14} height={14} /> Скасувати
              </Button>
              <Button type="submit" disabled={saving}>
                <Save style={{ marginRight: 6 }} width={16} height={16} /> Зберегти
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Searchable product picker (global) */}
      <CommandDialog open={pickerOpen} onOpenChange={(open) => { setPickerOpen(open); if (!open) { setPickerQuery(""); setPickerPage(1) } }}>
        <CommandInput placeholder="Пошук товарів..." value={pickerQuery} onValueChange={(v) => { setPickerQuery(v); setPickerPage(1) }} />
        <CommandList>
          <CommandEmpty>Нічого не знайдено</CommandEmpty>
          <CommandGroup heading="Товари">
            {pickerLoading && (
              <div style={{ padding: '8px 10px', fontSize: 12, color: 'var(--muted-foreground)' }}>Завантаження...</div>
            )}
            {products.map(p => {
              const id = String((p as any)._id || p.id)
              const name = (p as any).nameUk || (p as any).name
              const price = Number((p as any).price || 0)
              return (
                <CommandItem key={id} value={`${name} ${price}`} onSelect={() => { addItem(id); setPickerOpen(false) }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                    <span>{name}</span>
                    <span style={{ color: 'var(--muted-foreground)' }}>{price.toFixed(2)} ₴</span>
                  </div>
                </CommandItem>
              )
            })}
          </CommandGroup>
        </CommandList>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderTop: '1px solid var(--border)', background: 'var(--popover)' }}>
          <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
            Знайдено: {pickerTotal} • Сторінка {pickerPage} / {pickerTotalPages}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button size="sm" variant="outline" onClick={() => setPickerPage(p => Math.max(1, p - 1))} disabled={pickerPage <= 1}>« Назад</Button>
            <Button size="sm" variant="outline" onClick={() => setPickerPage(p => Math.min(pickerTotalPages, p + 1))} disabled={pickerPage >= pickerTotalPages}>Вперед »</Button>
          </div>
        </div>
      </CommandDialog>
    </div>
  )
}
