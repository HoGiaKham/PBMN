"use client"

import clsx from "clsx"
import {
  LuArrowBigLeftDash as ArrowBigLeftDash,
  LuArrowBigRightDash as ArrowBigRightDash,
  LuArrowLeft as ArrowLeft,
} from "react-icons/lu"
import { useCallback, useMemo } from "react"
import { useWorkflow } from "../../WorkflowProvider"
import { MyNodeDataTypeEnum } from "@/features/workflow/types"
import NodeSidebar from "./NodeSidebar"
import RootSidebar from "./RootSidebar"

export default function WorkflowSidebar() {
  const { selectedWorkflow, selectedNode, isSidebarOpen, setIsSidebarOpen, setSelectedNode } =
    useWorkflow()

  const isActionOrCondition = useMemo(() => {
    return (
      selectedNode?.data?.type === MyNodeDataTypeEnum.ACTION ||
      selectedNode?.data?.type === MyNodeDataTypeEnum.CONDITION
    )
  }, [selectedNode?.data?.type])

  const handleBack = useCallback(
    (e: any) => {
      e.preventDefault()
      setSelectedNode(null)
    },
    [setSelectedNode],
  )

  return (
    <aside
      className={clsx(
        "absolute top-0 right-0 h-full w-[600px] border-l border-line bg-white transition-transform shadow-lg z-50 duration-500",
        isSidebarOpen ? "translate-x-0" : "translate-x-full",
      )}
    >
      <button
        className={clsx(
          "absolute top-1/2 right-full z-50 bg-primary-bg shadow-lg text-primary px-2 py-3 rounded-l-df -translate-y-1/2",
        )}
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
      >
        {isSidebarOpen ? <ArrowBigRightDash size={19} /> : <ArrowBigLeftDash size={19} />}
      </button>

      <div className="h-full overflow-y-auto custom-scrollbar">
        {isActionOrCondition && (
          <div className="px-4 py-5 border-b border-line">
            <button
              type="button"
              tabIndex={-1}
              className="flex items-center gap-2 text-[0.825rem] font-semibold"
              onClick={handleBack}
            >
              <ArrowLeft size={18} />
              Quay lại
            </button>
          </div>
        )}
        <div className="flex-1">
          {isActionOrCondition && <NodeSidebar />}
          {!isActionOrCondition && selectedWorkflow && (
            <RootSidebar selectedWorkflow={selectedWorkflow} />
          )}
        </div>
      </div>
    </aside>
  )
}
