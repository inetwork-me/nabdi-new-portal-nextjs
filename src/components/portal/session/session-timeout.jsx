'use client'

// Session expiry (brief §5d, §6h; Figma A 9:7447 AR / 11:9343 EN): 30 minutes without pointer, keyboard or scroll
// activity → the Session expired DS Alert Dialog over the open page. Any activity resets the timer. Esc doesn't close
// it (Alert Dialog): the admin chooses. «ادخل من جديد» → sign out → /sign-in?next=<this page, locale-less path + query>; «اطلع» → sign out →
// /sign-in. `?idle=1` (dev/test) opens it at once and is stripped from the URL.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export const IDLE_MS = 30 * 60 * 1000
const CHECK_MS = 15 * 1000
const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart']

/** active: only count while signed in. onLeave(href): sign out and go there (ShellRoot). */
export function SessionTimeout({ active = true, onLeave }) {
  const t = useTranslations('session.expired')
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)
  const last = React.useRef(0)
  const openRef = React.useRef(false)
  React.useEffect(() => void (openRef.current = open), [open])

  // ?idle=1 → open now (strip it so a reload doesn't repeat it).
  React.useEffect(() => {
    if (new URL(window.location.href).searchParams.get('idle') !== '1') return
    // Strip + open together (a Strict Mode re-run must still find the param).
    const id = setTimeout(() => {
      const url = new URL(window.location.href)
      url.searchParams.delete('idle')
      window.history.replaceState(null, '', url.pathname + (url.searchParams.size ? `?${url.searchParams}` : '') + url.hash)
      setOpen(true)
    }, 0)
    return () => clearTimeout(id)
  }, [])

  React.useEffect(() => {
    if (!active) return
    last.current = Date.now()
    const touch = () => {
      if (!openRef.current) last.current = Date.now()
    }
    const check = () => {
      if (!openRef.current && Date.now() - last.current >= IDLE_MS) setOpen(true)
    }
    const opts = { passive: true, capture: true }
    ACTIVITY.forEach((e) => window.addEventListener(e, touch, opts))
    document.addEventListener('visibilitychange', check)
    const id = setInterval(check, CHECK_MS)
    return () => {
      ACTIVITY.forEach((e) => window.removeEventListener(e, touch, opts))
      document.removeEventListener('visibilitychange', check)
      clearInterval(id)
    }
  }, [active])

  const leave = (back) => {
    setOpen(false)
    const next = `${pathname}${window.location.search}`
    onLeave?.(back ? { pathname: '/sign-in', query: { next } } : '/sign-in')
  }

  return (
    <AlertDialog open={open}>
      <AlertDialogContent data-slot="session-expired">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('body')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => leave(false)}>{t('leave')}</AlertDialogCancel>
          <AlertDialogAction onClick={() => leave(true)}>{t('signInAgain')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
