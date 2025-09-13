"use client"

import { useEffect, useState } from "react"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import clsx from "clsx"
import {
  CampaignObjective,
  DestinationType,
  FacebookAdset,
  OptimizationGoal,
  OUTCOME_DESTINATION_OPTIMIZATION,
  OUTCOME_DESTINATION_OPTIONS,
  OUTCOME_LABELS,
} from "@/features/facebook/types"

type Props = {
  adset: FacebookAdset
  objective: CampaignObjective
  patchAdset: (p: Partial<FacebookAdset>) => void
}

export default function FacebookConversionSection({ adset, objective, patchAdset }: Props) {
  const [selectedDestination, setSelectedDestination] = useState<DestinationType | null>(
    adset.destination_type ?? OUTCOME_DESTINATION_OPTIONS[objective]?.[0]?.value ?? null,
  )

  const [selectedOptimization, setSelectedOptimization] = useState<OptimizationGoal | null>(
    adset.optimization_goal ??
      (selectedDestination
        ? (OUTCOME_DESTINATION_OPTIMIZATION[objective][selectedDestination]?.[0]?.value ?? null)
        : null),
  )

  // Khi đổi destination
  useEffect(() => {
    const optimizationGoal = selectedDestination
      ? OUTCOME_DESTINATION_OPTIMIZATION[objective][selectedDestination]?.[0]?.value
      : null
    setSelectedOptimization(optimizationGoal ?? null)
    patchAdset({ destination_type: selectedDestination ?? undefined })
  }, [selectedDestination, objective, setSelectedDestination, setSelectedOptimization, patchAdset])

  // Khi đổi optimization
  useEffect(() => {
    patchAdset({ optimization_goal: selectedOptimization ?? undefined })
  }, [selectedOptimization, patchAdset])

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] font-bold py-3 px-4 border-b border-line bg-slate-50 rounded-t-df">
        Lượt chuyển đổi
      </h5>
      <div className="py-4 px-4">
        <h5 className={clsx(BASE_LABEL_CLASS, "mb-1")}>Vị trí chuyển đổi</h5>
        <p className="text-xs text-zinc-700 mb-2">
          Chọn điểm đến chuyển đổi và mục tiêu tối ưu để hệ thống phân phối quảng cáo và đo lường
          kết quả chính xác.
        </p>
        <div className="grid grid-cols-[40%_60%] space-x-2">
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
            {adset.destination_type && (
              <SelectDropdown<OptimizationGoal>
                label="Mục tiêu hiệu quả"
                options={OUTCOME_DESTINATION_OPTIMIZATION[objective][adset.destination_type] || []}
                value={selectedOptimization}
                onChange={setSelectedOptimization}
                placeholder="Chọn mục tiêu hiệu quả"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
