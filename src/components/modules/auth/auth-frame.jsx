'use client'

// Auth layout (Figma A 2:2, WAVE2_MAP §1.0), no shell.
//   ≥1024: Brand panel 520 on the logical end side (left in AR 9:4375, right in EN 11:7273): bg-primary, padding 56, the Nabdi logo
//          (on dark, 120×49), title, text, 3 points with Iconsax icons, footer at the bottom. Form side: padding 64/40,
//          top bar = Language Switch at the end edge (as drawn: left in AR), Body 480 centred.
//   768:   no Brand panel; the top bar holds the Nabdi logo (on light, 104×42) at the start and the switch at the end;
//          Body 600.
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { LanguageSwitch } from '@/components/nabdi/language-switch'
import { withBase } from '@/lib/demo'

const POINTS = [
  ['twoStep', 'shield-tick'],
  ['roles', 'security-user'],
  ['audit', 'document-text'],
]

function BrandPanel() {
  const t = useTranslations('auth.brand')
  return (
    <aside
      data-slot="auth-brand"
      className="sticky top-0 hidden h-svh w-[520px] shrink-0 flex-col justify-between overflow-y-auto bg-primary p-14 text-primary-foreground lg:flex"
    >
      <div className="flex flex-col gap-8">
        <Image src={withBase('/brand/nabdi-logo-mark-on-dark.svg')} alt={t('logo')} width={120} height={49} unoptimized priority />
        <div className="flex flex-col gap-4">
          <p className="type-h1">{t('title')}</p>
          <p className="type-body-lg">{t('text')}</p>
        </div>
        <ul className="flex flex-col gap-4">
          {POINTS.map(([key, icon]) => (
            <li key={key} className="flex items-center gap-3 type-body">
              <Icon name={icon} size={20} />
              {t(`points.${key}`)}
            </li>
          ))}
        </ul>
      </div>
      <p className="type-caption">{t('footer')}</p>
    </aside>
  )
}

export function AuthFrame({ children }) {
  const t = useTranslations('auth.brand')
  return (
    <div data-slot="auth-frame" className="flex min-h-svh bg-background">
      <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-10 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Image
            src={withBase('/brand/nabdi-logo-mark-on-light.svg')}
            alt={t('logo')}
            width={104}
            height={42}
            unoptimized
            className="lg:hidden"
          />
          <LanguageSwitch className="ms-auto" />
        </div>
        <main className="flex flex-1 items-center justify-center pb-6">
          <div className="flex w-full max-w-[600px] flex-col gap-6 lg:max-w-[480px]">{children}</div>
        </main>
      </div>
      <BrandPanel />
    </div>
  )
}
