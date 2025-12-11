"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form"
import type { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import { getFacebookPictureUrl } from "@/lib/constants/facebook"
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
import Image from "next/image"
import { memo, useEffect, useMemo, useState } from "react"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"
import FacebookPageDropdown from "@/components/common/facebook-components/facebook-page/FacebookPageDropdown"

type Props = {
  objective: CampaignObjective
  destination?: DestinationType
  optimization?: OptimizationGoal
  promotedPageId?: string

  allowedChannels: AllowedChannelDto[]
  selectedPage: AllowedChannelDto | null
  onChangePage: (page: AllowedChannelDto | null) => void

  onChange: (v: {
    destination_type?: DestinationType
    optimization_goal?: OptimizationGoal
    promoted_object?: { page_id: string } | undefined
  }) => void

  disabled?: boolean
}

function FacebookConversionWithPagesSection({
  objective,
  destination,
  optimization,
  promotedPageId,
  allowedChannels,
  selectedPage,
  onChangePage,
  onChange,
  disabled = false,
}: Props) {
  const [hasPage, setHasPage] = useState(false)

  const destinations = useMemo(() => OUTCOME_DESTINATION_OPTIONS[objective] || [], [objective])

  const selectedDestination: DestinationType | null = destination ?? destinations[0]?.value ?? null

  const optimizationGoals = useMemo(() => {
    if (!selectedDestination) return []
    return OUTCOME_DESTINATION_OPTIMIZATION[objective][selectedDestination] || []
  }, [objective, selectedDestination])

  const selectedOptimization: OptimizationGoal | null =
    optimization ?? optimizationGoals[0]?.value ?? null

  // Khi đổi destination -> reset optimization
  useEffect(() => {
    if (!selectedDestination) return
    const defaultOpt = OUTCOME_DESTINATION_OPTIMIZATION[objective][selectedDestination]?.[0]?.value
    onChange({
      destination_type: selectedDestination,
      optimization_goal: defaultOpt,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDestination, objective])

  // Khi đổi optimization -> xác định có cần page không
  useEffect(() => {
    if (!selectedDestination) return
    const matched = OUTCOME_DESTINATION_OPTIMIZATION[objective][selectedDestination]?.find(
      (d) => d.value === selectedOptimization,
    )
    setHasPage(!!matched?.hasPage)
    onChange({ optimization_goal: selectedOptimization })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOptimization, selectedDestination, objective])

  // Nếu cần page nhưng chưa có -> chọn mặc định
  useEffect(() => {
    if (!hasPage) {
      onChangePage(null)
      onChange({ promoted_object: undefined })
      return
    }

    if (selectedPage) return

    const fromPayload = promotedPageId
      ? allowedChannels.find((a) => a.channel.providerId === promotedPageId)
      : null

    const pick = fromPayload ?? allowedChannels[0]
    if (pick) {
      onChangePage(pick)
      onChange({ promoted_object: { page_id: pick.channel.providerId } })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPage, selectedPage, promotedPageId, allowedChannels])

  function handleChangeChannel(newChannelId: string) {
    const allowed = allowedChannels.find(({ channel }) => channel.id === newChannelId) || null
    onChangePage(allowed)
    onChange(
      allowed?.channel.providerId
        ? { promoted_object: { page_id: allowed.channel.providerId } }
        : { promoted_object: undefined },
    )
  }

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
              onChange={(opt) =>
                onChange({
                  destination_type: opt.value,
                  optimization_goal:
                    OUTCOME_DESTINATION_OPTIMIZATION[objective][opt.value]?.[0]?.value,
                })
              }
              disabled={disabled}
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
                disabled={disabled}
                onChange={(opt) => onChange({ optimization_goal: opt.value })}
                placeholder="Chọn mục tiêu hiệu quả"
              />
            )}
          </div>
        </div>
      </div>

      {hasPage && (
        <div className="px-4 border-t border-line pt-4.5 mt-1 mb-4">
          <h5 className="text-sm text-slate-900 font-bold mb-1">Trang Facebook</h5>
          <p className="text-xs text-zinc-700 mb-2">
            Trang này sẽ đại diện cho doanh nghiệp bạn trong quảng cáo và cuộc trò chuyện.
          </p>
          <div className="bg-primary-bg p-2.5 rounded-df border border-line">
            {selectedPage && (
              <div className="flex items-center gap-2 mb-3">
                <Image
                  src={getFacebookPictureUrl(selectedPage.channel.providerId, "large")}
                  width={50}
                  height={50}
                  className="rounded-full"
                  alt="Kênh"
                  unoptimized
                />
                <div className="flex-1">
                  <p className="font-bold text-sm">Trang Facebook</p>
                  <p className="text-[0.85rem] font-medium text-slate-900">
                    {selectedPage.channel.providerName}
                  </p>
                </div>
              </div>
            )}
            <FacebookPageDropdown
              items={allowedChannels}
              value={selectedPage?.channel.id ?? null}
              onChange={handleChangeChannel}
              label="Trang Facebook"
              disabled={disabled}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(FacebookConversionWithPagesSection)
