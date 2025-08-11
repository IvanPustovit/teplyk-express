import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import styles from './button.module.css'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

const variantClass: Record<NonNullable<ButtonProps['variant']>, string> = {
  default: styles.variantDefault,
  destructive: styles.variantDestructive,
  outline: styles.variantOutline,
  secondary: styles.variantSecondary,
  ghost: styles.variantGhost,
  link: styles.variantLink,
}

const sizeClass: Record<NonNullable<ButtonProps['size']>, string> = {
  default: styles.sizeDefault,
  sm: styles.sizeSm,
  lg: styles.sizeLg,
  icon: styles.sizeIcon,
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    const classes = [styles.button, variantClass[variant], sizeClass[size], className]
      .filter(Boolean)
      .join(' ')

    return <Comp className={classes} ref={ref} {...props} />
  }
)
Button.displayName = "Button"

export { Button }
