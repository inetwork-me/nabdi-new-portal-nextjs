'use client'

// Catalogue dialogs (B 1032:5397; WAVE6_MAP §9.8, §10.7, §15 Catalogue):
//   MergeItemsDialog  Dialog 512 (1032:6369 / EN 1036:21206): «ادمج 3 منتجات مكررة» · «نفس الباركود ‪6281100294417‬…» ·
//                     Radio Choice Rows (item · id / supplier · price; default the group's main item CT-1180) · Info alert
//                     · «إلغاء» + Primary «ادمجها» → mergeItems (write + audit) → toast 10.7 «دمجنا 3 منتجات · تحت قفازات
//                     نيتريل M». Roles without supply.catalogue open it read-only: the primary is disabled with the tooltip.
//   AddItemDialog     «أضف منتج للكتالوج» (not wired in Figma; new, DS parts only): name AR / EN (Input), category (Select),
//                     barcode (Input, LTR digits), unit (Select) + Info alert «ينحفظ في سجل التدقيق باسمك.» → «أضفه» →
//                     addCatalogueItem (write + audit) → toast «أضفنا المنتج للكتالوج · ‏CT-3413 · انحفظ في سجل التدقيق».
// Footers: [Outline, Primary] in reading order (the DS footer puts the primary rightmost in Arabic).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { getState } from '@/lib/store/store'
import { useStore } from '@/lib/store/use-store'
import { duplicateGroups } from '@/lib/domain/supply'
import { CATEGORIES, UNITS, addCatalogueItem, addItemErrors, cleanBarcode, defaultKeep, mergeItems } from '@/lib/domain/supply-catalogue'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import { RoleBlocked } from '@/components/portal/compositions/flow'
import { useSupplyAccess, useSupplyText } from '../shared'

/** Reset a form each time the dialog opens (render-time, no effect). */
function useOpenReset(open, init) {
  const [form, setForm] = React.useState(init)
  const [tried, setTried] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(init())
      setTried(false)
    }
  }
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  return { form, set, tried, setTried }
}

function Primary({ allowed, reason, label, onClick, testId }) {
  if (allowed)
    return (
      <Button onClick={onClick} data-testid={testId} data-tour="dialog-confirm">
        {label}
      </Button>
    )
  return (
    <RoleBlocked reason={reason} label={label} tour="dialog-confirm">
      <Button disabled tabIndex={-1} aria-hidden="true">
        {label}
      </Button>
    </RoleBlocked>
  )
}

/* ------------------------------------------------------------------ merge */

/** barcode: the duplicate group to merge (null = closed). */
export function MergeItemsDialog({ barcode, open, onOpenChange, onMerged }) {
  const t = useTranslations('supply.catalogue.merge')
  const x = useSupplyText()
  const uid = React.useId()
  const access = useSupplyAccess()
  const state = useStore()
  const group = React.useMemo(() => duplicateGroups(state).find((g) => g.barcode === barcode) ?? null, [state, barcode])
  const [keep, setKeep] = React.useState(null)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setKeep(defaultKeep(group))
  }
  // Keep the last group on screen while the dialog animates out after the merge.
  const [last, setLast] = React.useState(group)
  if (group && group !== last) setLast(group)
  const g = group ?? last
  if (!g) return null
  const suppliers = state.data.suppliers ?? []
  const supplierName = (id) => x.short(suppliers.find((s) => s.id === id))
  const n = g.items.length
  const confirm = () => {
    const res = mergeItems({ barcode: g.barcode, keepId: keep ?? defaultKeep(g) })
    if (!res) return notify.error(t('error'))
    onOpenChange(false)
    notify.success(t('toast', { n: res.count }), { description: t('toastBody', { name: x.pick(res.item.name) }) })
    onMerged?.(res)
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="merge-items-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { n })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { barcode: g.barcode })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <RadioGroup value={keep ?? ''} onValueChange={setKeep} aria-label={t('keep')} className="gap-3">
            {g.items.map((c) => (
              <ChoiceRow
                key={c.id}
                id={`${uid}-${c.id}`}
                control="radio"
                value={c.id}
                label={t('option', { name: x.pick(c.name), id: c.id })}
                description={t('optionDesc', { supplier: supplierName(c.supplierIds?.[0]), price: x.money(c.price) })}
                className="min-h-11"
              />
            ))}
          </RadioGroup>
          <Alert variant="info">
            <AlertDescription>{t('info', { n })}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Primary allowed={access.allowed('supply.catalogue')} reason={access.reason('supply.catalogue')} label={t('confirm')} onClick={confirm} testId="merge-items-submit" />
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ------------------------------------------------------------------ add item */

const EMPTY = { nameAr: '', nameEn: '', category: '', barcode: '', unit: '' }

export function AddItemDialog({ open, onOpenChange, onAdded }) {
  const t = useTranslations('supply.catalogue.add')
  const x = useSupplyText()
  const uid = React.useId()
  const access = useSupplyAccess()
  const { form, set, tried, setTried } = useOpenReset(open, () => EMPTY)
  const catalogue = useStore((s) => s.data.catalogue)
  const errors = React.useMemo(() => addItemErrors({ data: { catalogue } }, form), [catalogue, form])
  const msg = (k) => {
    if (!tried || !errors[k]) return null
    if (k === 'barcode') return t(`errors.barcode.${errors.barcode}`, { id: errors.takenBy ?? '' })
    return t(`errors.${k}`)
  }
  const categories = CATEGORIES.map((k) => ({ value: k, label: x.category(k) }))
  const units = UNITS.map((k) => ({ value: k, label: t(`units.${k}`) }))
  const submit = () => {
    setTried(true)
    if (Object.keys(addItemErrors(getState(), form)).length) return
    const res = addCatalogueItem(form)
    if (!res) return notify.error(t('error'))
    onOpenChange(false)
    notify.success(t('toast'), { description: t('toastBody', { id: res.id }) })
    onAdded?.(res)
  }
  const field = (k, control, hint) => (
    <Field data-invalid={Boolean(msg(k)) || undefined}>
      <FieldLabel htmlFor={`${uid}-${k}`}>{t(k)}</FieldLabel>
      {control}
      {hint && <FieldDescription id={`${uid}-${k}-hint`}>{hint}</FieldDescription>}
      {msg(k) && <FieldError>{msg(k)}</FieldError>}
    </Field>
  )
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default" data-testid="add-catalogue-item-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field('nameAr', <Input id={`${uid}-nameAr`} dir="rtl" value={form.nameAr} onChange={set('nameAr')} placeholder={t('nameArPlaceholder')} aria-invalid={Boolean(msg('nameAr')) || undefined} />)}
            {field('nameEn', <Input id={`${uid}-nameEn`} dir="ltr" value={form.nameEn} onChange={set('nameEn')} placeholder={t('nameEnPlaceholder')} aria-invalid={Boolean(msg('nameEn')) || undefined} />)}
            {field('category', <ResponsiveSelect id={`${uid}-category`} value={form.category || undefined} onValueChange={set('category')} options={categories} placeholder={t('categoryPlaceholder')} title={t('category')} invalid={Boolean(msg('category'))} />)}
            {field('unit', <ResponsiveSelect id={`${uid}-unit`} value={form.unit || undefined} onValueChange={set('unit')} options={units} placeholder={t('unitPlaceholder')} title={t('unit')} invalid={Boolean(msg('unit'))} />)}
          </div>
          {field(
            'barcode',
            <Input
              id={`${uid}-barcode`}
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              value={form.barcode}
              onChange={(e) => set('barcode')(cleanBarcode(e.target.value).slice(0, 13))}
              aria-invalid={Boolean(msg('barcode')) || undefined}
              aria-describedby={`${uid}-barcode-hint`}
              className="text-start tabular-nums"
            />,
            t('barcodeHint'),
          )}
          <Alert variant="info">
            <AlertDescription>{t('info')}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Primary allowed={access.allowed('supply.catalogue')} reason={access.reason('supply.catalogue')} label={t('confirm')} onClick={submit} testId="add-catalogue-item-submit" />
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
