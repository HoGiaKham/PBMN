"use client"

import IconButton from "@/components/common/button/IconButton"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { showToast } from "@/components/common/ToastMessage"
import { removeSchedulers } from "@/features/workflow/services/workflow.service"
import { ScheduleType } from "@/features/workflow/types"
import { useSchedulerJobsQuery } from "@/hooks/queries/useSchedulerJobsQuery"
import { useWorkflowsQuery } from "@/hooks/queries/useWorkflowsQuery"
import { RefreshCcw } from "lucide-react"
import { useState } from "react"
import JobCard from "./sheduler-job/JobCard"
import WorkflowTable from "./sheduler-job/WorkflowTable"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"

export default function SchedulerJobs() {
  const {
    data: jobs = [],
    refetch: refetchJobs,
    isLoading: loadingJobs,
    isRefetching: refetchingJobs,
  } = useSchedulerJobsQuery()

  const {
    data: workflows = [],
    refetch: refetchWorkflows,
    isLoading: loadingWorkflows,
    isRefetching: refetchingWorkflows,
  } = useWorkflowsQuery()

  const showing = useDelayedLoading(
    loadingJobs || loadingWorkflows || refetchingJobs || refetchingWorkflows,
  )

  const [selectedWorkflowId, setSelectedWorkflowId] = useState<number | null>(null)
  const [selectedScheduleType, setSelectedScheduleType] = useState<ScheduleType | null>(null)

  const workflowMap = new Map(workflows.map((wf) => [wf.repeatJobKey, wf]))

  const handleRefetch = async () => {
    await Promise.all([refetchJobs(), refetchWorkflows()])
  }

  const handleRemoveSchedulers = async (repeatJobKey: string) => {
    try {
      const resposne = await removeSchedulers(repeatJobKey)
      if (!resposne.success) throw new Error(resposne.data)
      handleRefetch()
      showToast({
        status: "success",
        type: "SUCCESS",
        title: "Xóa quy trình tự động",
        content: `Quy trình tự động ${repeatJobKey} đã được xóa khỏi hệ thống`,
      })
    } catch {
      showToast({
        status: "failed",
        type: "ERROR",
        title: "Xóa quy trình tự động",
        content: `Xóa quy trình ${repeatJobKey} thất bại.`,
      })
    }
  }

  // Sort: job có workflow lên trước, orphan xuống sau
  const sortedJobs = [...jobs].sort((a, b) => {
    const aHasWorkflow = workflowMap.has(a.key)
    const bHasWorkflow = workflowMap.has(b.key)
    return Number(bHasWorkflow) - Number(aHasWorkflow)
  })

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-md text-slate-700 leading-none">
          Quản lý công việc tự động (Redis Scheduler Jobs)
        </h3>
        <IconButton onClick={handleRefetch} disabled={showing}>
          <RefreshCcw size={16} />
          Tải dữ liệu mới
        </IconButton>
      </div>

      <div className="space-y-3 grid grid-cols-[70%_1fr] space-x-3 relative">
        <TableLoadingOverlay show={showing} />
        <section>
          <WorkflowTable
            workflows={workflows}
            jobs={jobs}
            selectedWorkflowId={selectedWorkflowId ?? undefined}
            onSelect={(wf) => {
              setSelectedWorkflowId(wf.id)
              setSelectedScheduleType(wf.scheduleType)
            }}
          />
        </section>

        <section>
          <div className="grid grid-cols-1 gap-3">
            {sortedJobs.map((job) => {
              const wf = workflowMap.get(job.key)
              const isHighlighted =
                (wf && wf.id === selectedWorkflowId) ||
                (!job.pattern && selectedScheduleType === ScheduleType.RUN_IMMEDIATELY)

              return (
                <JobCard
                  key={job.key}
                  job={job}
                  workflow={wf}
                  highlighted={isHighlighted}
                  onDelete={!wf ? handleRemoveSchedulers : undefined}
                />
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
