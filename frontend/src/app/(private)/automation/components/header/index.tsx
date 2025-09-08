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
import { useMemo } from "react"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import { MyEdgeData } from "../types"
import { initialNodes } from "../workflow"

export default function WorkflowHeader() {
  const router = useRouter()
  const { getNodes, getEdges } = useReactFlow()
  const { workflows, selectedWorkflow, setSelectedWorkflow, refreshWorkflows } = useWorkflow()

  const workflowOptions = useMemo(
    () => [
      ...workflows.map((wf: Workflow) => ({
        label: wf.name,
        value: wf.id,
      })),
    ],
    [workflows],
  )

  const handleSaveWorkflow = async () => {
    const nodes = getNodes()
    const edges = getEdges()

    try {
      const response = await createOrUpdateWorkflow({
        id: selectedWorkflow?.id,
        name: selectedWorkflow?.name || "New Workflow",
        isRunning: selectedWorkflow?.isRunning,
        nodes,
        edges,
      } as Workflow)

      // Chuẩn hoá đối tượng workflow trả về (tuỳ service của bạn)
      const wf: Workflow =
        ((response as any)?.id ?? (response as any)?.data ?? (response as any)?.workflow)
          ? (response as any)?.data || (response as any)?.workflow || response
          : response

      const id = (wf as any)?.id
      if (!id) throw new Error("Response không có id workflow")

      // Cập nhật list & state (tuỳ ý)
      setSelectedWorkflow(wf)
      refreshWorkflows()
      showToast({
        status: "success",
        title: "Lưu workflow thành công",
        content: "Thay đổi sẽ được áp dụng cho lần chạy tiếp theo",
      })
      // Redirect tới trang automation?id=<id>
      router.push(`/automation?id=${id}`)
    } catch (error) {
      console.error("Save workflow error:", error)
      showToast({
        status: "failed",
        title: "Lưu workflow thất bại",
        content: "Có lỗi xảy ra. Vui lòng thử lại sau",
      })
    }
  }

  const handleCreateWorkflow = async () => {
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
      router.push(`/automation?id=${id}`)
      refreshWorkflows()
    } catch (error) {
      console.error("Save workflow error:", error)
      showToast({
        status: "failed",
        title: "Tạo workflow thất bại",
        content: "Có lỗi xảy ra. Vui lòng thử lại sau",
      })
    }
  }

  const handleDeleteWorkflow = async () => {
    try {
      if (!selectedWorkflow) return
      const id = selectedWorkflow.id

      // (tuỳ chọn) xác nhận xoá
      if (!confirm(`Bạn chắc chắn muốn xoá workflow #${id}?`)) return

      // gọi API xoá (hard delete)
      const result = await deleteWorkflow(id) // có thể trả 204 hoặc { id }

      // cập nhật danh sách
      await refreshWorkflows()

      // nếu workflow đang được chọn vừa bị xoá -> reset & điều hướng
      if (selectedWorkflow?.id === id) {
        setSelectedWorkflow(null)
        router.replace("/automation")
      } else {
        showToast({
          status: "success",
          title: "Xóa workflow thành công",
          content: "Thay đổi sẽ được áp dụng cho lần chạy tiếp theo",
        })
        // nếu không phải workflow đang chọn, có thể chỉ cần thông báo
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
    try {
      const result = await runWorkflow()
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
          className="!outline-none px-3 py-1.5 bg-primary font-semibold text-white rounded text-sm"
        >
          Tạo mới
        </button>
      </div>

      <div className="flex items-center gap-2">
        {selectedWorkflow && (
          <button
            type="button"
            tabIndex={-1}
            onClick={handleDeleteWorkflow}
            className="!outline-none pl-2.5 pr-5 py-2 leading-none bg-red-800 font-semibold text-white rounded text-sm flex items-center gap-2.5"
          >
            <Trash size={17} />
            <span className="leading-none relative top-[1px]">
              Xóa workflow
            </span>
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          onClick={handleRunWorkflow}
          className="!outline-none pl-2.5 pr-5 py-2 leading-none bg-primary font-semibold text-white rounded text-sm flex items-center gap-2.5"
        >
          <Rocket size={17} />
          <span className="leading-none relative top-[1px]">
            Run workflow
          </span>
        </button>

        {selectedWorkflow && (
          <button
            type="button"
            tabIndex={-1}
            onClick={handleSaveWorkflow}
            className="!outline-none pl-2.5 pr-5 py-2 leading-none bg-primary font-semibold text-white rounded text-sm flex items-center gap-2.5"
          >
            <Save size={17} />
            <span className="leading-none relative top-[1px]">
              Lưu thay đổi
            </span>
          </button>
        )}
      </div>
    </header>
  )
}
