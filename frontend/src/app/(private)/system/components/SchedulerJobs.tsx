"use client"

import { useState } from "react"
import { RefreshCcw } from "lucide-react"
import IconButton from "@/components/common/button/IconButton"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { showToast } from "@/components/common/ToastMessage"
import { removeSchedulers } from "@/features/workflow/services/workflow.service"
import { ScheduleType, Workflow, SchedulerJobInfo } from "@/features/workflow/types"
import { useSchedulerJobsQuery } from "@/hooks/queries/useSchedulerJobsQuery"
import { useWorkflowsQuery } from "@/hooks/queries/useWorkflowsQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import JobCard from "./sheduler-job/JobCard"
import WorkflowTable from "./sheduler-job/WorkflowTable"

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

  // highlight theo repeatJobKey
  const [selectedRepeatJobKey, setSelectedRepeatJobKey] = useState<string | null>(null)

  // group workflows theo repeatJobKey
  const workflowMap = new Map<string, Workflow[]>()
  workflows.forEach((wf) => {
    if (!wf.repeatJobKey) return
    const group = workflowMap.get(wf.repeatJobKey) ?? []
    group.push(wf)
    workflowMap.set(wf.repeatJobKey, group)
  })

  const handleRefetch = async () => {
    await Promise.all([refetchJobs(), refetchWorkflows()])
  }

  const handleRemoveSchedulers = async (repeatJobKey: string) => {
    try {
      const response = await removeSchedulers(repeatJobKey)
      if (!response.success) throw new Error(response.data)
      await handleRefetch()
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

      <div className="relative">
        <TableLoadingOverlay show={showing} />

        {/* Danh sách jobs */}
        <section>
          <div className="grid grid-cols-3 gap-3">
            {sortedJobs.map((job) => {
              const wfGroup = workflowMap.get(job.key) ?? []
              const isHighlighted = selectedRepeatJobKey === job.key

              return (
                <JobCard
                  key={job.key}
                  job={job}
                  workflows={wfGroup}
                  highlighted={isHighlighted}
                  onSelect={() => setSelectedRepeatJobKey(job.key)}
                  onDelete={handleRemoveSchedulers}
                />
              )
            })}
          </div>
        </section>
        
        {/* Bảng workflows */}
        <section className="mt-3">
          <WorkflowTable
            workflows={workflows}
            jobs={jobs}
            selectedRepeatJobKey={selectedRepeatJobKey ?? undefined}
            onSelect={(wf) => setSelectedRepeatJobKey(wf.repeatJobKey || null)}
          />
        </section>

      </div>
    </div>
  )
}
