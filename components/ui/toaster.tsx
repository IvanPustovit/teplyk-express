import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  // This app uses a simple `useToast()` without queue/rendering state.
  // Keep a mounted provider and viewport so programmatic toasts can render.
  useToast()
  return (
    <ToastProvider>
      <ToastViewport />
    </ToastProvider>
  )
}
