import React from 'react'
import RiderLoader from './rider-loader'

type Props = {
  visible: boolean
  label?: string
  children?: React.ReactNode
}

export default function PageOverlay({ visible, label = 'Завантаження...', children }: Props) {
  if (!visible) return null
  return (
    <div
      role="status"
      aria-busy
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(255,255,255,0.8)',
        backdropFilter: 'blur(1px)',
        display: 'grid',
        placeItems: 'center',
        pointerEvents: 'all',
      }}
    >
      {children ?? <RiderLoader label={label} />}
    </div>
  )
}
