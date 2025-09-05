"use client"

import { useWorkflow } from "../../WorkflowProvider"
import NodeSidebar from "./NodeSidebar"
import EdgeSidebar from "./EdgeSidebar"
import clsx from "clsx"
import { useState } from "react"
import { ArrowBigLeftDash, ArrowBigRightDash } from "lucide-react"

export default function WorkflowSidebar() {
  const { selectedNode, selectedEdge } = useWorkflow()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)


  return (
    <aside
      className={clsx(
        "absolute top-0 right-0 h-full w-[1000px] border-l border-line bg-slate-50 transition-transform duration-300 shadow-lg z-50 duration-500",
        isSidebarOpen ? "translate-x-0" : "translate-x-full"
      )}
    >
      <button
        className={clsx(
          "absolute top-1/2 right-full z-50 bg-primary-bg shadow-lg text-primary px-2 py-3 rounded-l-df -translate-y-1/2"
        )}
        onClick={() => setIsSidebarOpen((prev) => !prev)}
      >
        {isSidebarOpen ? <ArrowBigRightDash size={19} /> : <ArrowBigLeftDash size={19} />}
      </button>

      <div className="max-h-full overflow-y-scroll custom-scrollbar">
        {selectedNode && <NodeSidebar />}
        {selectedEdge && <EdgeSidebar />}
        {!selectedNode && !selectedEdge && (
          <div className="flex items-center justify-center h-full p-10">
            <p className="text-sm text-slate-500">Chưa chọn node hoặc edge nào</p>
          </div>
        )}
      </div>
    </aside>
  )
}
