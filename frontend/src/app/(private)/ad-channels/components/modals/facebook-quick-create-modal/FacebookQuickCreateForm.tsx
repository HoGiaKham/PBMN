'use client'

import { BidStrategy, BillingEvent, CampaignObjective } from '@/features/facebook/types'
import { QuickAdsDto } from '@/features/marketing/facebook-ad/dto'
import { createQuickAds } from '@/features/marketing/facebook-ad/services/facebook-ad.service'
import clsx from 'clsx'
import { useEffect, useMemo, useState } from 'react'
import { useAdChannels } from '../../../provider.ad-channels'
import FacebookQuickCreateAd from './FacebookQuickCreateAd'
import FacebookQuickCreateAdset from './FacebookQuickCreateAdset'
import FacebookQuickCreateCampaign from './FacebookQuickCreateCampaign'
import { useAllowedChannelsQuery } from '@/hooks/queries/useChannelsQuery'
import { formatDate } from '@/lib/server'
import { AllowedChannelDto } from '@/features/channel/dto/allowed-channel.dto'
import { CheckCheck, CircleCheckBig } from 'lucide-react'

type StepKey = 'campaign' | 'adset' | 'ad'

const STEPS: { key: StepKey; label: string }[] = [
  { key: 'campaign', label: 'Chiến dịch' },
  { key: 'adset', label: 'Nhóm quảng cáo' },
  { key: 'ad', label: 'Quảng cáo' },
]

export default function FacebookQuickCreateForm() {
  const { selectedChannelId, selectedAccountId, accounts } = useAdChannels()
  const [step, setStep] = useState<StepKey>('campaign')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState<QuickAdsDto | null>(null)
  const { data } = useAllowedChannelsQuery({ accountId: selectedAccountId, adChannelId: selectedChannelId });
  const [selectedPage, setSelectedPage] = useState<AllowedChannelDto | null>(null)

  // Khởi tạo/đồng bộ form khi đổi account
  useEffect(() => {
    if (!selectedChannelId) {
      setForm(null)
      return
    }

    let index = -1;

    const account = accounts?.find((acc) => {
      index = acc.accountAdChannels.findIndex(aac => aac.adChannelId === selectedChannelId)
      return index != -1
    })

    const channel = account?.accountAdChannels[index]

    const adAccountId = channel?.adChannel?.adProviderId

    if (!adAccountId || !channel) {
      setForm(null)
      return
    }

    setForm((prev) => {
      // giữ lại dữ liệu người dùng nếu vẫn cùng account
      if (
        prev &&
        prev.internalAccountId === selectedChannelId &&
        prev.adAccountId === channel.adChannel.adProviderId
      )
        return prev

      const date = formatDate(new Date())

      return {
        internalAccountId: account?.id,
        internalAdChannelId: channel.adChannelId,
        adAccountId: channel.adChannel.adProviderId,
        campaign: {
          name: `Chiến dịch mới ${date}`,
          objective: CampaignObjective.OUTCOME_ENGAGEMENT,
        },
        adset: {
          name: `Nhóm quảng cáo mới ${date}`,
          billingEvent: BillingEvent.IMPRESSIONS,
          bidStrategy: BidStrategy.LOWEST_COST_WITHOUT_CAP,
          dailyBudget: 30000,
          geoCountries: ['VN'],
          ageMin: 18,
          ageMax: 35,
          genders: [1, 2],
        },
        ad: {
          name: `Quảng cáo mới ${date}`
        },
      }
    })
  }, [selectedChannelId, accounts])

  const setCampaign = (patch: Partial<QuickAdsDto['campaign']>) =>
    setForm((f) => (f ? { ...f, campaign: { ...f.campaign, ...patch } } : f))
  const setAdset = (patch: Partial<QuickAdsDto['adset']>) =>
    setForm((f) => (f ? { ...f, adset: { ...f.adset, ...patch } } : f))
  const setAd = (patch: Partial<QuickAdsDto['ad']>) =>
    setForm((f) => (f ? { ...f, ad: { ...f.ad, ...patch } } : f))

  // Validate theo bước
  const canNext = useMemo(() => {
    if (!form) return false
    if (step === 'campaign') {
      return !!form.campaign.name.trim() && !!form.campaign.objective
    }
    if (step === 'adset') {
      return !!form.adset.name.trim() && Number(form.adset.dailyBudget) > 0
    }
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
    <main className="m-4 rounded-df border border-line">
      {/* Stepper */}
      <nav className="px-4 pb-4 pt-5 flex">
        <ol className="flex-1 grid grid-cols-3">
          {STEPS.map((s, idx) => {
            const active = step === s.key
            const done = STEPS.findIndex((x) => x.key === step) > idx
            return (
              <li
                onClick={() => setStep(s.key)}
                key={s.key}
                className={clsx(
                  'relative flex items-center gap-3 rounded-s-full cursor-pointer',
                  active ? 'bg-primary-bg' : 'bg-gray-100',
                )}
              >
                <div className={clsx(
                  "absolute left-full top-0 w-[21px] h-[42px] z-1",
                  active ? 'bg-primary-bg' : 'bg-gray-100',
                )} />
                <div
                  className={clsx(
                    'select-none z-2 !outline-none flex h-[42px] w-[42px] items-center justify-center rounded-full shadow-lg text-base font-bold transition',
                    active && 'bg-primary text-white',
                    !active && !done && 'bg-white text-zinc-600',
                    done && 'bg-green-800 text-white',
                  )}
                >
                  {idx + 1}
                </div>
                <span
                  className={clsx(
                    'select-none text-[0.9rem] font-semibold leading-none',
                    active ? '!font-extrabold text-primary' : 'text-slate-700',
                  )}
                >
                  {s.label}
                </span>
              </li>
            )
          })}
        </ol>

        <div
          className={clsx(
            'bg-white text-primary select-none z-2 !outline-none flex h-[42px] w-[42px] items-center justify-center rounded-full shadow-lg text-base font-bold transition',
          )}
        >
          <CheckCheck size={20} />
        </div>
      </nav>

      {/* Body */}
      {!form ? (
        <div className="p-6 text-sm text-zinc-500">
          Chọn tài khoản quảng cáo trước để bắt đầu.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6 p-6">
          <div hidden={step !== 'campaign'}>
            <FacebookQuickCreateCampaign value={form.campaign} onChange={setCampaign} />
          </div>

          <div hidden={step !== 'adset'}>
            <FacebookQuickCreateAdset
              campaign={form.campaign}
              selectedPage={selectedPage}
              setSelectedPage={setSelectedPage}
              allowedChannels={data || []}
              value={form.adset}
              onChange={setAdset}
            />
          </div>

          <div hidden={step !== 'ad'}>
            <FacebookQuickCreateAd
              selectedPage={selectedPage}
              value={form.ad}
              onChange={setAd}
            />
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between border-t border-line pt-5">
            <button
              type="button"
              onClick={onPrev}
              disabled={step === 'campaign' || submitting}
              className={clsx(
                'rounded-df border border-line px-4 py-2 text-sm',
                step === 'campaign' || submitting ? 'cursor-not-allowed opacity-70' : 'hover:bg-zinc-50',
              )}
            >
              Quay lại
            </button>

            {/* Next (type=button) luôn tồn tại */}
            <button
              type="button"
              hidden={step === 'ad'}
              onClick={(e) => { e.preventDefault(); onNext(); }} // chặn default phòng hờ
              disabled={!canNext || submitting}
              className={clsx(
                'rounded-df px-4 py-2 text-sm font-medium text-white',
                !canNext || submitting ? 'bg-zinc-400' : 'bg-primary hover:bg-primary-hover',
              )}
            >
              Tiếp tục
            </button>

            {/* Submit (type=submit) luôn tồn tại */}
            <button
              type="submit"
              hidden={step !== 'ad'}
              disabled={submitting || form.ad.name.trim().length === 0}
              className={clsx(
                'rounded-df px-4 py-2 text-sm font-medium text-white transition',
                submitting ? 'bg-green-700' : 'bg-green-800 hover:bg-green-700',
              )}
            >
              {submitting ? 'Đang tạo...' : 'Hoàn tất'}
            </button>
          </div>
        </form>
      )}
    </main>
  )
}

export function Field({
  label,
  required,
  children,
  hint,
  error,
  className = '',
}: {
  label: string
  required?: boolean
  children: React.ReactNode
  hint?: string
  error?: string
  className?: string
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-zinc-800">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
      {hint && !error && (
        <p className="mt-1 text-xs text-zinc-500">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </label>
  )
}

