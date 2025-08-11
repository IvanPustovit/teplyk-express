// Minimal toast shim - replace with your toast library if desired
type ToastLib = {
  success: (title?: string, opts?: { description?: string }) => void
  error: (title?: string, opts?: { description?: string }) => void
}
const sonnerToast: ToastLib = {
  success: () => {},
  error: () => {},
}

interface ToastProps {
  title?: string
  description?: string
  variant?: 'default' | 'destructive'
}

export function useToast() {
  const toast = ({ title, description, variant = 'default' }: ToastProps) => {
    if (variant === 'destructive') {
      sonnerToast.error(title, {
        description,
      })
    } else {
      sonnerToast.success(title, {
        description,
      })
    }
  }

  return { toast }
}