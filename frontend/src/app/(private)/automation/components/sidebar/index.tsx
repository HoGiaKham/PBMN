"use client"

import clsx from "clsx"
import { ArrowBigLeftDash, ArrowBigRightDash, ArrowLeft } from "lucide-react"
import { useCallback } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import EdgeSidebar from "./EdgeSidebar"
import NodeSidebar from "./NodeSidebar"
import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import { Workflow } from "@/features/workflow/types"
import { formatDate } from "@/lib/server"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"

export default function WorkflowSidebar() {
  const {
    selectedWorkflow,
    setSelectedWorkflow,
    selectedNode,
    selectedEdge,
    isSidebarOpen,
    setIsSidebarOpen,
    setSelectedEdge,
    setSelectedNode,
  } = useWorkflow()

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

  const handleStatusChange = useCallback(
    (val: boolean) => {
      if (!selectedWorkflow) return
      setSelectedWorkflow({
        ...selectedWorkflow,
        isRunning: val,
      } as Workflow)
    },
    [setSelectedWorkflow, selectedWorkflow],
  )

  const handleBack = useCallback(
    (e: any) => {
      e.preventDefault()
      setSelectedEdge(null)
      setSelectedNode(null)
    },
    [setSelectedEdge, setSelectedNode],
  )

  return (
    <aside
      className={clsx(
        "absolute top-0 right-0 h-full w-[600px] border-l border-line bg-white transition-transform shadow-lg z-50 duration-500",
        isSidebarOpen ? "translate-x-0" : "translate-x-full",
      )}
    >
      <button
        className={clsx(
          "absolute top-1/2 right-full z-50 bg-primary-bg shadow-lg text-primary px-2 py-3 rounded-l-df -translate-y-1/2",
        )}
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
      >
        {isSidebarOpen ? <ArrowBigRightDash size={19} /> : <ArrowBigLeftDash size={19} />}
      </button>

      <div className="h-full overflow-y-auto custom-scrollbar">
        {(selectedNode || selectedEdge) && (
          <div className="px-4 py-5 border-b border-line">
            <button
              type="button"
              tabIndex={-1}
              className="flex items-center gap-2 text-[0.825rem] font-semibold"
              onClick={handleBack}
            >
              <ArrowLeft size={18} />
              Quay lại
            </button>
          </div>
        )}
        <div className="flex-1">
          {selectedNode && <NodeSidebar />}
          {selectedEdge && <EdgeSidebar />}
          {!selectedNode && !selectedEdge && selectedWorkflow && (
            <div className="p-4">
              <div className="flex items-center justify-between gap-5 text-[0.8rem] font-semibold text-slate-700 mb-5">
                <ToggleSwitch
                  label={selectedWorkflow.isRunning ? "Đang hoạt động" : "Tạm ẩn"}
                  checked={selectedWorkflow.isRunning}
                  onChange={(val) => {
                    handleStatusChange(val)
                  }}
                />
                <div className="flex items-center justify-end gap-4">
                  {selectedWorkflow.createdAt && (
                    <p>Ngày tạo: {formatDate(selectedWorkflow.createdAt)}</p>
                  )}
                  {selectedWorkflow.updatedAt && (
                    <p>Cập nhật lần cuối: {formatDate(selectedWorkflow.updatedAt)}</p>
                  )}
                </div>
              </div>

              <BaseTextInput
                label="ID"
                value={String(selectedWorkflow.id) ?? ""}
                className="mb-3"
                disabled
              />
              <BaseTextInput
                value={selectedWorkflow.name ?? ""}
                label="Tên workflow"
                onDebouncedChange={handleNameChange}
                placeholder="Tên workflow"
              />

              <div className="mt-3">
                <div className={clsx(BASE_LABEL_CLASS, "mb-1")}>Metadata:</div>
                <div className="p-2 border border-line font-medium rounded bg-slate-50 text-xs whitespace-pre-wrap  ">
                  {JSON.stringify(selectedWorkflow.metadata, null, 2)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
