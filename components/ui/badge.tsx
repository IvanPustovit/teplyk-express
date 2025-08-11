import * as React from "react"
import styles from './badge.module.css'

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline'
}

function Badge({ className = '', variant = 'default', ...props }: BadgeProps) {
  const variantClass =
    variant === 'default' ? styles.variantDefault :
    variant === 'secondary' ? styles.variantSecondary :
    variant === 'destructive' ? styles.variantDestructive :
    styles.variantOutline

  return <div className={`${styles.root} ${variantClass} ${className}`} {...props} />
}

export { Badge }
