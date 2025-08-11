"use client"

import React from 'react'
import { usePathname } from 'next/navigation'
import PageOverlay from '@/components/ui/page-overlay'

export default function NavigationOverlayProvider() {
  const pathname = usePathname()
  const [visible, setVisible] = React.useState(false)
  const lastPathRef = React.useRef(pathname)

  // Hide overlay when path actually changed
  React.useEffect(() => {
    if (lastPathRef.current !== pathname) {
      lastPathRef.current = pathname
      // small delay to avoid flicker if page is instant
      const t = setTimeout(() => setVisible(false), 150)
      return () => clearTimeout(t)
    }
  }, [pathname])

  // Start overlay early on link clicks
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // Ignore modified clicks
      if (e.defaultPrevented || (e as any).metaKey || (e as any).ctrlKey || (e as any).shiftKey || (e as any).altKey) return
      // Find anchor in path
      const path = e.composedPath ? e.composedPath() : []
      const anchor = (path.find((el) => el instanceof HTMLAnchorElement) as HTMLAnchorElement) || undefined
      if (!anchor) return
      // Only same-origin navigations without target
      const url = anchor.getAttribute('href') || ''
      const target = anchor.getAttribute('target')
      if (!url || url.startsWith('#') || target === '_blank') return
      try {
        const to = new URL(url, window.location.href)
        const isSameOrigin = to.origin === window.location.origin
        if (!isSameOrigin) return
        // If it's current path, ignore
        if (to.pathname === window.location.pathname && to.search === window.location.search && to.hash === '') return
        // If anchor has rel="external" or download, ignore
        const rel = anchor.getAttribute('rel') || ''
        if (anchor.hasAttribute('download') || /external/i.test(rel)) return
        setVisible(true)
      } catch (_) {
        // ignore invalid URL
      }
    }
    window.addEventListener('click', onClick, true) // capture for earliest response
    return () => window.removeEventListener('click', onClick, true)
  }, [])

  // Safety auto-hide in case of unexpected navigation behavior
  React.useEffect(() => {
    if (!visible) return
    const safety = setTimeout(() => setVisible(false), 8000)
    return () => clearTimeout(safety)
  }, [visible])

  return <PageOverlay visible={visible} label="Переходимо..." />
}
