"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from '../section.module.css'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Plus, Pencil, Save, X, PaintBucket, Shapes, Store, Utensils, ShoppingCart, Pill, Hammer, Bike, Heart, Leaf, Coffee, Pizza } from 'lucide-react'

// Minimal category type for admin page
type Category = {
  _id?: string
  id?: string
  name?: string
  nameUk?: string
  description?: string
  icon?: string
  color?: string
}

function colorToCss(name?: string): string | undefined {
  const n = (name || '').toLowerCase().trim()
  switch (n) {
    case 'blue': return '#2563eb'
    case 'green': return '#16a34a'
    case 'red': return '#dc2626'
    case 'orange': return '#ea580c'
    case 'purple': return '#7c3aed'
    case 'teal': return '#0d9488'
    case 'pink': return '#db2777'
    case 'gray': return '#6b7280'
    default: return undefined
  }
}

const ICONS = [
  'Store', 'Utensils', 'ShoppingCart', 'Pill', 'Hammer', 'Bike', 'Heart', 'Leaf', 'Coffee', 'Pizza'
]
const ICON_MAP: Record<string, any> = {
  Store, Utensils, ShoppingCart, Pill, Hammer, Bike, Heart, Leaf, Coffee, Pizza
}
const COLORS = ['blue','green','red','orange','purple','teal','pink','gray']

function pickIconByName(name?: string) {
  const key = (name || '').trim()
  if (key && ICON_MAP[key]) return ICON_MAP[key]
  const n = key.toLowerCase()
  if (!n) return Shapes
  if (n.includes('tool')) return Hammer
  if (n.includes('pill')) return Pill
  if (n.includes('shop') || n.includes('store')) return Store
  if (n.includes('basket')) return ShoppingCart
  if (n.includes('cart')) return ShoppingCart
  if (n.includes('utensil') || n.includes('food')) return Utensils
  if (n.includes('bike') || n.includes('bicycle')) return Bike
  if (n.includes('heart') || n.includes('health')) return Heart
  if (n.includes('leaf')) return Leaf
  if (n.includes('coffee')) return Coffee
  if (n.includes('pizza')) return Pizza
  return Shapes
}

export default function AdminCategoriesPage() {
  const [items, setItems] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'create'|'edit'>('create')
  const [current, setCurrent] = useState<Category | null>(null)
  const [form, setForm] = useState<{ nameUk: string; name?: string; icon?: string; color?: string }>({ nameUk: '' })
  const saving = useMemo(() => false, [])

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/categories?page=1&limit=200', { cache: 'no-store' })
      const data = await res.json()
      const list = Array.isArray(data?.items) ? data.items : (Array.isArray(data) ? data : [])
      setItems(list)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function openCreate() {
    setMode('create')
    setCurrent(null)
    setForm({ nameUk: '', name: '', icon: undefined, color: undefined })
    setModalOpen(true)
  }
  function openEdit(cat: Category) {
    setMode('edit')
    setCurrent(cat)
    setForm({ nameUk: cat.nameUk || cat.name || '', name: cat.name, icon: cat.icon, color: cat.color })
    setModalOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nameUk.trim()) return alert('Вкажіть назву українською')
    if (mode === 'create') {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, name: form.name || form.nameUk })
      })
      if (!res.ok) return alert('Не вдалося створити категорію')
      setModalOpen(false)
      load()
    } else if (mode === 'edit' && current) {
      const id = (current as any)._id || (current as any).id
      const res = await fetch(`/api/admin/categories?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, name: form.name || form.nameUk })
      })
      if (!res.ok) return alert('Не вдалося оновити категорію')
      setModalOpen(false)
      load()
    }
  }

  async function deleteCategory(cat: Category) {
    if (!confirm(`Видалити категорію "${cat.nameUk || cat.name}"? Цю дію не можна скасувати.`)) return
    const id = (cat as any)._id || (cat as any).id
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: 'DELETE' })
    if (!res.ok) return alert('Не вдалося видалити категорію')
    load()
  }

  return (
    <div className={styles.sectionWrap}>
      <PageOverlay visible={loading} label="Завантаження категорій..." />
      <div className={styles.headerRow}>
        <h1>Категорії</h1>
        <div className={styles.pager}>
          <Button size="sm" onClick={openCreate}>
            <Plus style={{ marginRight: 6 }} width={16} height={16} />
            <span>Додати</span>
          </Button>
        </div>
      </div>

      {!loading && (
        <div className={styles.list}>
          {items.map((c) => (
            <div key={(c as any)._id || c.id} className={styles.itemRow}>
              <div className={styles.itemMain}>
                <div className={styles.itemAvatar}>
                  {(() => {
                    const Icon = pickIconByName(c.icon)
                    const clr = colorToCss(c.color)
                    return <Icon width={16} height={16} style={{ color: clr }} />
                  })()}
                </div>
                <div className={styles.itemText}>
                  <div className={styles.itemTitle}>{c.nameUk || c.name}</div>
                  {/* додаткові метадані приховано за вимогою */}
                </div>
              </div>
              <div className={styles.actions}>
                <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
                  <Pencil style={{ marginRight: 6 }} width={14} height={14} /> Редагувати
                </Button>
                <Button size="sm" variant="destructive" onClick={() => deleteCategory(c)} style={{ marginLeft: 8 }}>
                  <X style={{ marginRight: 6 }} width={14} height={14} /> Видалити
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Створити категорію' : 'Редагувати категорію'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitForm} style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Назва (укр)</label>
              <input
                value={form.nameUk}
                onChange={e => setForm(f => ({ ...f, nameUk: e.target.value }))}
                placeholder="Напр., Продукти"
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Назва (en, опційно)</label>
              <input
                value={form.name ?? ''}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Products"
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Іконка (опційно)</label>
              <Select value={form.icon ?? '__none__'} onValueChange={(val) => setForm(f => ({ ...f, icon: val === '__none__' ? undefined : val }))}>
                <SelectTrigger>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {(() => {
                      const Icon = pickIconByName(form.icon)
                      return Icon ? <Icon width={16} height={16} /> : null
                    })()}
                    <SelectValue placeholder="Не вибрано" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Не вибрано</SelectItem>
                  {ICONS.map(ic => (
                    <SelectItem key={ic} value={ic}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        {(() => {
                          const Icon = ICON_MAP[ic]
                          return Icon ? <Icon width={16} height={16} /> : null
                        })()}
                        {ic}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Колір (опційно)</label>
              <Select value={form.color ?? '__none__'} onValueChange={(val) => setForm(f => ({ ...f, color: val === '__none__' ? undefined : val }))}>
                <SelectTrigger>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {(() => {
                      const bg = colorToCss(form.color)
                      return (
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: 9999,
                            backgroundColor: bg ?? 'transparent',
                            border: '1px solid var(--border)'
                          }}
                        />
                      )
                    })()}
                    <SelectValue placeholder="Не вибрано" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Не вибрано</SelectItem>
                  {COLORS.map(cl => (
                    <SelectItem key={cl} value={cl}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: 9999,
                            backgroundColor: colorToCss(cl) ?? 'transparent',
                            border: '1px solid var(--border)'
                          }}
                        />
                        {cl}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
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
