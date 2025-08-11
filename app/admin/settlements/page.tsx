"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from '../section.module.css'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'

interface SettlementDto {
  _id?: string
  id?: string
  nameUk: string
  name?: string
  deliveryFee: number
  distanceKm: number
  createdAt?: string
}

export default function AdminSettlementsPage() {
  const [items, setItems] = useState<SettlementDto[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [typing, setTyping] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'create'|'edit'>('create')
  const [form, setForm] = useState<{ id?: string; nameUk: string; deliveryFee: string; distanceKm: string }>({ nameUk: '', deliveryFee: '', distanceKm: '' })
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), ...(q ? { q } : {}) })
      const res = await fetch(`/api/admin/settlements?${params.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || 'Помилка завантаження')
      setItems(json.items || [])
      setTotal(json.total || 0)
    } catch (e: any) {
      setError(e?.message || 'Невідома помилка')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page, q])

  // debounce typing for search UX
  useEffect(() => {
    if (!typing) return
    const t = setTimeout(() => { setTyping(false) }, 300)
    return () => clearTimeout(t)
  }, [typing])

  function openCreate() {
    setMode('create')
    setForm({ nameUk: '', deliveryFee: '', distanceKm: '' })
    setModalOpen(true)
  }

  function openEdit(it: SettlementDto) {
    setMode('edit')
    setForm({ id: String(it._id || it.id), nameUk: it.nameUk || it.name || '', deliveryFee: String(it.deliveryFee ?? ''), distanceKm: String(it.distanceKm ?? '') })
    setModalOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        nameUk: form.nameUk?.trim(),
        name: form.nameUk?.trim(),
        deliveryFee: Number(form.deliveryFee || 0),
        distanceKm: Number(form.distanceKm || 0),
      }
      let res: Response
      if (mode === 'create') {
        res = await fetch('/api/admin/settlements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      } else {
        const params = new URLSearchParams({ id: String(form.id) })
        res = await fetch(`/api/admin/settlements?${params.toString()}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      }
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Не вдалося зберегти')
      setModalOpen(false)
      await load()
    } catch (e: any) {
      setError(e?.message || 'Помилка збереження')
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    if (!confirm('Видалити населений пункт?')) return
    setSaving(true)
    setError('')
    try {
      const params = new URLSearchParams({ id })
      const res = await fetch(`/api/admin/settlements?${params.toString()}`, { method: 'DELETE' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Не вдалося видалити')
      await load()
    } catch (e: any) {
      setError(e?.message || 'Помилка видалення')
    } finally {
      setSaving(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className={styles.section}>
      <PageOverlay visible={saving} label="Збереження..." />
      <div className={styles.headerRow}>
        <h1>Населені пункти</h1>
        <div className={styles.actions}>
          <Input placeholder="Пошук..." value={q} onChange={(e) => { setQ(e.target.value); setTyping(true); setPage(1) }} style={{ maxWidth: 220 }} />
          <Button size="sm" onClick={openCreate}>Додати</Button>
        </div>
      </div>

      {error && (
        <div style={{ margin: '10px 0', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--muted)', color: 'var(--foreground)' }}>{error}</div>
      )}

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
          {items.map((it) => (
            <div key={String(it._id || it.id)} className={styles.item}>
              <div>
                <div className={styles.title}>{it.nameUk || it.name}</div>
                <div className={styles.meta}>Доставка: {Number(it.deliveryFee || 0).toFixed(2)} ₴ • Відстань: {Number(it.distanceKm || 0).toFixed(1)} км</div>
              </div>
              <div className={styles.actions}>
                <Button size="sm" variant="outline" onClick={() => openEdit(it)}>Редагувати</Button>
                <Button size="sm" variant="outline" onClick={() => remove(String(it._id || it.id))}>Видалити</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Назад</Button>
        <div style={{ alignSelf: 'center', fontSize: 12, color: 'var(--muted-foreground)' }}>{page} / {totalPages}</div>
        <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Вперед</Button>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent style={{ maxWidth: 520 }}>
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Додати населений пункт' : 'Редагувати населений пункт'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitForm} style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Назва</label>
              <Input value={form.nameUk} onChange={(e) => setForm(f => ({ ...f, nameUk: e.target.value }))} placeholder="Наприклад, Теплиця" required />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Вартість доставки (₴)</label>
              <Input type="number" min={0} step={0.01} value={form.deliveryFee} onChange={(e) => setForm(f => ({ ...f, deliveryFee: e.target.value }))} placeholder="0" required />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Відстань (км)</label>
              <Input type="number" min={0} step={0.1} value={form.distanceKm} onChange={(e) => setForm(f => ({ ...f, distanceKm: e.target.value }))} placeholder="0" required />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Скасувати</Button>
              <Button type="submit" disabled={saving}>{mode === 'create' ? 'Створити' : 'Зберегти'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
