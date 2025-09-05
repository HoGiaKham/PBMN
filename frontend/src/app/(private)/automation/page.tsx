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
        <div className="h-screen-minus-header flex-col relative">
          <WorkflowHeader />
          <div className="flex-1 h-screen-workflow relative">
            <div className="h-full">
              <Workflow />
            </div>
            <WorkflowSidebar />
          </div>
        </div>
      </WorkflowProvider>
    </ReactFlowProvider>
  )
}
