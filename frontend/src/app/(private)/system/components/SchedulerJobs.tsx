"use client"

import { SchedulerJobInfo } from "@/features/workflow/types"
import { useSchedulerJobsQuery } from "@/hooks/queries/useSchedulerJobsQuery"
import { useWorkflowsQuery } from "@/hooks/queries/useWorkflowsQuery"
import { useState } from "react"

export default function SchedulerJobs() {
  const { data: jobs = [], refetch: refetchJobs, isFetching: loadingJobs } = useSchedulerJobsQuery()
  const {
    data: workflows = [],
    refetch: refetchWorkflows,
    isFetching: loadingWorkflows,
  } = useWorkflowsQuery()

  const [selectedWorkflowId, setSelectedWorkflowId] = useState<number | null>(null)
  const [selectedScheduleType, setSelectedScheduleType] = useState<string | null>(null)

  // Map workflows theo repeatJobKey để match với jobs
  const workflowMap = new Map(workflows.map((wf) => [wf.repeatJobKey, wf]))

  // Jobs có Workflow (hoặc system job không có pattern)
  const jobsWithWorkflow = jobs.filter(
    (j: SchedulerJobInfo) => workflowMap.has(j.key) || !j.pattern,
  )
  const orphanJobs = jobs.filter((j: SchedulerJobInfo) => !workflowMap.has(j.key))

  const badge = (color: string, text: string) => (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${color}`}>{text}</span>
  )

  const handleRefetch = async () => {
    await Promise.all([refetchJobs(), refetchWorkflows()])
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h3>

        </h3>
        <button
          onClick={handleRefetch}
          disabled={loadingJobs || loadingWorkflows}
          className="px-3 py-1.5 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loadingJobs || loadingWorkflows ? "Đang tải..." : "↻ Refetch"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Workflows */}
        <section className="bg-white space-y-3">
          <h3 className="text-lg font-semibold mb-3">Workflows</h3>
          <div className="grid grid-cols-2 gap-2">
            {workflows.map((wf) => {
              const job = wf.repeatJobKey && jobs.find((j) => j.key === wf.repeatJobKey)
              const isSelected = selectedWorkflowId === wf.id
              return (
                <div
                  key={wf.id}
                  onClick={() => {
                    setSelectedWorkflowId(wf.id)
                    setSelectedScheduleType(wf.scheduleType)
                  }}
                  className={`border rounded-df p-3 cursor-pointer transition ${isSelected ? "bg-blue-50 border-blue-400" : "bg-gray-50 hover:bg-gray-100"
                    }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="font-semibold text-sm">{wf.name}</h4>
                    {wf.scheduleType === "RUN_IMMEDIATELY"
                      ? badge("bg-gray-200 text-gray-700", "Manual")
                      : job
                        ? badge("bg-green-100 text-green-700", "OK")
                        : badge("bg-red-100 text-red-700", "Missing")}
                  </div>
                  <p className="text-xs text-gray-600">ID: {wf.id}</p>
                  <p className="text-xs text-gray-600">Schedule: {wf.scheduleType}</p>
                  <p className="text-xs text-gray-600">Time: {wf.time || "-"}</p>
                  <p className="text-xs text-gray-600 font-mono">RepeatJobKey: {wf.jobId || "-"}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Redis schedulers */}
        <div className="space-y-6">
          {/* Jobs có Workflow */}
          <section className="bg-white rounded-lg space-y-3">
            <h3 className="text-lg font-semibold mb-3">Redis schedulers (có Workflow)</h3>
            {jobsWithWorkflow.length === 0 ? (
              <p className="text-sm text-gray-500">⚠️ Không có job nào match workflow</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {jobsWithWorkflow.map((job) => {
                  const wf = workflowMap.get(job.key)
                  const isHighlighted =
                    (wf && wf.id === selectedWorkflowId) ||
                    (!job.pattern && selectedScheduleType === "RUN_IMMEDIATELY")

                  return (
                    <div
                      key={job.key}
                      className={`border rounded-df p-3 transition ${isHighlighted
                          ? "bg-yellow-50 border-yellow-400"
                          : "bg-gray-50 hover:bg-gray-100"
                        }`}
                    >
                      <h4 className="font-semibold text-sm">{job.name}</h4>
                      <p className="text-xs text-gray-600 font-mono">Key: {job.key}</p>
                      <p className="text-xs text-gray-600">
                        Workflow: {wf ? wf.name : job.pattern ? "-" : "System Job"}
                      </p>
                      <p className="text-xs text-gray-600">Pattern: {job.pattern || "-"}</p>
                      <p className="text-xs text-gray-600">
                        Next: {job.next ? new Date(job.next).toLocaleString() : "-"}
                      </p>
                      <p className="text-xs text-gray-600">
                        Next: {
                          JSON.stringify(job.template, null, 2)
                        }
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Orphan jobs */}
          <section className="bg-white rounded-lg space-y-3">
            <h3 className="text-lg font-semibold mb-3">Orphan Redis Jobs</h3>
            {orphanJobs.length === 0 ? (
              <p className="text-sm text-gray-500">✅ Không có orphan jobs</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {orphanJobs.map((job) => (
                  <div
                    key={job.key}
                    className="border rounded-md p-3 bg-gray-50 hover:bg-gray-100 transition"
                  >
                    <h4 className="font-semibold text-sm">{job.name}</h4>
                    <p className="text-xs text-gray-600 font-mono">Key: {job.key}</p>
                    <p className="text-xs text-gray-600">Every: {job.every || "-"}</p>
                    <p className="text-xs text-gray-600">Pattern: {job.pattern || "-"}</p>
                    <p className="text-xs text-gray-600">
                      Next: {job.next ? new Date(job.next).toLocaleString() : "-"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
