"use client"

import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import TimePicker from "@/components/common/form/TimePicker"
import {
  ScheduleOptions,
  ScheduleType,
  Workflow,
  WorkflowTypeEnum,
} from "@/features/workflow/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import Image from "next/image"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import WorkflowFacebookAds from "./workflow-types/WorkflowFacebookAds"

export default function RootSidebar({ selectedWorkflow }: { selectedWorkflow: Workflow }) {
  const { setSelectedWorkflow } = useWorkflow()

  // Local state
  const [localName, setLocalName] = useState<string>("")
  const [localSchedule, setLocalSchedule] = useState<ScheduleType | null>(null)
  const [localTime, setLocalTime] = useState<string>("")
  const [localType, setLocalType] = useState<WorkflowTypeEnum | null>(null)

  // Cập nhật local state khi selectedWorkflow thay đổi
  useEffect(() => {
    if (selectedWorkflow) {
      setLocalName(selectedWorkflow.name ?? "")
      setLocalSchedule(selectedWorkflow.scheduleType ?? ScheduleType.RUN_IMMEDIATELY)
      setLocalTime(selectedWorkflow.time ?? "")
      setLocalType(selectedWorkflow?.metadata?.workflowType ?? null)
    }
  }, [selectedWorkflow])

  // Đồng bộ name sang workflow (debounced ở BaseTextInput)
  const handleNameChange = useCallback(
    (val: string) => {
      setLocalName(val)
      setSelectedWorkflow((prev) => (prev ? ({ ...prev, name: val } as Workflow) : prev))
    },
    [setSelectedWorkflow],
  )

  // Đồng bộ schedule
  const handleScheduleChange = (val: ScheduleType) => {
    setLocalSchedule(val)
    setSelectedWorkflow((prev) => (prev ? ({ ...prev, scheduleType: val } as Workflow) : prev))
  }

  // Đồng bộ time
  const handleTimeChange = (val: string) => {
    setLocalTime(val)
    setSelectedWorkflow((prev) => (prev ? ({ ...prev, time: val } as Workflow) : prev))
  }

  const handleSelectType = (type: WorkflowTypeEnum) => {
    setLocalType(type)
    setSelectedWorkflow((prev) =>
      prev ? ({ ...prev, metadata: { ...prev.metadata, workflowType: type } } as Workflow) : prev,
    )
  }

  const shouldShowTimeInput = useMemo(
    () => localSchedule !== ScheduleType.RUN_IMMEDIATELY,
    [localSchedule],
  )

  return (
    <div className="w-full">
      <div className="p-4 flex items-center gap-10 text-[0.8rem] font-semibold text-slate-700 border-b border-line">
        {selectedWorkflow.createdAt && <p>Ngày tạo: {formatDate(selectedWorkflow.createdAt)}</p>}
        {selectedWorkflow.updatedAt && (
          <p>Cập nhật lần cuối: {formatDate(selectedWorkflow.updatedAt)}</p>
        )}
      </div>

      <div className="p-4">
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thời gian chạy</p>
            <AdvancedSelectDropdown<ScheduleType>
              options={ScheduleOptions}
              value={localSchedule}
              onChange={handleScheduleChange}
              className="w-full"
            />
          </div>
          <div>
            <TimePicker
              label="Giờ chạy"
              value={localTime}
              disabled={!shouldShowTimeInput}
              onChange={(time) => {
                if (!time) return
                handleTimeChange(time)
              }}
            />
          </div>
        </div>

        <BaseTextInput
          value={localName}
          onChange={handleNameChange}
          label="Tên luồng hoạt động"
          placeholder="Tên luồng hoạt động"
        />

        <div className="mt-4">
          <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chọn loại luồng hoạt động</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSelectType(WorkflowTypeEnum.FACEBOOK_ADS)}
              className={clsx(
                "p-2 rounded border text-sm font-medium flex text-left gap-3",
                localType === "facebook_ads"
                  ? "bg-primary-bg text-primary border-primary"
                  : "bg-white text-slate-700 border-line hover:border-primary",
              )}
            >
              <div className="min-w-[40px] min-h-[40px] max-w-[40px] max-h-[40px] flex items-center justify-center rounded-df">
                <Image alt="Facebook" src={"/images/facebook.png"} width={32} height={32} />
              </div>
              <p className="font-semibold text-[0.825rem] tracking-tight">
                Luồng hoạt động quảng cáo Facebook
              </p>
            </button>
          </div>
        </div>
        {localType === WorkflowTypeEnum.FACEBOOK_ADS && (
          <p className="mt-4 text-[0.775rem] text-slate-600 leading-relaxed tracking-tight">
            Luồng này sẽ tự động lấy danh sách quảng cáo từ các tài khoản Facebook Ads liên kết và
            đánh giá hiệu suất. Hệ thống sẽ <span className="font-medium">scale/clone</span> quảng
            cáo hiệu quả hoặc <span className="font-medium">tạm dừng</span> quảng cáo kém để tối ưu
            chiến dịch.
          </p>
        )}
        {localType === WorkflowTypeEnum.FACEBOOK_ADS && (
          <WorkflowFacebookAds workflow={selectedWorkflow} setWorkflow={setSelectedWorkflow} />
        )}

        {/* <div className={clsx(BASE_LABEL_CLASS, "mb-1")}>Metadata:</div>
        <div className="p-2 border border-line font-medium rounded bg-slate-50 text-xs whitespace-pre-wrap">
          {JSON.stringify(selectedWorkflow.metadata?.facebookAdsConfig, null, 2)}
        </div> */}
      </div>
    </div>
  )
}
