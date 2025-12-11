"use client"

import { useMemo } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import { MyNodeDataTypeEnum, type MyNodeData } from "@/features/workflow/types"
import { ActionNodeSidebar } from "./node-sidebars/ActionNodeSidebar"
import { ConditionNodeSidebar } from "./node-sidebars/ConditionNodeSidebar"

export default function NodeSidebar() {
  const { selectedNode } = useWorkflow()

  const data: MyNodeData | undefined = useMemo(
    () => selectedNode?.data || undefined,
    [selectedNode],
  )

  if (!data) return null

  return (
    <div className="w-full h-full bg-white">
      {data.type === MyNodeDataTypeEnum.CONDITION && <ConditionNodeSidebar data={data} />}
      {data.type === MyNodeDataTypeEnum.ACTION && <ActionNodeSidebar data={data} />}
    </div>
  )
}
