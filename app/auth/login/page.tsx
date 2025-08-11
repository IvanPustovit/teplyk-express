'use client'

import { useState } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Truck } from 'lucide-react'
import styles from './login.module.css'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        username,
        password,
        redirect: false
      })

      if (result?.error) {
        setError('Неправильні дані для входу')
      } else {
        // Get session to check user role
        const session = await getSession()
        if (session?.user?.role === 'admin') {
          router.push('/admin')
        } else if (session?.user?.role === 'partner') {
          router.push('/partner')
        } else {
          router.push('/')
        }
      }
    } catch (err) {
      setError('Помилка входу. Спробуйте ще раз.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.centerText}>
          <Truck className={styles.icon} />
          <h2 className={styles.title}>
            Вхід до системи
          </h2>
          <p className={styles.subtitle}>
            Теплик Delivery
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Увійти до особистого кабінету</CardTitle>
            <CardDescription>
              Введіть ваші дані для входу до системи
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className={styles.form}>
              {error && (
                <div className={styles.error}>
                  {error}
                </div>
              )}

              <div>
                <Label htmlFor="username">Email або ім'я користувача</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className={styles.mt1}
                  placeholder="Введіть email або ім'я користувача"
                />
              </div>

              <div>
                <Label htmlFor="password">Пароль</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={styles.mt1}
                  placeholder="Введіть пароль"
                />
              </div>

              <Button
                type="submit"
                className={styles.fullWidth}
                disabled={loading}
              >
                {loading ? 'Вхід...' : 'Увійти'}
              </Button>
            </form>

            <div className={styles.footer}>
              <p className={styles.subtitle}>
                Немає облікового запису?{' '}
                <Link href="/auth/register" className={styles.link}>
                  Зареєструватися
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}