import * as React from "react"
import * as TogglePrimitive from "@radix-ui/react-toggle"
import styles from './toggle.module.css'

const Toggle = React.forwardRef<
  React.ElementRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> & {
    variant?: 'default' | 'outline'
    size?: 'default' | 'sm' | 'lg'
  }
>(({ className = '', variant = 'default', size = 'default', ...props }, ref) => {
  const variantClass = variant === 'outline' ? styles.variantOutline : styles.variantDefault
  const sizeClass = size === 'sm' ? styles.sizeSm : size === 'lg' ? styles.sizeLg : styles.sizeDefault
  const classes = [styles.toggle, variantClass, sizeClass, className].filter(Boolean).join(' ')
  return (
    <TogglePrimitive.Root ref={ref} className={classes} {...props} />
  )
})

Toggle.displayName = TogglePrimitive.Root.displayName

export { Toggle }
