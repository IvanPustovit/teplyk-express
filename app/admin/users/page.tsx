"use client"

import { useEffect, useMemo, useState } from 'react'
import styles from '../section.module.css'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import PageOverlay from '@/components/ui/page-overlay'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Pencil, Save, X } from 'lucide-react'

type User = {
  id?: string
  username: string
  email?: string
  role: string
  createdAt?: string
}

export default function AdminUsersPage() {
  const [items, setItems] = useState<User[]>([])
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<'create'|'edit'>('create')
  const [current, setCurrent] = useState<User | null>(null)
  const [form, setForm] = useState<{username:string; email?:string; role:string; password?:string}>({ username:'', email:'', role:'customer', password:'' })
  const saving = useMemo(() => false, []) // placeholder to keep UI extensible

  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true)
      const res = await fetch(`/api/admin/users?page=${page}&limit=${limit}`, { cache: 'no-store' })
      const data = await res.json()
      if (!ignore) {
        setItems(data.items ?? [])
        setTotal(data.total ?? 0)
        setLoading(false)
      }
    }
    load()
    return () => { ignore = true }
  }, [page, limit])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  function openCreate() {
    setMode('create')
    setCurrent(null)
    setForm({ username:'', email:'', role:'customer', password:'' })
    setModalOpen(true)
  }

  function openEdit(u: User) {
    setMode('edit')
    setCurrent(u)
    setForm({ username: u.username, email: u.email, role: u.role, password: '' })
    setModalOpen(true)
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (mode === 'create') {
      if (!form.username || !form.password) {
        alert('Вкажіть username і пароль')
        return
      }
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.username.trim(), password: form.password, role: form.role, email: form.email?.trim() || undefined })
      })
      if (!res.ok) {
        alert('Помилка створення користувача')
        return
      }
      setModalOpen(false)
      setPage(1)
    } else if (mode === 'edit' && current) {
      const id = (current as any)._id || (current as any).id
      const payload: any = { email: form.email?.trim() || undefined, role: form.role }
      if (form.password) payload.password = form.password
      const res = await fetch(`/api/admin/users?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) {
        alert('Не вдалося оновити користувача')
        return
      }
      setModalOpen(false)
      setPage(page)
    }
  }

  return (
    <div className={styles.section}>
      <PageOverlay visible={loading} label="Завантаження користувачів..." />
      <div className={styles.headerRow}>
        <h1>Користувачі</h1>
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
          {items.map((u, idx) => (
            <div key={(u.id ?? u.username) + idx} className={styles.item}>
              <div>
                <div className={styles.title}>{u.username}{u.email ? ` • ${u.email}` : ''}</div>
                <div className={styles.meta}>Роль: {u.role}</div>
              </div>
              <div className={styles.actions}>
                <Badge variant="outline">{u.role}</Badge>
                <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
                  <Pencil style={{ marginRight: 6 }} width={14} height={14} /> Редагувати
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Створити користувача' : 'Редагувати користувача'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitForm} style={{ display: 'grid', gap: '10px' }}>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Username</label>
              <input
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                placeholder="username"
                disabled={mode === 'edit'}
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Email</label>
              <input
                value={form.email ?? ''}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="name@example.com"
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Роль</label>
              <select
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              >
                <option value="customer">customer</option>
                <option value="partner">partner</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>{mode === 'create' ? 'Пароль' : 'Новий пароль (необов’язково)'}</label>
              <input
                type="password"
                value={form.password ?? ''}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder={mode === 'create' ? 'пароль' : 'залиште порожнім, щоб не змінювати'}
                className="input"
                style={{ padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
              />
            </div>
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
