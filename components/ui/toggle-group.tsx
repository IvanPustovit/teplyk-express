"use client"

import * as React from "react"
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group"
import groupStyles from './toggle-group.module.css'
import toggleStyles from './toggle.module.css'

type ToggleVariant = 'default' | 'outline'
type ToggleSize = 'default' | 'sm' | 'lg'

const ToggleGroupContext = React.createContext<{
  size?: ToggleSize
  variant?: ToggleVariant
}>({
  size: 'default',
  variant: 'default',
})

const ToggleGroup = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> & {
    variant?: ToggleVariant
    size?: ToggleSize
  }
>(({ className = '', variant, size, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={`${groupStyles.group} ${className}`.trim()}
    {...props}
  >
    <ToggleGroupContext.Provider value={{ variant, size }}>
      {children}
    </ToggleGroupContext.Provider>
  </ToggleGroupPrimitive.Root>
))

ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName

const ToggleGroupItem = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> & {
    variant?: ToggleVariant
    size?: ToggleSize
  }
>(({ className = '', children, variant, size, ...props }, ref) => {
  const context = React.useContext(ToggleGroupContext)

  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      className={[
        toggleStyles.toggle,
        (context.variant || variant) === 'outline' ? toggleStyles.variantOutline : toggleStyles.variantDefault,
        (context.size || size) === 'sm' ? toggleStyles.sizeSm : (context.size || size) === 'lg' ? toggleStyles.sizeLg : toggleStyles.sizeDefault,
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  )
})

ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName

export { ToggleGroup, ToggleGroupItem }
