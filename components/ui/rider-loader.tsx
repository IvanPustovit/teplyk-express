import React from 'react'
import styles from './rider-loader.module.css'

export default function RiderLoader({ label = 'Завантаження...' }: { label?: string }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.scene}>
        <div className={styles.road} />
        <div className={styles.dashes} />
        <div className={styles.rider}>
          <svg width="80" height="48" viewBox="0 0 80 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* wheels */}
            <circle className={styles.wheel} cx="18" cy="36" r="9" stroke="#111827" strokeWidth="3" />
            <circle className={styles.wheel} cx="60" cy="36" r="9" stroke="#111827" strokeWidth="3" />
            {/* bike frame */}
            <path d="M20 36 L34 22 L46 28 L60 36" stroke="#ef4444" strokeWidth="3" fill="none" />
            <circle cx="34" cy="22" r="3" fill="#ef4444" />
            {/* handlebar */}
            <path d="M46 28 L54 20" stroke="#111827" strokeWidth="3" />
            {/* rider */}
            <circle cx="40" cy="14" r="5" fill="#111827" />
            <path d="M38 18 L34 24 L42 28" stroke="#111827" strokeWidth="3" fill="none" />
          </svg>
        </div>
      </div>
      {label && <div className={styles.label}>{label}</div>}
    </div>
  )
}
