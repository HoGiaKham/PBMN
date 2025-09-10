"use client"

import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import {
  createOrUpdateWorkflow,
  deleteWorkflow,
  runWorkflow,
} from "@/features/workflow/services/workflow.service"
import { Workflow } from "@/features/workflow/types"
import { Rocket, Save, Trash } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useMemo, useState } from "react"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import { MyEdgeData } from "@/features/workflow/types"
import { initialNodes } from "../workflow"
import clsx from "clsx"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"

export default function WorkflowHeader() {
  const router = useRouter()
  const { getNodes, getEdges } = useReactFlow()
  const { workflows, selectedWorkflow, setSelectedWorkflow, refreshWorkflows } = useWorkflow()

  const [isSaving, setIsSaving] = useState(false)

  const workflowOptions = useMemo(
    () =>
      workflows.map((wf: Workflow) => ({
        label: wf.name,
        value: wf.id,
      })),
    [workflows],
  )

  const handleSaveWorkflow = async () => {
    if (isSaving || !selectedWorkflow) return
    setIsSaving(true)

    const nodes = getNodes()
    const edges = getEdges()

    try {
      const response = await createOrUpdateWorkflow({
        ...selectedWorkflow,
        id: selectedWorkflow.id,
        name: selectedWorkflow.name || "New Workflow",
        nodes,
        edges,
      } as Workflow)

      const wf: Workflow =
        ((response as any)?.id ?? (response as any)?.data ?? (response as any)?.workflow)
          ? (response as any)?.data || (response as any)?.workflow || response
          : response

      const id = (wf as any)?.id
      if (!id) throw new Error("Response không có id workflow")

      setSelectedWorkflow(wf)
      refreshWorkflows()
      showToast({
        status: "success",
        title: "Lưu workflow thành công",
        content: "Thay đổi sẽ được áp dụng cho lần chạy tiếp theo",
      })
    } catch (error) {
      console.error("Save workflow error:", error)
      showToast({
        status: "failed",
        title: "Lưu workflow thất bại",
        content: "Có lỗi xảy ra. Vui lòng thử lại sau",
      })
    } finally {
      setIsSaving(false) // ✅ enable lại nút
    }
  }

  const handleCreateWorkflow = async () => {
    if (isSaving) return
    setIsSaving(true)

    const nodes = initialNodes
    const edges = [] as MyEdgeData[]

    try {
      const response = await createOrUpdateWorkflow({
        name: "New Workflow",
        nodes,
        edges,
      } as any)

      const id = (response as any)?.id
      if (!id) throw new Error("Response không có id workflow")

      showToast({
        status: "success",
        title: "Tạo workflow thành công",
        content: "Thay đổi sẽ được áp dụng cho lần chạy tiếp theo",
      })
      refreshWorkflows()
    } catch (error) {
      console.error("Save workflow error:", error)
      showToast({
        status: "failed",
        title: "Tạo workflow thất bại",
        content: "Có lỗi xảy ra. Vui lòng thử lại sau",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteWorkflow = async () => {
    try {
      if (!selectedWorkflow) return
      const id = selectedWorkflow.id
      if (!confirm(`Bạn chắc chắn muốn xoá workflow #${id}?`)) return

      const result = await deleteWorkflow(id)
      await refreshWorkflows()

      if (selectedWorkflow?.id === id) {
        setSelectedWorkflow(null)
        router.replace("/automation")
      } else {
        showToast({
          status: "success",
          title: "Xóa workflow thành công",
          content: "Thay đổi sẽ được áp dụng cho lần chạy tiếp theo",
        })
        console.log("Deleted workflow:", result ?? { id })
      }
    } catch (error) {
      console.error("Delete workflow error:", error)
      showToast({
        status: "failed",
        title: "Xóa workflow thất bại",
        content: "Có lỗi xảy ra. Vui lòng thử lại sau",
      })
    }
  }

  const handleChangeWorkflow = (workflowId: number | string) => {
    const wf = workflows.find((w) => w.id === Number(workflowId)) || null
    setSelectedWorkflow(wf)
  }

  const handleRunWorkflow = async () => {
    if (!selectedWorkflow?.id) return
    try {
      const result = await runWorkflow([selectedWorkflow?.id])
      if (result.success) {
        showToast({
          status: "success",
          title: "Chạy workflow thành công",
          content: "Workflow đã được khởi chạy. Kiểm tra logs để biết thêm thông tin",
        })
      } else {
        showToast({
          status: "failed",
          title: "Chạy workflow thất bại",
          content: "Có lỗi xảy ra. Vui lòng thử lại sau",
        })
      }
    } catch (error) {
      console.log(error)
      showToast({
        status: "failed",
        title: "Chạy workflow thất bại",
        content: "Có lỗi xảy ra. Vui lòng thử lại sau",
      })
    }
  }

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

  return (
    <header className="flex items-center justify-between px-3 py-3 border-b border-line bg-white gap-2">
      {/* Dropdown chọn workflow */}
      <div className="flex items-center gap-2">
        <div className="min-w-[300px]">
          <AdvancedSelectDropdown<number>
            options={workflowOptions}
            value={selectedWorkflow?.id ?? null}
            onChange={handleChangeWorkflow}
            placeholder="Chọn workflow"
          />
        </div>
        <button
          type="button"
          tabIndex={-1}
          onClick={handleCreateWorkflow}
          disabled={isSaving}
          className={clsx(
            "!outline-none px-3 py-1.5 font-semibold rounded text-sm",
            isSaving ? "bg-gray-400 text-white cursor-not-allowed" : "bg-primary text-white",
          )}
        >
          Tạo mới
        </button>
      </div>

      <div className="flex items-center gap-2">
        {selectedWorkflow && (
          <>
            <ToggleSwitch
              label={selectedWorkflow.isRunning ? "Đang hoạt động" : "Tạm ẩn"}
              checked={selectedWorkflow.isRunning}
              onChange={(val) => {
                handleStatusChange(val)
              }}
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={handleDeleteWorkflow}
              className="!outline-none pl-2.5 pr-5 py-2 leading-none bg-red-800 font-semibold text-white rounded text-sm flex items-center gap-2.5"
            >
              <Trash size={17} />
              <span className="leading-none relative top-[1px]">Xóa workflow</span>
            </button>
          </>
        )}

        <button
          type="button"
          tabIndex={-1}
          onClick={handleRunWorkflow}
          className="!outline-none pl-2.5 pr-5 py-2 leading-none bg-primary font-semibold text-white rounded text-sm flex items-center gap-2.5"
        >
          <Rocket size={17} />
          <span className="leading-none relative top-[1px]">Run workflow</span>
        </button>

        {selectedWorkflow && (
          <button
            type="button"
            tabIndex={-1}
            onClick={handleSaveWorkflow}
            disabled={isSaving}
            className={clsx(
              "!outline-none pl-2.5 pr-5 py-2 leading-none font-semibold text-white rounded text-sm flex items-center gap-2.5",
              isSaving ? "bg-gray-400 cursor-not-allowed" : "bg-primary",
            )}
          >
            <Save size={17} />
            <span className="leading-none relative top-[1px]">
              {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
            </span>
          </button>
        )}
      </div>
    </header>
  )
}
