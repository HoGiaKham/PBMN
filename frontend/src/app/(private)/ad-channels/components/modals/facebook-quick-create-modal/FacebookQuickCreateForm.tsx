'use client'

import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { createQuickAds } from '@/features/marketing/facebook-ad/services/facebook-ad.service'
import { QuickAdsDto } from '@/features/marketing/facebook-ad/dto'
import { useAdChannels } from '../../../provider.ad-channels'
import { CampaignObjective, OBJECTIVE_OPTIONS } from '@/features/facebook/types'

/** ---------------- Parent: orchestrate 3 steps ---------------- */
type StepKey = 'campaign' | 'adset' | 'ad'

const STEPS: { key: StepKey; label: string }[] = [
  { key: 'campaign', label: 'Chiến dịch' },
  { key: 'adset', label: 'Nhóm quảng cáo' },
  { key: 'ad', label: 'Quảng cáo' },
]

export default function FacebookQuickCreateForm() {
  const { selectedAccountId, accounts } = useAdChannels()
  const [step, setStep] = useState<StepKey>('campaign')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState<QuickAdsDto | null>(null)

  // Khởi tạo/đồng bộ form khi đổi account
  useEffect(() => {
    if (!selectedAccountId) {
      setForm(null)
      return
    }
    const account = accounts?.find((acc) => acc.id === selectedAccountId)
    const adAccountId = account?.accountAdChannels?.[0]?.adChannel?.adProviderId
    if (!adAccountId) {
      setForm(null)
      return
    }

    setForm((prev) => {
      // giữ lại dữ liệu người dùng nếu vẫn cùng account
      if (
        prev &&
        prev.internalAccountId === selectedAccountId &&
        prev.adAccountId === account.providerAccountId
      )
        return prev

      return {
        internalAccountId: selectedAccountId,
        adAccountId: adAccountId,
        campaign: {
          name: '',
          objective: CampaignObjective.OUTCOME_ENGAGEMENT,
        },
        adset: {
          name: '',
          dailyBudget: 0,
          geoCountries: ['VN'],
          ageMin: 18,
          ageMax: 35,
          genders: [1, 2],
        },
        ad: { name: '' },
      }
    })
  }, [selectedAccountId, accounts])

  // Setters an toàn khi form có thể null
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
    <main className="mx-auto max-w-3xl p-6 md:p-10">
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <header className="flex items-center justify-between border-b p-5">
          <div>
            <h1 className="text-lg font-semibold">Tạo nhanh quảng cáo</h1>
            <p className="text-sm text-zinc-500">Quy trình 3 bước đơn giản.</p>
          </div>
        </header>

        {/* Stepper */}
        <nav className="border-b px-6 pb-4 pt-5">
          <ol className="flex items-center gap-5">
            {STEPS.map((s, idx) => {
              const active = step === s.key
              const done = STEPS.findIndex((x) => x.key === step) > idx
              return (
                <li key={s.key} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(s.key)}
                    className={clsx(
                      'flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ring-1 transition',
                      active && 'bg-zinc-900 text-white ring-zinc-900',
                      !active && !done && 'bg-white text-zinc-600 ring-zinc-300',
                      done && 'bg-emerald-600 text-white ring-emerald-600',
                    )}
                  >
                    {idx + 1}
                  </button>
                  <span
                    className={clsx(
                      'text-sm',
                      active ? 'font-medium text-zinc-900' : 'text-zinc-500',
                    )}
                  >
                    {s.label}
                  </span>
                </li>
              )
            })}
          </ol>
        </nav>

        {/* Body */}
        {!form ? (
          <div className="p-6 text-sm text-zinc-500">
            Chọn tài khoản quảng cáo trước để bắt đầu.
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-6 p-6">
            {step === 'campaign' && (
              <CampaignStepForm value={form.campaign} onChange={setCampaign} />
            )}

            {step === 'adset' && <AdsetStepForm value={form.adset} onChange={setAdset} />}

            {step === 'ad' && <AdStepForm value={form.ad} onChange={setAd} />}

            {/* Footer actions */}
            <div className="flex items-center justify-between border-t pt-5">
              <button
                type="button"
                onClick={onPrev}
                disabled={step === 'campaign' || submitting}
                className={clsx(
                  'rounded-md border px-4 py-2 text-sm',
                  step === 'campaign' || submitting
                    ? 'cursor-not-allowed opacity-40'
                    : 'hover:bg-zinc-50',
                )}
              >
                Quay lại
              </button>

              {step !== 'ad' ? (
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!canNext || submitting}
                  className={clsx(
                    'rounded-md px-4 py-2 text-sm font-medium text-white',
                    !canNext || submitting ? 'bg-zinc-400' : 'bg-zinc-900 hover:bg-zinc-800',
                  )}
                >
                  Tiếp tục
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || form.ad.name.trim().length === 0}
                  className={clsx(
                    'rounded-md px-4 py-2 text-sm font-medium text-white',
                    submitting ? 'bg-emerald-400' : 'bg-emerald-600 hover:bg-emerald-500',
                  )}
                >
                  {submitting ? 'Đang tạo...' : 'Hoàn tất'}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </main>
  )
}

/** ---------------- Child: Campaign ---------------- */
function CampaignStepForm({
  value,
  onChange,
}: {
  value: QuickAdsDto['campaign']
  onChange: (patch: Partial<QuickAdsDto['campaign']>) => void
}) {
  return (
    <section className="space-y-5">
      <Field label="Tên chiến dịch" required>
        <input
          required
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </Field>

      <Field label="Mục tiêu (ODAX)">
        <select
          value={value.objective}
          onChange={(e) => onChange({ objective: e.target.value as CampaignObjective })}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
        >
          {OBJECTIVE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
    </section>
  )
}

/** ---------------- Child: Adset ---------------- */
function AdsetStepForm({
  value,
  onChange,
}: {
  value: QuickAdsDto['adset']
  onChange: (patch: Partial<QuickAdsDto['adset']>) => void
}) {
  return (
    <section className="space-y-5">
      <Field label="Tên nhóm quảng cáo" required>
        <input
          required
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </Field>

      <Field label="Ngân sách hàng ngày (VND)" required>
        <input
          required
          type="number"
          min={0}
          value={value.dailyBudget}
          onChange={(e) => onChange({ dailyBudget: Number(e.target.value) || 0 })}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </Field>

      <div className="grid gap-5 md:grid-cols-3">
        <Field label="Tuổi từ">
          <input
            type="number"
            min={13}
            value={value.ageMin ?? ''}
            onChange={(e) =>
              onChange({
                ageMin: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full rounded-lg border border-zinc-300 px-3 py-2"
          />
        </Field>
        <Field label="đến">
          <input
            type="number"
            min={13}
            value={value.ageMax ?? ''}
            onChange={(e) =>
              onChange({
                ageMax: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full rounded-lg border border-zinc-300 px-3 py-2"
          />
        </Field>
        <Field label="Giới tính">
          <select
            multiple
            value={(value.genders ?? []).map(String)}
            onChange={(e) => {
              const vals = Array.from(e.target.selectedOptions).map((o) => Number(o.value))
              onChange({ genders: vals.length ? vals : [] })
            }}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
          >
            <option value="1">Nữ</option>
            <option value="2">Nam</option>
          </select>
          <p className="mt-1 text-xs text-zinc-500">Để trống = Tất cả</p>
        </Field>
      </div>

      <Field label="Quốc gia">
        <input
          placeholder="VD: VN, US"
          value={(value.geoCountries ?? []).join(',')}
          onChange={(e) =>
            onChange({
              geoCountries: e.target.value
                .split(',')
                .map((s) => s.trim().toUpperCase())
                .filter(Boolean),
            })
          }
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </Field>
    </section>
  )
}

/** ---------------- Child: Ad ---------------- */
function AdStepForm({
  value,
  onChange,
}: {
  value: QuickAdsDto['ad']
  onChange: (patch: Partial<QuickAdsDto['ad']>) => void
}) {
  return (
    <section className="space-y-5">
      <Field label="Tên quảng cáo" required>
        <input
          required
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </Field>
      {/* mở rộng thêm post/page/creative ở đây */}
    </section>
  )
}

/** ---------------- Shared Field ---------------- */
function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-zinc-800">
        {label} {required && <span className="text-red-600">*</span>}
      </span>
      {children}
    </label>
  )
}
