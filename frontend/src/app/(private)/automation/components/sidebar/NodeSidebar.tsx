"use client"

import { useMemo } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import { MyNodeData, MyNodeDataTypeEnum } from "../types"
import { ActionNodeSidebar } from "./node-sidebars/ActionNodeSidebar"
import { ConditionNodeSidebar } from "./node-sidebars/ConditionNodeSidebar"

export default function NodeSidebar() {
  const { selectedNode } = useWorkflow()

  const data: MyNodeData | undefined = useMemo(
    () => selectedNode?.data || undefined,
    [selectedNode],
  )

  if (!data) return null

  if (data.type === MyNodeDataTypeEnum.CONDITION) {
    return <ConditionNodeSidebar data={data} />
  }

  if (data.type === MyNodeDataTypeEnum.ACTION) {
    return <ActionNodeSidebar data={data} />
  }

  return null
}
