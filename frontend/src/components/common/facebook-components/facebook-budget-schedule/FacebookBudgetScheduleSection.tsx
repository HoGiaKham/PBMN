"use client"

import { useMemo } from "react"
import SelectDropdown, { Option } from "@/components/common/form/dropdown/SelectDropdown"
import { CurrencyInputVi } from "@/components/common/form/NumberInput"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import {
  BID_STRATEGY_LABELS,
  BILLING_EVENT_LABELS,
  BidStrategy,
  BillingEvent,
  FacebookAdset,
} from "@/features/facebook/types"

type Props = {
  adset: FacebookAdset
  patchAdset: (p: Partial<FacebookAdset>) => void
}

export default function FacebookBudgetScheduleSection({ adset, patchAdset }: Props) {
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
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] font-bold py-3 px-4 border-b border-line bg-slate-50 rounded-t-df">
        Ngân sách và lịch chạy
      </h5>
      <div className="p-4">
        <div className="grid grid-cols-2 gap-2 mb-4">
          <SelectDropdown<BillingEvent>
            label="Cách tính phí"
            options={billingEventOptions}
            value={adset.billing_event ?? null}
            onChange={(v) => patchAdset({ billing_event: v ?? undefined })}
            placeholder="Chọn hình thức tính phí"
          />
          <SelectDropdown<BidStrategy>
            label="Chiến lược đấu giá"
            options={bidStrategyOptions}
            value={adset.bid_strategy ?? null}
            onChange={(v) => patchAdset({ bid_strategy: v ?? undefined })}
            placeholder="Chọn chiến lược"
          />
        </div>

        <CurrencyInputVi
          label="Ngân sách hàng ngày (VND)"
          required
          value={Number(adset.daily_budget ?? 0)}
          onChange={(v) => patchAdset({ daily_budget: v != null ? String(v) : undefined })}
          placeholder="Ví dụ: 200000"
        />

        <div className="grid grid-cols-2 gap-2 mt-4">
          <DateTimePicker
            defaultValue={adset.start_time ? new Date(adset.start_time) : new Date()}
            onChange={(d) => patchAdset({ start_time: d ? d.toISOString() : undefined })}
            label="Ngày bắt đầu"
            clearable
          />
          <DateTimePicker
            defaultValue={adset.end_time ? new Date(adset.end_time) : null}
            onChange={(d) => patchAdset({ end_time: d ? d.toISOString() : undefined })}
            label="Ngày kết thúc"
            clearable
          />
        </div>
      </div>
    </div>
  )
}
