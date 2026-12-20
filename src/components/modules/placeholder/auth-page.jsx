'use client'

// Wave 1 auth placeholders (sign in · verify code · forgot password; designed in A 2:2, built in Wave 2): no shell,
// a centred Card with «نبنيها في الموجة 2» and one Primary «ادخل للتجربة» that signs the demo in and goes to `?next=`
// (a same-site path) or the Dashboard.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/i18n/navigation'
import { signIn } from '@/lib/store/actions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'

const AUTH_WAVE = 2

/** ?next= → a locale-less in-app path, or '/'. Only same-site paths ("/x", never "//x" or a URL). */
export function safeNext(next) {
  if (!next || typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//')) return '/'
  const path = next.replace(/^\/(ar|en)(?=\/|$|\?)/, '')
  return path === '' ? '/' : path.startsWith('/') ? path : `/${path}`
}

function EnterButton() {
  const t = useTranslations('pages.auth')
  const router = useRouter()
  const params = useSearchParams()
  const enter = () => {
    signIn()
    router.replace(safeNext(params.get('next')))
  }
  return (
    <Button onClick={enter} className="max-md:h-11" data-tour="auth-enter">
      {t('enter')}
    </Button>
  )
}

/** page: 'signIn' | 'verify' | 'forgot' */
export function AuthPlaceholder({ page }) {
  const t = useTranslations('pages')
  return (
    <Card data-slot="auth-placeholder" className="w-full max-w-md items-center py-10">
      <Empty
        icon="shield-tick"
        title={t(`auth.${page}`)}
        description={t('wave', { n: AUTH_WAVE })}
        action={
          <React.Suspense fallback={<Button disabled>{t('auth.enter')}</Button>}>
            <EnterButton />
          </React.Suspense>
        }
      />
    </Card>
  )
}
