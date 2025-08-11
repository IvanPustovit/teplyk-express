'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import styles from './contacts.module.css'

export default function ContactsPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'sent'>('idle')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // For now, just open mail client. You can wire to an API later.
    const subject = encodeURIComponent('Запит з сайту Теплик Delivery')
    const body = encodeURIComponent(`Ім'я: ${name}\nEmail: ${email}\n\nПовідомлення:\n${message}`)
    window.location.href = `mailto:contact@teplichka.delivery?subject=${subject}&body=${body}`
    setStatus('sent')
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>Контакти</h1>
          <p className={styles.subtitle}>Ми завжди на зв'язку. Напишіть нам або зателефонуйте.</p>
        </header>

        <div className={styles.grid}>
          <section className={styles.infoCard}>
            <h2 className={styles.h2}>Контактна інформація</h2>
            <ul className={styles.infoList}>
              <li>
                <span className={styles.label}>Телефон:</span>
                <a href="tel:+380000000000" className={styles.link}>+380 00 000 00 00</a>
              </li>
              <li>
                <span className={styles.label}>Email:</span>
                <a href="mailto:contact@teplichka.delivery" className={styles.link}>contact@teplichka.delivery</a>
              </li>
              <li>
                <span className={styles.label}>Адреса:</span>
                <span>смт Теплиця, вул. Центральна, 1</span>
              </li>
              <li>
                <span className={styles.label}>Графік роботи:</span>
                <span>Пн-Нд: 9:00 — 21:00</span>
              </li>
            </ul>

            <div className={styles.mapWrap}>
              {/* Map placeholder. Replace src with a real map embed if needed. */}
              <iframe
                className={styles.map}
                title="map"
                src="https://maps.google.com/maps?q=Teplytsia&t=&z=13&ie=UTF8&iwloc=&output=embed"
              />
            </div>
          </section>

          <section className={styles.formCard}>
            <h2 className={styles.h2}>Напишіть нам</h2>
            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Ваше ім'я</label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Іван Іванов" />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Email</label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Повідомлення</label>
                <textarea
                  className={styles.textarea}
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Опишіть ваше питання або пропозицію"
                />
              </div>
              <div className={styles.actions}>
                <Button type="submit">Надіслати</Button>
                {status === 'sent' && <span className={styles.sentNote}>Дякуємо! Відкриється ваш поштовий клієнт для відправки листа.</span>}
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  )
}
