"use client"

import { useWorkflow } from "../../WorkflowProvider"
import NodeSidebar from "./NodeSidebar"
import EdgeSidebar from "./EdgeSidebar"

export default function WorkflowSidebar() {
  const { selectedNode, selectedEdge } = useWorkflow()

  if (!selectedNode && !selectedEdge) {
    return (
      <aside className="border-l border-line bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-500">Chưa chọn node hoặc edge nào</p>
      </aside>
    )
  }

  return (
    <aside className="w-[800px] border-l border-line bg-slate-50 max-h-full overflow-y-scroll custom-scrollbar">
      {selectedNode && <NodeSidebar />}
      {selectedEdge && <EdgeSidebar />}
    </aside>
  )
}
