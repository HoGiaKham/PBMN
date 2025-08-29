import SelectDropdown, { Option } from "@/components/common/input/SelectDropdown"
import { BaseTextInput } from "@/components/common/input/BaseTextInput"
import { CurrencyInputVi, QuantityInputVi } from "@/components/common/input/NumberInput"
import {
  BID_STRATEGY_LABELS,
  BidStrategy,
  BILLING_EVENT_LABELS,
  BillingEvent,
  DestinationType,
  OptimizationGoal,
  OUTCOME_DESTINATION_OPTIMIZATION,
  OUTCOME_DESTINATION_OPTIONS,
  OUTCOME_LABELS,
} from "@/features/facebook/types"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import ChannelDropdown from "../../../dropdowns/ChannelDropdown"
import { GenderRadios } from "../GenderRadios"
import { useQuickAds } from "../quick-ads.context"
import FacebookAdvertiseDestination from "../facebook-quick-sections/facebook-advertise-destination/FacebookAdvertiseDestination"

export default function FacebookQuickCreateAdset() {
  const ctx = useQuickAds()

  if (!ctx.form) return null

  return <FacebookQuickCreateAdsetInner form={ctx.form} />
}

type InnerProps = {
  form: QuickAdsDto
}

function FacebookQuickCreateAdsetInner({ form }: InnerProps) {
  const { patch, selectedPage, setSelectedPage, allowedChannels } = useQuickAds()

  const [hasPage, setHasPage] = useState<boolean>(false)

  const channelId = useMemo<number | null>(() => {
    if (selectedPage) return selectedPage.channel.id
    const pageId = form.adsetPromotedObject?.page_id
    if (!pageId) return null
    const found = allowedChannels.find(({ channel }) => channel.providerId === pageId)
    return found?.channel.id ?? null
  }, [selectedPage, form.adsetPromotedObject?.page_id, allowedChannels])

  // init từ form nếu có, fallback option đầu tiên theo objective
  const [selectedDestination, setSelectedDestination] = useState<DestinationType | null>(() => {
    return (
      form.adsetDestinationType ??
      OUTCOME_DESTINATION_OPTIONS[form.campaignObjective]?.[0]?.value ??
      null
    )
  })

  const [selectedOptimization, setSelectedOptimization] = useState<OptimizationGoal | null>(() => {
    const dest =
      form.adsetDestinationType ?? OUTCOME_DESTINATION_OPTIONS[form.campaignObjective]?.[0]?.value
    return (
      form.adsetOptimizationGoal ??
      (dest
        ? (OUTCOME_DESTINATION_OPTIMIZATION[form.campaignObjective][dest]?.[0]?.value ?? null)
        : null)
    )
  })

  // Khi đổi destination → cập nhật optimization đầu tiên hợp lệ + patch destinationType
  useEffect(() => {
    const optimizationGoal = selectedDestination
      ? OUTCOME_DESTINATION_OPTIMIZATION[form.campaignObjective][selectedDestination]?.[0]?.value
      : null

    setSelectedOptimization(optimizationGoal ?? null)
    patch({ adsetDestinationType: selectedDestination ?? undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDestination])

  // Khi đổi optimization → cập nhật yêu cầu hasPage + patch optimizationGoal
  useEffect(() => {
    if (selectedDestination != null) {
      const matched = OUTCOME_DESTINATION_OPTIMIZATION[form.campaignObjective][
        selectedDestination
      ]?.find((d) => d.value === selectedOptimization)
      setHasPage(!!matched?.hasPage)
    }
    patch({ adsetOptimizationGoal: selectedOptimization ?? undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOptimization])

  useEffect(() => {
    // Nếu không cần page: clear selectedPage + promotedObject
    if (!hasPage) {
      if (selectedPage) setSelectedPage(null)
      if (form.adsetPromotedObject?.page_id) {
        patch({ adsetPromotedObject: undefined })
      }
      return
    }

    // Cần page nhưng đã chọn rồi -> thôi
    if (selectedPage) return

    // Nếu payload đã có page_id -> cố gắng map sang allowedChannels
    const fromPayload = form.adsetPromotedObject?.page_id
      ? allowedChannels.find((a) => a.channel.providerId === form.adsetPromotedObject!.page_id)
      : null

    // Nếu không có trong payload thì lấy phần tử đầu tiên
    const pick = fromPayload ?? allowedChannels[0]

    if (pick) {
      setSelectedPage(pick)
      patch({ adsetPromotedObject: { page_id: pick.channel.providerId } })
    }
    // nếu allowedChannels rỗng thì giữ nguyên null/undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hasPage,
    selectedPage,
    allowedChannels,
    form.adsetPromotedObject?.page_id,
    setSelectedPage,
    patch,
  ])

  function handleChangeChannel(newChannelId: number) {
    const allowed = allowedChannels.find(({ channel }) => channel.id === newChannelId) || null
    setSelectedPage(allowed)
    patch({
      adsetPromotedObject: { page_id: allowed?.channel.providerId ?? undefined },
    })
  }

  const billingEventOptions = useMemo<Option<BillingEvent>[]>(() => {
    return (Object.values(BillingEvent) as BillingEvent[]).map((be) => ({
      value: be,
      label: BILLING_EVENT_LABELS[be],
    }))
  }, [])

  const bidStrategyOptions = useMemo<Option<BidStrategy>[]>(() => {
    return (Object.values(BidStrategy) as BidStrategy[]).map((v) => ({
      value: v,
      label: BID_STRATEGY_LABELS[v],
    }))
  }, [])

  return (
    <section className="space-y-5">
      <BaseTextInput
        label="Tên nhóm quảng cáo"
        required
        value={form.adsetName}
        onChange={(v) => patch({ adsetName: v })}
      />

      <div className="border border-line rounded-df">
        <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
          Lượt chuyển đổi
        </h5>
        <div className="p-4">
          <h5 className="text-[0.9rem] text-slate-900 font-bold mb-1">Vị trí chuyển đổi</h5>
          <p className="text-xs text-zinc-700 mb-2">
            Chọn điểm đến chuyển đổi và mục tiêu tối ưu để hệ thống phân phối quảng cáo và đo lường
            kết quả chính xác.
          </p>
          <div className="grid grid-cols-[40%_60%] space-x-2 ">
            <div>
              <SelectDropdown<DestinationType>
                label={OUTCOME_LABELS[form.campaignObjective]}
                options={OUTCOME_DESTINATION_OPTIONS[form.campaignObjective]}
                value={selectedDestination}
                onChange={setSelectedDestination}
                placeholder="Chọn loại chuyển đổi"
              />
            </div>
            <div>
              {form.adsetDestinationType && (
                <SelectDropdown<OptimizationGoal>
                  label="Mục tiêu hiệu quả"
                  options={
                    OUTCOME_DESTINATION_OPTIMIZATION[form.campaignObjective][
                      form.adsetDestinationType
                    ] || []
                  }
                  value={selectedOptimization}
                  onChange={setSelectedOptimization}
                  placeholder="Chọn mục tiêu hiệu quả"
                />
              )}
            </div>
          </div>
          {hasPage && (
            <div className="border-t border-line pt-4.5 mt-7">
              <h5 className="text-[0.9rem] text-slate-900 font-bold mb-1">Trang Facebook</h5>
              <p className="text-xs text-zinc-700 mb-2">
                Trang này sẽ đại diện cho doanh nghiệp bạn trong quảng cáo và cuộc trò chuyện.
              </p>
              <div className="bg-primary-bg p-2.5 rounded-df">
                {selectedPage && (
                  <div className="flex items-center gap-2 mb-3">
                    <Image
                      src={`https://graph.facebook.com/${selectedPage.channel.providerId}/picture?type=large`}
                      width={50}
                      height={50}
                      className="rounded-full"
                      alt="Kênh"
                      unoptimized
                    />
                    <div className="flex-1">
                      <p className="font-bold text-sm">Trang Facebook</p>
                      <p className="text-[0.9rem] font-medium text-slate-800">
                        {selectedPage.channel.providerName}
                      </p>
                    </div>
                  </div>
                )}
                <ChannelDropdown
                  items={allowedChannels}
                  value={channelId}
                  onChange={handleChangeChannel}
                  label="Trang Facebook"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border border-line rounded-df">
        <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
          Ngân sách và lịch chạy
        </h5>
        <div className="p-4">
          <div className="grid grid-cols-2 gap-2 mb-7">
            <div>
              <p className="text-sm text-slate-900 font-semibold mb-1">Cách tính phí</p>
              <SelectDropdown<BillingEvent>
                label="Cách tính phí"
                options={billingEventOptions}
                value={form.adsetBillingEvent ?? null}
                onChange={(be) => patch({ adsetBillingEvent: be ?? undefined })}
                placeholder="Chọn hình thức tính phí"
              />
            </div>
            <div>
              <p className="text-sm text-slate-900 font-semibold mb-1">Chiến lược đấu giá</p>
              <SelectDropdown<BidStrategy>
                label="Chiến lược đấu giá"
                options={bidStrategyOptions}
                value={form.adsetBidStrategy ?? null}
                onChange={(s) => patch({ adsetBidStrategy: s ?? undefined })}
                placeholder="Chọn chiến lược"
              />
            </div>
          </div>

          <div>
            <CurrencyInputVi
              label="Ngân sách hàng ngày (VND)"
              required
              value={form.adsetDailyBudget ?? 0}
              onChange={(v) => patch({ adsetDailyBudget: v ?? 0 })}
              placeholder="Ví dụ: 200000"
            />
          </div>
        </div>
      </div>

      <div className="border border-line rounded-df">
        <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
          Đối tượng
        </h5>
        <div className="p-4">
          <div className="grid gap-4 md:grid-cols-[20%_20%_50%] mb-7">
            <QuantityInputVi
              label="Tuổi từ"
              formatOnBlur={true}
              value={form.targeting?.age_min ?? null}
              onChange={(v) =>
                patch({
                  targeting: {
                    ...(form?.targeting ?? {}),
                    age_min: v ?? undefined,
                  },
                })
              }
              min={18}
              step={1}
            />

            <QuantityInputVi
              label="đến"
              formatOnBlur={true}
              value={form.targeting?.age_max ?? null}
              onChange={(v) =>
                patch({
                  targeting: {
                    ...(form?.targeting ?? {}),
                    age_max: v ?? undefined,
                  },
                })
              }
              min={18}
              max={65}
              step={1}
            />
          </div>

          <div className="w-full mb-7">
            <GenderRadios
              value={{ genders: form.targeting?.genders }}
              onChange={(v) =>
                patch({
                  targeting: {
                    ...(form?.targeting ?? {}),
                    genders: v.genders ?? undefined,
                  },
                })
              }
            />
          </div>

          <BaseTextInput
            label="Quốc gia"
            hint="Ví dụ: VN, US"
            placeholder="VN, US"
            value={(form.targeting?.geo_locations?.countries ?? []).join(",")}
            onChange={(v) =>
              patch({
                targeting: {
                  ...(form?.targeting ?? {}),
                  geo_locations: {
                    ...(form?.targeting?.geo_locations ?? {}),
                    countries: v
                      .split(",")
                      .map((s) => s.trim().toUpperCase())
                      .filter(Boolean),
                  },
                },
              })
            }
          />
        </div>
      </div>

      <FacebookAdvertiseDestination />
    </section>
  )
}
