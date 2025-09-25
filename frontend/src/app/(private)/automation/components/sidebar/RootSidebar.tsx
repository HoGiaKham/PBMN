"use client"

import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import { Workflow, WorkflowTypeEnum } from "@/features/workflow/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import Image from "next/image"
import { useCallback, useEffect, useState } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import WorkflowFacebookAds from "./workflow-types/WorkflowFacebookAds"
import WorkflowScheduleTime from "./WorkflowScheduleTime"

export default function RootSidebar({ selectedWorkflow }: { selectedWorkflow: Workflow }) {
  const { setSelectedWorkflow } = useWorkflow()

  // Local state chỉ giữ những gì cần
  const [localName, setLocalName] = useState<string>("")
  const [localType, setLocalType] = useState<WorkflowTypeEnum | null>(null)

  // Sync state khi selectedWorkflow đổi
  useEffect(() => {
    if (!selectedWorkflow) return
    setLocalName(selectedWorkflow.name ?? "")
    setLocalType(selectedWorkflow?.metadata?.workflowType ?? null)
  }, [selectedWorkflow])

  // Cập nhật name
  const handleNameChange = useCallback(
    (val: string) => {
      setLocalName(val)
      setSelectedWorkflow((prev) => (prev ? ({ ...prev, name: val } as Workflow) : prev))
    },
    [setSelectedWorkflow],
  )

  // Cập nhật loại workflow
  const handleSelectType = (type: WorkflowTypeEnum) => {
    setLocalType(type)
    setSelectedWorkflow((prev) =>
      prev ? ({ ...prev, metadata: { ...prev.metadata, workflowType: type } } as Workflow) : prev,
    )
  }

  return (
    <div className="w-full">
      {/* Thông tin tạo / cập nhật */}
      <div className="p-4 flex items-center gap-10 text-[0.8rem] font-semibold text-slate-700 border-b border-line">
        {selectedWorkflow.createdAt && <p>Ngày tạo: {formatDate(selectedWorkflow.createdAt)}</p>}
        {selectedWorkflow.updatedAt && (
          <p>Cập nhật lần cuối: {formatDate(selectedWorkflow.updatedAt)}</p>
        )}
      </div>

      <div className="p-4 space-y-4">
        <WorkflowScheduleTime
          workflow={selectedWorkflow}
          onChange={(pattern) =>
            setSelectedWorkflow((prev) => (prev ? { ...prev, time: pattern } : prev) as Workflow)
          }
          onScheduleTypeChange={(type) =>
            setSelectedWorkflow(
              (prev) => (prev ? { ...prev, scheduleType: type } : prev) as Workflow,
            )
          }
        />

        {/* Tên workflow */}
        <BaseTextInput
          value={localName}
          onChange={handleNameChange}
          label="Tên luồng hoạt động"
          placeholder="Tên luồng hoạt động"
        />

        {/* Chọn loại workflow */}
        <div className="mt-4">
          <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chọn loại luồng hoạt động</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSelectType(WorkflowTypeEnum.FACEBOOK_ADS)}
              className={clsx(
                "p-2 rounded border text-sm font-medium flex text-left gap-3",
                localType === WorkflowTypeEnum.FACEBOOK_ADS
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

        {/* Cấu hình riêng cho Facebook Ads */}
        {localType === WorkflowTypeEnum.FACEBOOK_ADS && (
          <>
            <p className="mt-4 text-[0.775rem] text-slate-600 leading-relaxed tracking-tight">
              Luồng này sẽ tự động lấy danh sách quảng cáo từ các tài khoản Facebook Ads liên kết và
              đánh giá hiệu suất. Hệ thống sẽ <span className="font-medium">scale/clone</span> quảng
              cáo hiệu quả hoặc <span className="font-medium">tạm dừng</span> quảng cáo kém để tối
              ưu chiến dịch.
            </p>
            <WorkflowFacebookAds workflow={selectedWorkflow} setWorkflow={setSelectedWorkflow} />
          </>
        )}
      </div>
    </div>
  )
}
