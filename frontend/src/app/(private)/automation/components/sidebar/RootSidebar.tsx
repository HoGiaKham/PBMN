"use client"

import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import TimePicker from "@/components/common/form/TimePicker"
import { ScheduleOptions, ScheduleType, Workflow } from "@/features/workflow/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useWorkflow } from "../../WorkflowProvider"

export default function RootSidebar({ selectedWorkflow }: { selectedWorkflow: Workflow }) {
  const { setSelectedWorkflow } = useWorkflow()
  const [localSchedule, setLocalSchedule] = useState<ScheduleType | null>(null)
  const [timeValue, setTimeValue] = useState<string>("")

  // Đồng bộ khi selectedWorkflow thay đổi
  useEffect(() => {
    if (selectedWorkflow?.scheduleType) {
      setLocalSchedule(selectedWorkflow.scheduleType as ScheduleType)
    }
    if (selectedWorkflow?.time) {
      setTimeValue(selectedWorkflow.time)
    }
  }, [selectedWorkflow])

  const handleNameChange = useCallback(
    (val: any) => {
      if (!selectedWorkflow) return
      const nextName = typeof val === "string" ? val : (val?.target?.value ?? "")
      setSelectedWorkflow({
        ...selectedWorkflow,
        name: nextName,
      } as Workflow)
    },
    [setSelectedWorkflow, selectedWorkflow],
  )

  const shouldShowTimeInput = useMemo(() => {
    return localSchedule !== ScheduleType.RUN_IMMEDIATELY
  }, [localSchedule])

  const handleTimeChange = (val: string) => {
    setTimeValue(val)
    if (!selectedWorkflow) return
    setSelectedWorkflow({
      ...selectedWorkflow,
      time: val,
    } as Workflow)
  }

  const handleScheduleChange = (val: ScheduleType) => {
    setLocalSchedule(val)
    if (!selectedWorkflow) return
    setSelectedWorkflow({
      ...selectedWorkflow,
      scheduleType: val,
    } as Workflow)
  }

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
              value={timeValue}
              disabled={!shouldShowTimeInput}
              onChange={(time) => {
                if (!time) return
                handleTimeChange(time)
              }}
            />
          </div>
        </div>

        <BaseTextInput
          value={selectedWorkflow.name ?? ""}
          label="Tên workflow"
          onDebouncedChange={handleNameChange}
          placeholder="Tên workflow"
        />

        <div className="mt-4">
          <div className={clsx(BASE_LABEL_CLASS, "mb-1")}>Metadata:</div>
          <div className="p-2 border border-line font-medium rounded bg-slate-50 text-xs whitespace-pre-wrap">
            {JSON.stringify(selectedWorkflow.metadata, null, 2)}
          </div>
        </div>
      </div>
    </div>
  )
}
