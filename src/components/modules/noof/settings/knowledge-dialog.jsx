'use client'

// Add knowledge — Dialog 512 (AR C 1022:3984 · EN 1025:14683; WAVE8_MAP §9.9, §10, §14.20, §15). Opened by the page
// action «أضف معلومة» and by «عدّل» on every item (edit mode: «عدّل المعلومة» + «احفظ التعديل» with the item's values).
// Fields: السؤال Input · القسم Select · الجواب بالعربي Textarea (RTL in both UIs) · الجواب بالإنجليزي Textarea (LTR).
// Add: blank with Figma's values as placeholders. Footer Outline «إلغاء» + Primary «احفظ المعلومة» (AR primary
// rightmost, EN last). Save → saveKnowledge (KN-0149…, role noof.knowledge) → toast «انضافت المعلومة · نوف تستخدمها
// الحين» → stays on Settings. No audit (§12.9). Escape / ✕ close.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { KNOWLEDGE_CATEGORIES, knowledgeError, saveKnowledge } from '@/lib/domain/noof-settings'
import { notify } from '@/components/nabdi/notify'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useNoofSettingsText } from './text'

const blank = { question: '', category: '', answerAr: '', answerEn: '' }
const fromItem = (item, pick) => ({ question: pick(item.question), category: item.category, answerAr: item.answer?.ar ?? '', answerEn: item.answer?.en ?? '' })

/** open: { item } (item null = add) or null. onOpenChange(false) closes. */
export function KnowledgeDialog({ open, item, onOpenChange }) {
  const t = useTranslations('noof.settings.dialog')
  const tt = useTranslations('noof.settings.toast')
  const tc = useTranslations('noof.categories')
  const x = useNoofSettingsText()
  const uid = React.useId()
  const editing = Boolean(item)
  const [form, setForm] = React.useState(blank)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(item ? fromItem(item, x.pick) : blank)
      setTried(false)
    }
  }

  const error = knowledgeError(form)
  const show = (k) => tried && error === k
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const close = () => onOpenChange(false)

  const save = () => {
    setTried(true)
    if (error) {
      document.getElementById(`${uid}-${error}`)?.focus?.()
      return
    }
    const res = saveKnowledge({ ...form, id: item?.id, locale: x.locale })
    close()
    if (!res) return notify.error(tt('error'))
    notify.success(res.created ? tt('knowledgeTitle') : tt('knowledgeEditTitle'), { description: tt('knowledgeBody') })
  }

  const categories = KNOWLEDGE_CATEGORIES.map((k) => ({ value: k, label: tc(k) }))
  const err = (k) => (show(k) ? <FieldError>{t(`errors.${k}`)}</FieldError> : null)

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && close()}>
      <ResponsiveDialogContent size="default" data-testid="knowledge-dialog" data-mode={editing ? 'edit' : 'add'}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{editing ? t('editTitle') : t('addTitle')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <Field data-invalid={show('question') || undefined}>
            <FieldLabel htmlFor={`${uid}-question`}>{t('question')}</FieldLabel>
            <Input
              id={`${uid}-question`}
              data-testid="knowledge-question"
              value={form.question}
              onChange={set('question')}
              placeholder={t('questionPlaceholder')}
              aria-invalid={show('question') || undefined}
            />
            {err('question')}
          </Field>
          <Field data-invalid={show('category') || undefined}>
            <FieldLabel htmlFor={`${uid}-category`}>{t('category')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-category`}
              value={form.category}
              onValueChange={set('category')}
              options={categories}
              placeholder={t('categoryPlaceholder')}
              title={t('category')}
              invalid={show('category')}
              className="w-full"
            />
            {err('category')}
          </Field>
          <Field data-invalid={show('answerAr') || undefined}>
            <FieldLabel htmlFor={`${uid}-answerAr`}>{t('answerAr')}</FieldLabel>
            <Textarea
              id={`${uid}-answerAr`}
              data-testid="knowledge-answer-ar"
              dir="rtl"
              lang="ar"
              value={form.answerAr}
              onChange={set('answerAr')}
              placeholder={t('answerArPlaceholder')}
              aria-invalid={show('answerAr') || undefined}
              className="min-h-24"
            />
            {err('answerAr')}
          </Field>
          <Field data-invalid={show('answerEn') || undefined}>
            <FieldLabel htmlFor={`${uid}-answerEn`}>{t('answerEn')}</FieldLabel>
            <Textarea
              id={`${uid}-answerEn`}
              data-testid="knowledge-answer-en"
              dir="ltr"
              lang="en"
              value={form.answerEn}
              onChange={set('answerEn')}
              placeholder={t('answerEnPlaceholder')}
              aria-invalid={show('answerEn') || undefined}
              className="min-h-24"
            />
            {err('answerEn')}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={close}>
            {t('cancel')}
          </Button>
          <Button onClick={save} data-testid="knowledge-save">
            {editing ? t('saveEdit') : t('save')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
