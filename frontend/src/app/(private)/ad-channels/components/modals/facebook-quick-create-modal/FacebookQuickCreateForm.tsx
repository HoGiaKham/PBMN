'use client'

import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { createQuickAds } from '@/features/marketing/facebook-ad/services/facebook-ad.service'
import FacebookQuickCreateAd from './FacebookQuickCreateAd'
import FacebookQuickCreateAdset from './FacebookQuickCreateAdset'
import FacebookQuickCreateCampaign from './FacebookQuickCreateCampaign'
import { QuickAdsProvider, useQuickAds } from './quick-ads.context'

type StepKey = 'campaign' | 'adset' | 'ad'

const STEPS: { key: StepKey; label: string }[] = [
  { key: 'campaign', label: 'Chiến dịch' },
  { key: 'adset', label: 'Nhóm quảng cáo' },
  { key: 'ad', label: 'Quảng cáo' },
]

function Inner() {
  const [step, setStep] = useState<StepKey>('campaign')
  const [submitting, setSubmitting] = useState(false)

  const { form } = useQuickAds()

  const canNext = useMemo(() => {
    if (!form) return false
    if (step === 'campaign') return !!form.campaignName.trim() && !!form.campaignObjective
    if (step === 'adset') return !!form.adsetName.trim() && Number(form.adsetDailyBudget) > 0
    return true
  }, [form, step])

  const onNext = () => {
    const i = STEPS.findIndex((s) => s.key === step)
    if (i < STEPS.length - 1) setStep(STEPS[i + 1].key)
  }
  const onPrev = () => {
    const i = STEPS.findIndex((s) => s.key === step)
    if (i > 0) setStep(STEPS[i - 1].key)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form || submitting) return
    setSubmitting(true)
    try {
      const res = await createQuickAds(form)
      console.log('QuickAds result:', res)
      alert('Tạo nhanh thành công!')
    } catch (err: any) {
      console.error(err)
      alert(err?.message ?? 'Lỗi tạo quảng cáo.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="m-4 flex gap-4">
      {/* Stepper */}
      <nav className="w-[300px] border border-line p-4 rounded-md h-full">
        <p className="mb-5 font-semibold text-slate-700">Tạo quảng cáo nhanh</p>
        <ol className="relative flex flex-col gap-6">
          {STEPS.map((s, idx) => {
            const active = step === s.key
            const currentIndex = STEPS.findIndex((x) => x.key === step)
            const done = currentIndex > idx
            const isLast = idx === STEPS.length - 1

            return (
              <li key={s.key} className="relative">
                {!isLast && (
                  <span
                    className={clsx(
                      'pointer-events-none absolute left-[22px] top-[44px] h-6 w-[2px] -translate-x-1/2',
                      done ? 'bg-green-800' : 'bg-gray-300/70',
                    )}
                    aria-hidden
                  />
                )}

                <button
                  onClick={() => setStep(s.key)}
                  disabled={!canNext || submitting}
                  aria-current={active ? 'step' : undefined}
                  aria-disabled={!canNext || submitting}
                  className={clsx(
                    'w-full group flex items-center gap-3 rounded-full pr-2 transition',
                    active ? 'bg-primary-bg' : 'hover:bg-gray-50',
                  )}
                >
                  <div
                    className={clsx(
                      'select-none flex h-[44px] w-[44px] shrink-0 leading-none items-center justify-center rounded-full text-base font-bold transition',
                      active && 'bg-primary text-white',
                      !active && !done && 'bg-zinc-100 text-zinc-600',
                      done && 'bg-green-800 text-white',
                    )}
                  >
                    {idx + 1}
                  </div>

                  <span
                    className={clsx(
                      'select-none text-[0.95rem] font-semibold leading-none',
                      active ? 'text-primary' : 'text-slate-700',
                    )}
                  >
                    {s.label}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Body */}
      <form onSubmit={submit} className="flex-1">
        {/* Actions */}
        <div onSubmit={submit} className="flex items-center justify-between bg-gray-100 mb-4 px-3 py-2 rounded-df">
          <div className="flex-1 font-bold text-[0.95rem]">
            {STEPS.find((v) => v.key === step)?.label}
          </div>
          <div className="min-w-max gap-2 flex items-center justify-between">
            <button
              type="button"
              onClick={onPrev}
              disabled={step === 'campaign' || submitting}
              className={clsx(
                'rounded border border-line px-4 py-2 text-sm',
                step === 'campaign' || submitting
                  ? 'cursor-not-allowed opacity-70'
                  : 'hover:bg-zinc-50',
              )}
            >
              Quay lại
            </button>

            <button
              type="button"
              hidden={step === 'ad'}
              onClick={(e) => {
                e.preventDefault()
                onNext()
              }}
              disabled={!canNext || submitting}
              className={clsx(
                'rounded px-4 py-2 text-sm font-medium text-white',
                !canNext || submitting ? 'bg-zinc-400' : 'bg-primary hover:bg-primary-hover',
              )}
            >
              Tiếp tục
            </button>

            <button
              type="submit"
              hidden={step !== 'ad'}
              disabled={submitting || !form?.adName?.trim()}
              className={clsx(
                'rounded px-4 py-2 text-sm font-medium text-white transition',
                submitting ? 'bg-green-700' : 'bg-green-800 hover:bg-green-700',
              )}
            >
              {submitting ? 'Đang tạo...' : 'Hoàn tất'}
            </button>
          </div>
        </div>

        {!form ? (
          <div className="p-6 text-sm text-zinc-500">
            Chọn tài khoản quảng cáo trước để bắt đầu.
          </div>
        ) : (
          <div className="rounded-md pb-20">
            <div hidden={step !== 'campaign'}>
              <FacebookQuickCreateCampaign />
            </div>

            <div hidden={step !== 'adset'}>
              <FacebookQuickCreateAdset />
            </div>

            <div hidden={step !== 'ad'}>
              <FacebookQuickCreateAd />
            </div>
          </div>
        )}
      </form>
    </main>
  )
}

export default function FacebookQuickCreateForm() {
  return (
    <QuickAdsProvider>
      <Inner />
    </QuickAdsProvider>
  )
}
