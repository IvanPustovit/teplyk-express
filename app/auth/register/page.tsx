'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Truck } from 'lucide-react'
import styles from './register.module.css'

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'customer'
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (formData.password !== formData.confirmPassword) {
      setError('Паролі не співпадають')
      return
    }

    if (formData.password.length < 6) {
      setError('Пароль повинен містити мінімум 6 символів')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          role: formData.role
        })
      })

      const data = await response.json()

      if (response.ok) {
        router.push('/auth/login?message=Реєстрація успішна! Увійдіть до системи.')
      } else {
        setError(data.message || 'Помилка реєстрації')
      }
    } catch (err) {
      setError('Помилка реєстрації. Спробуйте ще раз.')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.centerText}>
          <Truck className={styles.icon} />
          <h2 className={styles.title}>
            Реєстрація
          </h2>
          <p className={styles.subtitle}>
            Теплик Delivery
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Створити обліковий запис</CardTitle>
            <CardDescription>
              Заповніть форму для реєстрації в системі
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className={styles.form}>
              {error && (
                <div className={styles.error}>
                  {error}
                </div>
              )}

              <div className={styles.gridTwoCols}>
                <div>
                  <Label htmlFor="firstName">Ім'я *</Label>
                  <Input
                    id="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleChange('firstName', e.target.value)}
                    required
                    className={styles.mt1}
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Прізвище *</Label>
                  <Input
                    id="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleChange('lastName', e.target.value)}
                    required
                    className={styles.mt1}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="username">Ім'я користувача *</Label>
                <Input
                  id="username"
                  type="text"
                  value={formData.username}
                  onChange={(e) => handleChange('username', e.target.value)}
                  required
                  className={styles.mt1}
                />
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  className={styles.mt1}
                />
              </div>

              <div>
                <Label htmlFor="phone">Телефон</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  className={styles.mt1}
                  placeholder="+380 XX XXX XX XX"
                />
              </div>

              <div>
                <Label htmlFor="role">Тип користувача</Label>
                <Select onValueChange={(value) => handleChange('role', value)} defaultValue="customer">
                  <SelectTrigger className={styles.mt1}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Клієнт</SelectItem>
                    <SelectItem value="partner">Партнер</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="password">Пароль *</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  required
                  className={styles.mt1}
                  minLength={6}
                />
              </div>

              <div>
                <Label htmlFor="confirmPassword">Підтвердити пароль *</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  required
                  className={styles.mt1}
                  minLength={6}
                />
              </div>

              <Button
                type="submit"
                className={styles.fullWidth}
                disabled={loading}
              >
                {loading ? 'Реєстрація...' : 'Зареєструватися'}
              </Button>
            </form>

            <div className={styles.footer}>
              <p className={styles.subtitle}>
                Вже маєте обліковий запис?{' '}
                <Link href="/auth/login" className={styles.link}>
                  Увійти
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}