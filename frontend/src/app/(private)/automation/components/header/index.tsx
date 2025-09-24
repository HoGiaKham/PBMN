"use client"

import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { showToast } from "@/components/common/ToastMessage"
import {
  createOrUpdateWorkflow,
  deleteWorkflow,
  runWorkflow,
} from "@/features/workflow/services/workflow.service"
import { MyEdgeData, Workflow } from "@/features/workflow/types"
import clsx from "clsx"
import {
  AlarmClockPlus,
  CircleFadingPlus,
  DiamondPlus,
  FunnelPlus,
  GitPullRequestCreateArrow,
  Rocket,
  Save,
  Trash2,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useMemo, useState } from "react"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import { initialNodes } from "../workflow"
import Button from "@/components/common/button/Button"
import IconButton from "@/components/common/button/IconButton"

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
        metadata: {
          workflowType: selectedWorkflow.metadata?.workflowType,
          facebookAdsConfig: selectedWorkflow.metadata?.facebookAdsConfig,
        },
      } as Workflow)

      if (!response.id) throw new Error("Response không có id workflow")

      setSelectedWorkflow(response)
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
      setIsSaving(false)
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

      setSelectedWorkflow(response)
      refreshWorkflows()
      showToast({
        status: "success",
        title: "Tạo workflow thành công",
        content: "Thay đổi sẽ được áp dụng cho lần chạy tiếp theo",
      })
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

  const handleCloneWorkflow = async () => {
    if (isSaving) return
    setIsSaving(true)

    try {
      if (!selectedWorkflow) {
        showToast({
          status: "failed",
          title: "Clone thất bại",
          content: "Không có workflow nào được chọn để clone",
        })
        return
      }

      const nodes = getNodes()
      const edges = getEdges()

      const response = await createOrUpdateWorkflow({
        name: `Bản sao của ${selectedWorkflow.name || "Workflow"}`,
        nodes,
        edges,
        metadata: {
          workflowType: selectedWorkflow.metadata?.workflowType,
          facebookAdsConfig: selectedWorkflow.metadata?.facebookAdsConfig,
        },
      } as Workflow)

      const id = (response as any)?.id
      if (!id) throw new Error("Response không có id workflow")

      setSelectedWorkflow(response)
      refreshWorkflows()
      showToast({
        status: "success",
        title: "Clone workflow thành công",
        content: "Một bản sao workflow đã được tạo mới",
      })
    } catch (error) {
      console.error("Clone workflow error:", error)
      showToast({
        status: "failed",
        title: "Clone workflow thất bại",
        content: "Có lỗi xảy ra. Vui lòng thử lại sau",
      })
    } finally {
      setIsSaving(false)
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
        <div className="min-w-[300px] max-w-[300px]">
          <AdvancedSelectDropdown<number>
            options={workflowOptions}
            value={selectedWorkflow?.id ?? null}
            onChange={handleChangeWorkflow}
            placeholder="Chọn workflow"
          />
        </div>
        <IconButton
          type="button"
          tabIndex={-1}
          onClick={handleCreateWorkflow}
          disabled={isSaving}
        >
          <AlarmClockPlus size={19} />
          Tạo tiến trình mới
        </IconButton>
        <Button
          type="button"
          tabIndex={-1}
          onClick={handleCloneWorkflow}
          disabled={isSaving}
        >
          Nhân bản tiến trình
        </Button>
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
              className="mr-4"
            />
            <IconButton
              type="button"
              tabIndex={-1}
              onClick={handleDeleteWorkflow}
              variant="danger"
            >
              <Trash2 size={17} />
              Xóa workflow
            </IconButton>
          </>
        )}

        <IconButton
          type="button"
          tabIndex={-1}
          onClick={handleRunWorkflow}
        >
          <Rocket size={16} />
          Run workflow
        </IconButton>

        {selectedWorkflow && (
          <IconButton
            type="button"
            tabIndex={-1}
            onClick={handleSaveWorkflow}
            disabled={isSaving}
          >
            <Save size={17} />
            Lưu thay đổi
          </IconButton>
        )}
      </div>
    </header>
  )
}
