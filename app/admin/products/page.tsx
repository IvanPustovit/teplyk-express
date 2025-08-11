"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from '../section.module.css'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Pencil, Save, X, Upload } from 'lucide-react'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'

type Product = {
  id?: string
  name?: string
  nameUk?: string
  price?: number | string
  isAvailable?: boolean
  partnerId?: string | null
}

export default function AdminProductsPage() {
  const [items, setItems] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'create'|'edit'>('create')
  const [current, setCurrent] = useState<Product | null>(null)
  const [form, setForm] = useState<{ nameUk: string; price: string; partnerId: string | null; categoryId: string | null; isAvailable: boolean; imageUrl?: string | null }>({ nameUk: '', price: '', partnerId: null, categoryId: null, isAvailable: true, imageUrl: null })
  const saving = useMemo(() => false, [])
  const [categories, setCategories] = useState<Array<{ _id?: string; id?: string; nameUk: string }>>([])
  const [partners, setPartners] = useState<Array<{ _id?: string; id?: string; nameUk?: string; name?: string }>>([])
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [filterPartnerId, setFilterPartnerId] = useState<string | '__all__'>('__all__')
  const [filterCategoryId, setFilterCategoryId] = useState<string | '__all__'>('__all__')

  // Excel import state
  const [importOpen, setImportOpen] = useState(false)
  const [excelFile, setExcelFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true)
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (filterPartnerId !== '__all__') params.set('partnerId', filterPartnerId)
      if (filterCategoryId !== '__all__') params.set('categoryId', filterCategoryId)
      const res = await fetch(`/api/admin/products?${params.toString()}`, { cache: 'no-store' })
      const data = await res.json()
      if (!ignore) {
        setItems(data.items ?? [])
        setTotal(data.total ?? 0)
        setLoading(false)
      }
    }
    load()
    return () => { ignore = true }
  }, [page, limit, refresh, filterPartnerId, filterCategoryId])

  useEffect(() => {
    fetch('/api/categories')
      .then(r => r.json())
      .then(setCategories)
      .catch(() => setCategories([]))
    fetch('/api/partners')
      .then(r => r.json())
      .then(setPartners)
      .catch(() => setPartners([]))
  }, [])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  // Maps for quick lookup of names
  const categoryNameById = useMemo(() => {
    const m = new Map<string, string>()
    categories.forEach(c => {
      const key = String((c as any)._id || c.id)
      m.set(key, c.nameUk)
    })
    return m
  }, [categories])
  const partnerNameById = useMemo(() => {
    const m = new Map<string, string>()
    partners.forEach(p => {
      const key = String((p as any)._id || p.id)
      m.set(key, (p as any).nameUk || (p as any).name || '')
    })
    return m
  }, [partners])

  function openCreate() {
    setMode('create')
    setCurrent(null)
    setForm({ nameUk: '', price: '', partnerId: null, categoryId: null, isAvailable: true, imageUrl: null })
    setImageFile(null)
    setImagePreview(null)
    setModalOpen(true)
  }

  function openEdit(p: Product & { _id?: string }) {
    setMode('edit')
    setCurrent(p)
    setForm({ nameUk: p.nameUk || p.name || '', price: String(p.price ?? ''), partnerId: (p.partnerId as any) || null, categoryId: (p as any).categoryId || null, isAvailable: !!p.isAvailable, imageUrl: (p as any).imageUrl || null })
    setImageFile(null)
    setImagePreview(((p as any).imageUrl as string) || null)
    setModalOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nameUk.trim()) return alert('Вкажіть назву')
    const priceNum = form.price.trim() === '' ? NaN : parseFloat(form.price)
    if (Number.isNaN(priceNum)) return alert('Невірна ціна')
    let finalImageUrl: string | null | undefined = form.imageUrl ?? null
    if (imageFile) {
      const fd = new FormData()
      fd.append('file', imageFile)
      fd.append('folder', 'products')
      const up = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!up.ok) {
        alert('Не вдалося завантажити зображення')
        return
      }
      const upData = await up.json()
      finalImageUrl = upData.url
    }
    if (mode === 'create') {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameUk: form.nameUk.trim(), price: priceNum, partnerId: form.partnerId || null, categoryId: form.categoryId || null, isAvailable: !!form.isAvailable, imageUrl: finalImageUrl || null })
      })
      if (!res.ok) return alert('Не вдалося створити товар')
      setModalOpen(false)
      setPage(1)
      setRefresh(x => x + 1)
    } else if (mode === 'edit' && current) {
      const id = (current as any)._id || (current as any).id
      const res = await fetch(`/api/admin/products?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameUk: form.nameUk.trim(), price: priceNum, partnerId: form.partnerId || null, categoryId: form.categoryId || null, isAvailable: !!form.isAvailable, imageUrl: finalImageUrl || null })
      })
      if (!res.ok) return alert('Не вдалося оновити товар')
      setModalOpen(false)
      setRefresh(x => x + 1)
    }
  }

  async function deleteProduct(p: Product & { _id?: string }) {
    if (!confirm(`Видалити товар "${p.nameUk || p.name}"? Цю дію не можна скасувати.`)) return
    const id = (p as any)._id || (p as any).id
    const res = await fetch(`/api/admin/products?id=${id}`, { method: 'DELETE' })
    if (!res.ok) return alert('Не вдалося видалити товар')
    setRefresh(x => x + 1)
  }

  return (
    <div className={styles.section}>
      <PageOverlay visible={loading} label="Завантаження товарів..." />
      <div className={styles.headerRow}>
        <h1>Товари</h1>
        <div className={styles.pager}>
          {/* Filters */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ minWidth: 200 }}>
              <Select value={filterPartnerId} onValueChange={(v) => { setPage(1); setFilterPartnerId(v as any) }}>
                <SelectTrigger>
                  <SelectValue placeholder="Партнер: всі" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Партнер: всі</SelectItem>
                  {partners.map(p => (
                    <SelectItem key={(p as any)._id || p.id} value={String((p as any)._id || p.id)}>
                      {(p as any).nameUk || (p as any).name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div style={{ minWidth: 200 }}>
              <Select value={filterCategoryId} onValueChange={(v) => { setPage(1); setFilterCategoryId(v as any) }}>
                <SelectTrigger>
                  <SelectValue placeholder="Категорія: всі" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Категорія: всі</SelectItem>
                  {categories.map(c => (
                    <SelectItem key={(c as any)._id || c.id} value={String((c as any)._id || c.id)}>
                      {c.nameUk}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus style={{ marginRight: 6 }} width={16} height={16} />
            <span>Додати</span>
          </Button>
          <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
            <Upload style={{ marginRight: 6 }} width={16} height={16} /> Імпорт з Excel
          </Button>
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>« Назад</Button>
          <span>{page} / {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Вперед »</Button>
        </div>
      </div>

      {!loading ? (
        <div className={styles.list}>
          {items.map((p, idx) => (
            <div key={(p.id ?? p.nameUk ?? p.name ?? 'product') + idx} className={styles.item}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {(p as any).imageUrl ? (
                  <img src={(p as any).imageUrl} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)' }} />
                ) : null}
                <div>
                  <div className={styles.title}>{p.nameUk ?? p.name ?? 'Товар'}</div>
                  <div className={styles.meta}>
                    Ціна: {typeof p.price === 'number' ? p.price.toFixed(2) : (p.price ?? '—')} ₴
                  </div>
                  <div className={styles.meta}>
                    Партнер: {partnerNameById.get(String((p as any).partnerId ?? '')) || '—'} • Категорія: {categoryNameById.get(String((p as any).categoryId ?? '')) || '—'}
                  </div>
                </div>
              </div>
              <div className={styles.actions}>
                <Badge variant={p.isAvailable ? 'default' : 'outline'}>{p.isAvailable ? 'В наявності' : 'Немає'}</Badge>
                <Button size="sm" variant="outline" onClick={() => openEdit(p as any)}>
                  <Pencil style={{ marginRight: 6 }} width={14} height={14} /> Редагувати
                </Button>
                <Button size="sm" variant="destructive" onClick={() => deleteProduct(p as any)} style={{ marginLeft: 8 }}>
                  <X style={{ marginRight: 6 }} width={14} height={14} /> Видалити
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Створити товар' : 'Редагувати товар'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitForm} style={{ display: 'grid', gap: '10px' }}>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Назва (укр)</label>
              <input
                value={form.nameUk}
                onChange={e => setForm(f => ({ ...f, nameUk: e.target.value }))}
                placeholder="Назва товару"
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Ціна (грн)</label>
              <input
                value={form.price}
                onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                placeholder="199.00"
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Партнер (необов’язково)</label>
              <Select value={form.partnerId ?? '__none__'} onValueChange={(val) => setForm(f => ({ ...f, partnerId: val === '__none__' ? null : val }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Не вибрано" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Не вибрано</SelectItem>
                  {partners.map(p => (
                    <SelectItem key={(p as any)._id || p.id} value={String((p as any)._id || p.id)}>
                      {p.nameUk || p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Категорія (необов’язково)</label>
              <Select value={form.categoryId ?? '__none__'}
                onValueChange={(val) => setForm(f => ({ ...f, categoryId: val === '__none__' ? null : val }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Не вибрано" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Не вибрано</SelectItem>
                  {categories.map(c => (
                    <SelectItem key={(c as any)._id || c.id} value={String((c as any)._id || c.id)}>
                      {c.nameUk}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Зображення товару</label>
              {imagePreview || form.imageUrl ? (
                <img
                  src={(imagePreview || form.imageUrl) as string}
                  alt="Превʼю"
                  style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
                />
              ) : null}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null
                  if (f) {
                    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
                    if (!allowed.includes(f.type)) { alert('Непідтримуваний тип файлу'); return }
                    const maxBytes = 5 * 1024 * 1024
                    if (f.size > maxBytes) { alert('Файл завеликий (макс 5MB)'); return }
                    setImageFile(f)
                    const url = URL.createObjectURL(f)
                    setImagePreview(url)
                  } else {
                    setImageFile(null)
                    setImagePreview(form.imageUrl || null)
                  }
                }}
              />
              {(imagePreview || form.imageUrl) ? (
                <Button type="button" variant="outline" size="sm" onClick={() => { setImageFile(null); setImagePreview(null); setForm(f => ({ ...f, imageUrl: null })) }}>
                  Прибрати зображення
                </Button>
              ) : null}
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={form.isAvailable} onChange={e => setForm(f => ({ ...f, isAvailable: e.target.checked }))} />
              Доступний
            </label>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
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

      {/* Import Excel dialog */}
      <Dialog open={importOpen} onOpenChange={(v) => { setImportOpen(v); if (!v) { setExcelFile(null); setImportResult(null); setImporting(false) } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Імпорт товарів з Excel</DialogTitle>
          </DialogHeader>
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>
              Очікувані колонки: <code>nameUk</code>, <code>name</code>, <code>price</code>, <code>partnerId</code> або <code>partnerName</code>, <code>categoryId</code> або <code>categoryName</code>, <code>isAvailable</code>, <code>description</code>, <code>imageUrl</code>.
            </div>
            <input
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={(e) => {
                const f = e.target.files?.[0] || null
                setExcelFile(f)
              }}
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button type="button" variant="outline" onClick={() => setImportOpen(false)}><X style={{ marginRight: 6 }} width={14} height={14} /> Скасувати</Button>
              <Button type="button" disabled={!excelFile || importing} onClick={async () => {
                if (!excelFile) return
                setImporting(true)
                setImportResult(null)
                try {
                  const fd = new FormData()
                  fd.append('file', excelFile)
                  const res = await fetch('/api/admin/products/import', { method: 'POST', body: fd })
                  const data = await res.json()
                  if (!res.ok) throw new Error(data?.error || 'Помилка імпорту')
                  setImportResult(`Імпортовано: ${data.inserted}`)
                  setPage(1)
                  setRefresh(x => x + 1)
                } catch (err: any) {
                  setImportResult(err.message || 'Помилка імпорту')
                } finally {
                  setImporting(false)
                }
              }}>
                {importing ? 'Імпорт...' : 'Імпортувати'}
              </Button>
            </div>
            {importResult ? (
              <div style={{ fontSize: 13 }}>{importResult}</div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
