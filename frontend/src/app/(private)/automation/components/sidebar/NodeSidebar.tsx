"use client"

import { useMemo } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import { MyNodeData, MyNodeDataTypeEnum } from "../types"
import { ActionNodeSidebar } from "./node-sidebars/ActionNodeSidebar"
import { ConditionNodeSidebar } from "./node-sidebars/ConditionNodeSidebar"
import { useReactFlow } from "reactflow"

export default function NodeSidebar() {
  const { selectedNode, setSelectedNode } = useWorkflow()
  const { setNodes } = useReactFlow()

  const data: MyNodeData | undefined = useMemo(
    () => selectedNode?.data || undefined,
    [selectedNode],
  )

  if (!data) return null

  const handleToggleType = () => {
    if (!selectedNode) return

    const newType =
      selectedNode.data.type === MyNodeDataTypeEnum.ACTION
        ? MyNodeDataTypeEnum.CONDITION
        : MyNodeDataTypeEnum.ACTION

    // Cập nhật trong ReactFlow
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id
          ? {
            ...n,
            data: {
              ...n.data,
              type: newType,
            },
          }
          : n,
      ),
    )

    // Cập nhật trong workflow context
    setSelectedNode({
      ...selectedNode,
      data: {
        ...selectedNode.data,
        type: newType,
      },
    })
  }

  return (
    <div className="w-full">
      <div className="flex">

        {/* Nút chuyển đổi type */}
        <button
          onClick={handleToggleType}
          className="w-full px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Chuyển sang{" "}
          {data.type === MyNodeDataTypeEnum.ACTION ? "Condition" : "Action"}
        </button>

      </div>
      {/* Sidebar hiển thị theo type */}
      {data.type === MyNodeDataTypeEnum.CONDITION && (
        <ConditionNodeSidebar data={data} />
      )}
      {data.type === MyNodeDataTypeEnum.ACTION && (
        <ActionNodeSidebar data={data} />
      )}

    </div>
  )
}
