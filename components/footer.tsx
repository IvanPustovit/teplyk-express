import Link from "next/link"
import { Truck, Facebook, Instagram, Send } from "lucide-react"
import styles from './footer.module.css'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.grid}>
          {/* Company Info */}
          <div>
            <h3 className={styles.h3}>
              <Truck className={styles.brandIcon} />
              Теплик Delivery
            </h3>
            <p className={styles.textMuted}>
              Швидка та надійна доставка товарів і послуг по всій території Теплицької ОТГ.
            </p>
            <div className={styles.social}>
              <a href="#" className={styles.socialLink}>
                <Facebook className={styles.icon} />
              </a>
              <a href="#" className={styles.socialLink}>
                <Instagram className={styles.icon} />
              </a>
              <a href="#" className={styles.socialLink}>
                <Send className={styles.icon} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className={styles.h4}>Швидкі посилання</h4>
            <ul className={styles.list}>
              <li>
                <Link href="/">
                  <span className={styles.link}>Головна</span>
                </Link>
              </li>
              <li>
                <Link href="/catalog">
                  <span className={styles.link}>Каталог</span>
                </Link>
              </li>
              <li>
                <Link href="/partners">
                  <span className={styles.link}>Партнери</span>
                </Link>
              </li>
              <li>
                <Link href="/contacts">
                  <span className={styles.link}>Контакти</span>
                </Link>
              </li>
              <li>
                <a href="#" className={styles.link}>
                  Про нас
                </a>
              </li>
            </ul>
          </div>

          {/* For Partners */}
          <div>
            <h4 className={styles.h4}>Для партнерів</h4>
            <ul className={styles.list}>
              <li>
                <Link href="/become-partner">
                  <span className={styles.link}>Стати партнером</span>
                </Link>
              </li>
              <li>
                <Link href="/partner-terms">
                  <span className={styles.link}>Умови співпраці</span>
                </Link>
              </li>
              <li>
                <Link href="/partner/login">
                  <span className={styles.link}>Кабінет партнера</span>
                </Link>
              </li>
              <li>
                <a href="#" className={styles.link}>
                  Техпідтримка
                </a>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className={styles.h4}>Підтримка</h4>
            <ul className={styles.list}>
              <li className={styles.supportItem}>+380 XX XXX XX XX</li>
              <li className={styles.supportItem}>info@teplytsia-delivery.ua</li>
              <li>
                <a href="#" className={styles.link}>
                  FAQ
                </a>
              </li>
              <li>
                <a href="#" className={styles.link}>
                  Умови використання
                </a>
              </li>
              <li>
                <a href="#" className={styles.link}>
                  Політика конфіденційності
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.divider}>
          <p className={styles.copyright}> 2024 Теплик Delivery. Всі права захищені.</p>
          <p className={styles.sub}>Розроблено для Теплицької об'єднаної територіальної громади</p>
        </div>
      </div>
    </footer>
  )
}