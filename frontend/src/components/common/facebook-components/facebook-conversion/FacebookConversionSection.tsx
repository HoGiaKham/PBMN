"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form"
import {
  OUTCOME_DESTINATION_OPTIMIZATION,
  OUTCOME_DESTINATION_OPTIONS,
  OUTCOME_LABELS,
  type CampaignObjective,
  type DestinationOptimization,
  type DestinationType,
  type OptimizationGoal,
} from "@/features/facebook/types"
import clsx from "clsx"
import { memo, useMemo } from "react"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"

type Props = {
  destination?: DestinationType
  optimization?: OptimizationGoal
  objective: CampaignObjective
  onDestinationChange: (d?: DestinationType) => void
  onOptimizationChange: (o?: OptimizationGoal) => void
}

function FacebookConversionSection({
  destination,
  optimization,
  objective,
  onDestinationChange,
  onOptimizationChange,
}: Props) {
  console.log(destination, optimization, objective)

  const destinations = useMemo(() => {
    return OUTCOME_DESTINATION_OPTIONS[objective] || []
  }, [objective])

  const optimizationGoals = useMemo(() => {
    if (!destination) return []
    return OUTCOME_DESTINATION_OPTIMIZATION[objective][destination] || []
  }, [objective, destination])

  const selectedDestination = destination ?? destinations[0]?.value
  const selectedOptimization =
    optimization ?? (selectedDestination ? optimizationGoals[0]?.value : undefined)

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] font-bold py-2 px-4 border-b border-line bg-slate-50 rounded-t-df">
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
            <DefaultSelectDropdown
              label={OUTCOME_LABELS[objective]}
              options={destinations}
              value={selectedDestination}
              getValue={(opt) => opt.value}
              getLabel={(opt) => opt.label}
              onChange={(opt) => {
                onDestinationChange(opt.value)
                // reset optimization khi đổi destination
                const defaultOpt =
                  OUTCOME_DESTINATION_OPTIMIZATION[objective][opt.value]?.[0]?.value
                onOptimizationChange(defaultOpt)
              }}
              placeholder="Chọn loại chuyển đổi"
            />
          </div>
          <div>
            {selectedDestination && (
              <DefaultSelectDropdown<DestinationOptimization>
                label="Mục tiêu hiệu quả"
                options={optimizationGoals}
                value={selectedOptimization}
                getValue={(opt) => opt.value}
                getLabel={(opt) => opt.label}
                onChange={(opt) => onOptimizationChange(opt.value)}
                placeholder="Chọn mục tiêu hiệu quả"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default memo(FacebookConversionSection)
