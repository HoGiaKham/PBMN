"use client"

import clsx from "clsx"
import { ArrowBigLeftDash, ArrowBigRightDash } from "lucide-react"
import { useWorkflow } from "../../WorkflowProvider"
import EdgeSidebar from "./EdgeSidebar"
import NodeSidebar from "./NodeSidebar"
import { useEffect } from "react"

export default function WorkflowSidebar() {
  const { selectedNode, selectedEdge, isSidebarOpen, setIsSidebarOpen } = useWorkflow()

  useEffect(() => {
    console.log(1, selectedNode);
  }, [selectedNode])

  return (
    <aside
      className={clsx(
        "absolute top-0 right-0 h-full w-[400px] border-l border-line bg-slate-50 transition-transform shadow-lg z-50 duration-500",
        isSidebarOpen ? "translate-x-0" : "translate-x-full"
      )}
    >
      <button
        className={clsx(
          "absolute top-1/2 right-full z-50 bg-primary-bg shadow-lg text-primary px-2 py-3 rounded-l-df -translate-y-1/2"
        )}
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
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
