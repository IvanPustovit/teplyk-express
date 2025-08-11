"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from '../section.module.css'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Pencil, Save, X, Store } from 'lucide-react'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'

type Partner = {
  id?: string
  name?: string
  nameUk?: string
  categoryId?: string | null
  isActive?: boolean
  imageUrl?: string | null
}

export default function AdminPartnersPage() {
  const [items, setItems] = useState<Partner[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'create'|'edit'>('create')
  const [current, setCurrent] = useState<Partner | null>(null)
  const [form, setForm] = useState<{ nameUk: string; categoryId: string | null; isActive: boolean; imageUrl?: string | null }>({ nameUk: '', categoryId: null, isActive: true, imageUrl: null })
  const saving = useMemo(() => false, [])
  const [categories, setCategories] = useState<Array<{ _id?: string; id?: string; nameUk: string }>>([])
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true)
      const res = await fetch(`/api/admin/partners?page=${page}&limit=${limit}`, { cache: 'no-store' })
      const data = await res.json()
      if (!ignore) {
        setItems(data.items ?? [])
        setTotal(data.total ?? 0)
        setLoading(false)
      }
    }
    load()
    return () => { ignore = true }
  }, [page, limit, refresh])

  useEffect(() => {
    fetch('/api/categories')
      .then(r => r.json())
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  function openCreate() {
    setMode('create')
    setCurrent(null)
    setForm({ nameUk: '', categoryId: null, isActive: true, imageUrl: null })
    setImageFile(null)
    setImagePreview(null)
    setModalOpen(true)
  }

  function openEdit(p: Partner & { _id?: string }) {
    setMode('edit')
    setCurrent(p)
    setForm({ nameUk: p.nameUk || p.name || '', categoryId: (p.categoryId as any) || null, isActive: !!p.isActive, imageUrl: (p as any).imageUrl || null })
    setImageFile(null)
    setImagePreview(((p as any).imageUrl as string) || null)
    setModalOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nameUk.trim()) {
      alert('Заповніть назву')
      return
    }
    let finalImageUrl: string | null | undefined = form.imageUrl ?? null
    if (imageFile) {
      const fd = new FormData()
      fd.append('file', imageFile)
      fd.append('folder', 'partners')
      const up = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!up.ok) {
        alert('Не вдалося завантажити зображення')
        return
      }
      const upData = await up.json()
      finalImageUrl = upData.url
    }
    if (mode === 'create') {
      const res = await fetch('/api/admin/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameUk: form.nameUk.trim(), categoryId: form.categoryId || null, isActive: !!form.isActive, imageUrl: finalImageUrl || null })
      })
      if (!res.ok) {
        alert('Не вдалося створити партнера')
        return
      }
      setModalOpen(false)
      setPage(1)
      setRefresh(x => x + 1)
    } else if (mode === 'edit' && current) {
      const id = (current as any)._id || (current as any).id
      const res = await fetch(`/api/admin/partners?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameUk: form.nameUk.trim(), categoryId: form.categoryId || null, isActive: !!form.isActive, imageUrl: finalImageUrl || null })
      })
      if (!res.ok) {
        alert('Не вдалося оновити партнера')
        return
      }
      setModalOpen(false)
      setRefresh(x => x + 1)
    }
  }

  async function deletePartner(p: Partner & { _id?: string }) {
    if (!confirm(`Видалити партнера "${p.nameUk || p.name}"? Цю дію не можна скасувати.`)) return
    const id = (p as any)._id || (p as any).id
    const res = await fetch(`/api/admin/partners?id=${id}`, { method: 'DELETE' })
    if (!res.ok) return alert('Не вдалося видалити партнера')
    setRefresh(x => x + 1)
  }

  // Map for category name lookup
  const categoryNameById = useMemo(() => {
    const m = new Map<string, string>()
    categories.forEach(c => {
      const key = String((c as any)._id || c.id)
      m.set(key, c.nameUk)
    })
    return m
  }, [categories])

  return (
    <div className={styles.section}>
      <PageOverlay visible={loading} label="Завантаження партнерів..." />
      <div className={styles.headerRow}>
        <h1>Партнери</h1>
        <div className={styles.pager}>
          <Button size="sm" onClick={openCreate}>
            <Plus style={{ marginRight: 6 }} width={16} height={16} />
            <span>Додати</span>
          </Button>
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>« Назад</Button>
          <span>{page} / {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Вперед »</Button>
        </div>
      </div>

      {!loading ? (
        <div className={styles.list}>
          {items.map((p, idx) => (
            <div key={(p.id ?? p.nameUk ?? p.name ?? 'partner') + idx} className={styles.item}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {(p as any).imageUrl ? (
                  <img src={(p as any).imageUrl} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)' }} />
                ) : (
                  <div style={{ width: 44, height: 44, borderRadius: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--muted)', color: 'var(--muted-foreground)', border: '1px solid var(--border)' }}>
                    <Store width={18} height={18} />
                  </div>
                )}
                <div>
                  <div className={styles.title}>{p.nameUk ?? p.name ?? 'Партнер'}</div>
                  <div className={styles.meta}>Категорія: {categoryNameById.get(String((p as any).categoryId ?? '')) || '—'}</div>
                </div>
              </div>
              <div className={styles.actions}>
                <Badge variant={p.isActive ? 'default' : 'outline'}>{p.isActive ? 'Активний' : 'Не активний'}</Badge>
                <Button size="sm" variant="outline" onClick={() => openEdit(p as any)}>
                  <Pencil style={{ marginRight: 6 }} width={14} height={14} /> Редагувати
                </Button>
                <Button size="sm" variant="destructive" onClick={() => deletePartner(p as any)} style={{ marginLeft: 8 }}>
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
            <DialogTitle>{mode === 'create' ? 'Створити партнера' : 'Редагувати партнера'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitForm} style={{ display: 'grid', gap: '10px' }}>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Назва (укр)</label>
              <input
                value={form.nameUk}
                onChange={e => setForm(f => ({ ...f, nameUk: e.target.value }))}
                placeholder="Назва партнера"
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Категорія (необов’язково)</label>
              <Select value={form.categoryId ?? '__none__'} onValueChange={(val) => setForm(f => ({ ...f, categoryId: val === '__none__' ? null : val }))}>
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
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Зображення партнера</label>
              {imagePreview || form.imageUrl ? (
                <img
                  src={(imagePreview || form.imageUrl) as string}
                  alt="Превʼю"
                  style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
                />
              ) : (
                <div style={{ width: 120, height: 120, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--muted)', color: 'var(--muted-foreground)', border: '1px solid var(--border)' }}>
                  <Store width={24} height={24} />
                </div>
              )}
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
              <input type="checkbox" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} />
              Активний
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
    </div>
  )
}
