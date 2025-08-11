import { Skeleton } from '@/components/ui/skeleton'
import styles from './track.module.css'

export default function TrackLoading() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <Skeleton style={{ height: 28, width: 260, marginBottom: 8 }} />
          <Skeleton style={{ height: 16, width: 420 }} />
        </header>

        <div className={styles.form}>
          <div className={styles.row}>
            <div className={styles.field}>
              <Skeleton style={{ height: 14, width: 120, marginBottom: 6 }} />
              <Skeleton style={{ height: 38, width: 260, borderRadius: 8 }} />
            </div>
            <div className={styles.field}>
              <Skeleton style={{ height: 14, width: 160, marginBottom: 6 }} />
              <Skeleton style={{ height: 38, width: 260, borderRadius: 8 }} />
            </div>
            <div className={styles.actions}>
              <Skeleton style={{ height: 38, width: 140, borderRadius: 8 }} />
            </div>
          </div>
        </div>

        <div className={styles.result}>
          <div className={styles.grid}>
            <section className={styles.card}>
              <Skeleton style={{ height: 20, width: 160, marginBottom: 12 }} />
              <div className={styles.orderInfo}>
                <Skeleton style={{ height: 14, width: '40%', marginBottom: 8 }} />
                <Skeleton style={{ height: 14, width: '30%', marginBottom: 8 }} />
                <Skeleton style={{ height: 14, width: '50%' }} />
              </div>
            </section>
            <section className={styles.card}>
              <Skeleton style={{ height: 20, width: 180, marginBottom: 12 }} />
              <div>
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <Skeleton style={{ height: 10, width: 10, borderRadius: 999 }} />
                    <div style={{ display: 'grid', gap: 6, width: '100%' }}>
                      <Skeleton style={{ height: 14, width: '40%' }} />
                      <Skeleton style={{ height: 12, width: '30%' }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
