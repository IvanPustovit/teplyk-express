import './globals.css'
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import { Header } from '../components/header'
import { Footer } from '../components/footer'
import { Toaster } from '../components/ui/toaster'
import NavigationOverlayProvider from '@/components/providers/navigation-overlay-provider'
import styles from './layout.module.css'

const inter = Inter({ subsets: ['latin', 'cyrillic'] })

export const metadata = {
  title: 'Теплик Delivery - Платформа доставки по Теплицькій ОТГ',
  description: 'Швидка та надійна доставка товарів і послуг по всій території Теплицької об\'єднаної територіальної громади',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="uk" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <div className={styles.container}>
            <Header />
            <main className={styles.main}>
              {children}
            </main>
            <Footer />
          </div>
          <Toaster />
          <NavigationOverlayProvider />
        </Providers>
      </body>
    </html>
  )
}