"use client"

import { ReactFlowProvider } from "reactflow"
import WorkflowHeader from "./components/header"
import WorkflowSidebar from "./components/sidebar"
import Workflow from "./components/workflow"
import { WorkflowProvider } from "./WorkflowProvider"

export default function AnimationPage() {
  return (
    <ReactFlowProvider>
      <WorkflowProvider>
        <div className="h-screen-minus-header flex">
          <div className="flex-1 flex flex-col">
            <WorkflowHeader />
            <Workflow />
          </div>
          <WorkflowSidebar />
        </div>
      </WorkflowProvider>
    </ReactFlowProvider>
  )
}
