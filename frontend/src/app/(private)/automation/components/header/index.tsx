"use client"

import { createOrUpdateWorkflow } from "@/features/workflow/services/workflow.service"
import { Workflow } from "@/features/workflow/types"
import { useReactFlow } from "reactflow"
import { useWorkflow } from "../../WorkflowProvider"
import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import { useMemo } from "react"

export default function WorkflowHeader() {
  const { getNodes, getEdges, setNodes, setEdges } = useReactFlow()
  const { workflows, selectedWorkflow, setSelectedWorkflow, refreshWorkflows } = useWorkflow()

  const workflowOptions = useMemo(
    () => [
      { label: "— Bỏ chọn —", value: null as unknown as number },
      ...workflows.map((wf: Workflow) => ({
        label: wf.name,
        value: wf.id,
      })),
    ],
    [workflows],
  )

  const handleSave = async () => {
    const nodes = getNodes()
    const edges = getEdges()

    try {
      await createOrUpdateWorkflow({
        id: selectedWorkflow?.id,
        name: selectedWorkflow?.name || "New Workflow",
        nodes,
        edges,
      } as any)

      alert(
        selectedWorkflow
          ? "Workflow đã được cập nhật thành công!"
          : "Workflow mới đã được tạo thành công!",
      )
      refreshWorkflows()
    } catch (error) {
      console.error("Save workflow error:", error)
      alert("Có lỗi khi lưu workflow")
    }
  }

  const handleChangeWorkflow = (workflowId: number | string) => {
    const wf = workflows.find((w) => w.id === Number(workflowId)) || null
    setSelectedWorkflow(wf)

    if (wf) {
      setNodes(wf.nodes || [])
      setEdges(wf.edges || [])
    } else {
      setNodes([])
      setEdges([])
    }
  }

  return (
    <header className="flex items-center justify-between px-3 py-3 border-b border-line bg-white gap-3">
      {/* Dropdown chọn workflow */}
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
        onClick={handleSave}
        className="!outline-none px-3 py-1.5 bg-blue-600 text-white rounded text-sm"
      >
        {selectedWorkflow ? "Lưu workflow" : "Tạo workflow"}
      </button>
    </header>
  )
}
