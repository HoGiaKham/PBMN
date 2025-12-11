"use client"

import DateTimePicker from "@/components/common/form/DateTimePicker"
import type { Option } from "@/components/common/form/dropdown/SelectDropdown"
import { CurrencyInputVi } from "@/components/common/form/NumberInput"
import {
  BID_STRATEGY_LABELS,
  BidStrategy,
  BILLING_EVENT_LABELS,
  BillingEvent,
} from "@/features/facebook/types"
import { useMemo } from "react"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"

type Props = {
  billingEvent?: BillingEvent
  bidStrategy?: BidStrategy
  dailyBudget?: string
  startTime?: string | null
  endTime?: string | null

  onChange: (
    v: Partial<{
      billing_event: BillingEvent
      bid_strategy: BidStrategy
      daily_budget: string
      start_time: string | undefined
      end_time: string | undefined
    }>,
  ) => void

  disabled?: boolean
}

export default function FacebookBudgetScheduleSection({
  billingEvent,
  bidStrategy,
  dailyBudget,
  startTime,
  endTime,
  onChange,
  disabled = false,
}: Props) {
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
      <h5 className="text-[0.9rem] font-bold py-2 px-4 border-b border-line bg-slate-50 rounded-t-df">
        Ngân sách và lịch chạy
      </h5>
      <div className="p-4">
        <div className="grid grid-cols-2 gap-2 mb-4">
          <DefaultSelectDropdown
            label="Cách tính phí"
            options={billingEventOptions}
            getValue={(opt) => opt.value}
            getLabel={(opt) => String(opt.label)}
            value={billingEvent ?? null}
            onChange={(v) => onChange({ billing_event: v.value ?? undefined })}
            placeholder="Chọn hình thức tính phí"
            disabled={disabled}
          />
          <DefaultSelectDropdown
            label="Chiến lược đấu giá"
            options={bidStrategyOptions}
            getValue={(opt) => opt.value}
            getLabel={(opt) => String(opt.label)}
            value={bidStrategy ?? null}
            onChange={(v) => onChange({ bid_strategy: v.value ?? undefined })}
            placeholder="Chọn chiến lược"
            disabled={disabled}
          />
        </div>

        <CurrencyInputVi
          label="Ngân sách hàng ngày (VND)"
          required
          value={Number(dailyBudget ?? 0)}
          onChange={(v) => onChange({ daily_budget: v != null ? String(v) : undefined })}
          placeholder="Ví dụ: 200000"
          disabled={disabled}
        />

        <div className="grid grid-cols-2 gap-2 mt-4">
          <DateTimePicker
            defaultValue={startTime ? new Date(startTime) : new Date()}
            onChange={(d) => onChange({ start_time: d ? d.toISOString() : undefined })}
            label="Ngày bắt đầu"
            clearable
            disabled={disabled}
          />
          <DateTimePicker
            defaultValue={endTime ? new Date(endTime) : null}
            onChange={(d) => onChange({ end_time: d ? d.toISOString() : undefined })}
            label="Ngày kết thúc"
            clearable
            disabled={disabled}
          />
        </div>
      </div>
    </div>
  )
}
