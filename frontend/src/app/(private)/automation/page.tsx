"use client";

import { ReactFlowProvider } from "reactflow";
import WorkflowHeader from "./components/header";
import WorkflowSidebar from "./components/sidebar";
import Workflow from "./components/workflow";

export default function AnimationPage() {
  return (
    <ReactFlowProvider>
      <div className="h-screen-minus-header flex">
        <div className="flex-1 flex flex-col">
          <WorkflowHeader />
          <Workflow />
        </div>
        <WorkflowSidebar />
      </div>
    </ReactFlowProvider>
  );
}
