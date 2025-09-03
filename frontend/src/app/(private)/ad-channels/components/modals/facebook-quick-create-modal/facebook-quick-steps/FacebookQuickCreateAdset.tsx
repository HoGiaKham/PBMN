import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { CurrencyInputVi, QuantityInputVi } from "@/components/common/form/NumberInput"
import SelectDropdown, { Option } from "@/components/common/form/SelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import {
  AdsetStatus,
  BID_STRATEGY_LABELS,
  BidStrategy,
  BILLING_EVENT_LABELS,
  BillingEvent,
  CampaignObjective,
  DestinationType,
  OptimizationGoal,
  OUTCOME_DESTINATION_OPTIMIZATION,
  OUTCOME_DESTINATION_OPTIONS,
  OUTCOME_LABELS,
} from "@/features/facebook/types"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import clsx from "clsx"
import { Clock3 } from "lucide-react"
import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import ChannelDropdown from "../../../dropdowns/ChannelDropdown"
import FacebookAdvertiseDestination from "../facebook-quick-sections/facebook-advertise-destination/FacebookAdvertiseDestination"
import { GenderRadios } from "../GenderRadios"
import { useQuickAds } from "../quick-ads.context"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import { BASE_LABEL_CLASS } from "@/components/common/form"

export default function FacebookQuickCreateAdset() {
  const { form } = useQuickAds()
  const objective = form?.campaign.objective
  if (!form || !objective) return null
  return <FacebookQuickCreateAdsetInner form={form} objective={objective} />
}

type InnerProps = {
  form: QuickAdsDto
  objective: CampaignObjective
}

function FacebookQuickCreateAdsetInner({ form, objective }: InnerProps) {
  const { adset } = form
  const { patchAdset, selectedPage, setSelectedPage, allowedChannels } = useQuickAds()
  const [hasPage, setHasPage] = useState<boolean>(false)

  // Tìm channelId hiện tại từ selectedPage hoặc từ payload (promoted_object.page_id)
  const channelId = useMemo<number | null>(() => {
    if (selectedPage) return selectedPage.channel.id
    const pageId = form.adset.promoted_object?.page_id
    if (!pageId) return null
    const found = allowedChannels.find(({ channel }) => channel.providerId === pageId)
    return found?.channel.id ?? null
  }, [selectedPage, form.adset.promoted_object?.page_id, allowedChannels])

  // init destination từ form hoặc option đầu của objective hiện tại
  const [selectedDestination, setSelectedDestination] = useState<DestinationType | null>(() => {
    return form.adset.destination_type ?? OUTCOME_DESTINATION_OPTIONS[objective]?.[0]?.value ?? null
  })

  // init optimization theo destination hiện tại
  const [selectedOptimization, setSelectedOptimization] = useState<OptimizationGoal | null>(() => {
    const dest = form.adset.destination_type ?? OUTCOME_DESTINATION_OPTIONS[objective]?.[0]?.value
    return (
      form.adset.optimization_goal ??
      (dest ? (OUTCOME_DESTINATION_OPTIMIZATION[objective][dest]?.[0]?.value ?? null) : null)
    )
  })

  // Khi đổi destination → đặt optimization đầu tiên hợp lệ + patch destination_type
  useEffect(() => {
    const optimizationGoal = selectedDestination
      ? OUTCOME_DESTINATION_OPTIMIZATION[objective][selectedDestination]?.[0]?.value
      : null

    setSelectedOptimization(optimizationGoal ?? null)
    patchAdset({ destination_type: selectedDestination ?? undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDestination])

  // Khi đổi optimization → cập nhật yêu cầu hasPage + patch optimization_goal
  useEffect(() => {
    if (selectedDestination != null) {
      const matched = OUTCOME_DESTINATION_OPTIMIZATION[objective][selectedDestination]?.find(
        (d) => d.value === selectedOptimization,
      )
      setHasPage(!!matched?.hasPage)
    }
    patchAdset({ optimization_goal: selectedOptimization ?? undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOptimization])

  // Đồng bộ Page theo hasPage + payload + allowedChannels
  useEffect(() => {
    // Không cần page: clear selection + promoted_object.page_id
    if (!hasPage) {
      if (selectedPage) setSelectedPage(null)
      if (form.adset.promoted_object?.page_id) {
        patchAdset({ promoted_object: undefined })
      }
      return
    }

    // Cần page nhưng đã chọn sẵn
    if (selectedPage) return

    // Nếu payload có page_id -> map sang allowedChannels
    const fromPayload = form.adset.promoted_object?.page_id
      ? allowedChannels.find((a) => a.channel.providerId === form.adset.promoted_object!.page_id)
      : null

    // Nếu không có trong payload thì lấy phần tử đầu tiên
    const pick = fromPayload ?? allowedChannels[0]

    if (pick) {
      setSelectedPage(pick)
      patchAdset({ promoted_object: { page_id: pick.channel.providerId } })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hasPage,
    selectedPage,
    allowedChannels,
    form.adset.promoted_object?.page_id,
    setSelectedPage,
    patchAdset,
  ])

  function handleChangeChannel(newChannelId: number) {
    const allowed = allowedChannels.find(({ channel }) => channel.id === newChannelId) || null
    setSelectedPage(allowed)
    patchAdset({
      promoted_object: allowed?.channel.providerId
        ? { page_id: allowed.channel.providerId }
        : undefined,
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

  const isActive = useMemo(() => form.adset.status === AdsetStatus.ACTIVE, [form.adset.status])

  return (
    <section className="space-y-4">
      <div className="w-1/2 flex items-center justify-between p-2.5 border border-line rounded-df bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-[36px] h-[36px] bg-primary text-white rounded-df">
            <Clock3 size={18} />
          </div>
          <div className="flex flex-col">
            <p
              className={clsx("text-sm font-semibold inline-block transition-colors text-primary")}
            >
              {isActive ? "Nhóm quảng cáo đang bật" : "Nhóm quảng cáo đang tắt"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {isActive
                ? "Ngân sách sẽ được phân phối cho nhóm quảng cáo này."
                : "Nhóm quảng cáo đang tạm dừng, không tiêu ngân sách."}
            </p>
          </div>
        </div>

        <ToggleSwitch
          checked={isActive}
          onChange={(checked) =>
            patchAdset({ status: checked ? AdsetStatus.ACTIVE : AdsetStatus.PAUSED })
          }
        />
      </div>

      <div className="grid grid-cols-2">
        <BaseTextInput
          label="Tên nhóm quảng cáo"
          required
          value={form.adset.name ?? ""}
          onChange={(v) => patchAdset({ name: v || undefined })}
          className="w-full"
        />
      </div>
      <div className="border border-line rounded-df">
        <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
          Lượt chuyển đổi
        </h5>
        <div className="py-4">
          <div className="px-4">
            <h5 className={clsx(BASE_LABEL_CLASS, "mb-1")}>Vị trí chuyển đổi</h5>
            <p className="text-xs text-zinc-700 mb-2">
              Chọn điểm đến chuyển đổi và mục tiêu tối ưu để hệ thống phân phối quảng cáo và đo
              lường kết quả chính xác.
            </p>
            <div className="grid grid-cols-[40%_60%] space-x-2 ">
              <div>
                <SelectDropdown<DestinationType>
                  label={OUTCOME_LABELS[objective]}
                  options={OUTCOME_DESTINATION_OPTIONS[objective]}
                  value={selectedDestination}
                  onChange={setSelectedDestination}
                  placeholder="Chọn loại chuyển đổi"
                />
              </div>
              <div>
                {form.adset.destination_type && (
                  <SelectDropdown<OptimizationGoal>
                    label="Mục tiêu hiệu quả"
                    options={
                      OUTCOME_DESTINATION_OPTIMIZATION[objective][form.adset.destination_type] || []
                    }
                    value={selectedOptimization}
                    onChange={setSelectedOptimization}
                    placeholder="Chọn mục tiêu hiệu quả"
                  />
                )}
              </div>
            </div>
          </div>

          {hasPage && (
            <div className="px-4 border-t border-line pt-4.5 mt-7">
              <h5 className="text-sm text-slate-900 font-bold mb-1">Trang Facebook</h5>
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
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div>
              <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Cách tính phí</p>
              <SelectDropdown<BillingEvent>
                label="Cách tính phí"
                options={billingEventOptions}
                value={form.adset.billing_event ?? null}
                onChange={(v) => patchAdset({ billing_event: v ?? undefined })}
                placeholder="Chọn hình thức tính phí"
              />
            </div>
            <div>
              <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chiến lược đấu giá</p>
              <SelectDropdown<BidStrategy>
                label="Chiến lược đấu giá"
                options={bidStrategyOptions}
                value={form.adset.bid_strategy ?? null}
                onChange={(v) => patchAdset({ bid_strategy: v ?? undefined })}
                placeholder="Chọn chiến lược"
              />
            </div>
          </div>

          <div className="mb-4">
            <CurrencyInputVi
              label="Ngân sách hàng ngày (VND)"
              required
              value={Number(form.adset.daily_budget ?? 0)}
              onChange={(v) =>
                patchAdset({
                  daily_budget: v != null ? String(v) : undefined,
                })
              }
              placeholder="Ví dụ: 200000"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="">
              <DateTimePicker
                defaultValue={adset?.start_time ? new Date(adset.start_time) : new Date()}
                onChange={(d) => {
                  patchAdset({ start_time: d ? d.toISOString() : undefined })
                }}
                label="Ngày bắt đầu"
                clearable
              />
            </div>
            <div className="">
              <DateTimePicker
                defaultValue={adset?.end_time ? new Date(adset.end_time) : null}
                onChange={(d) => {
                  patchAdset({ end_time: d ? d.toISOString() : undefined })
                }}
                label="Ngày kết thúc"
                clearable
              />
            </div>
          </div>
        </div>
      </div>

      <div className="border border-line rounded-df">
        <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
          Đối tượng
        </h5>
        <div className="p-4">
          <div className="grid gap-2 md:grid-cols-[20%_20%_50%] mb-4">
            <QuantityInputVi
              label="Tuổi từ"
              formatOnBlur={true}
              value={adset.targeting?.age_min ?? null}
              onChange={(v) =>
                patchAdset({
                  targeting: {
                    ...(adset?.targeting ?? {}),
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
              value={adset.targeting?.age_max ?? null}
              onChange={(v) =>
                patchAdset({
                  targeting: {
                    ...(adset.targeting ?? {}),
                    age_max: v ?? undefined,
                  },
                })
              }
              min={18}
              max={65}
              step={1}
            />
          </div>

          <div className="w-full mb-4">
            <GenderRadios
              value={{ genders: adset.targeting?.genders }}
              onChange={(v) =>
                patchAdset({
                  targeting: {
                    ...(adset.targeting ?? {}),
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
            value={(adset.targeting?.geo_locations?.countries ?? []).join(",")}
            onChange={(v) =>
              patchAdset({
                targeting: {
                  ...(adset.targeting ?? {}),
                  geo_locations: {
                    ...(adset.targeting?.geo_locations ?? {}),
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
