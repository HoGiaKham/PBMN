import { SchedulerJobInfo, Workflow } from "@/features/workflow/types"

interface Props {
  workflows: Workflow[]
  jobs: SchedulerJobInfo[]
  selectedWorkflowId?: number
  onSelect: (wf: Workflow) => void
}

export default function WorkflowTable({ workflows, jobs, selectedWorkflowId, onSelect }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-line rounded-md text-[0.825rem]">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-3 py-2 text-left font-semibold text-slate-700 border-b border-line">
              Quy trình (Workflow)
            </th>
            <th className="px-3 py-2 text-left font-semibold text-slate-700 border-b border-line">
              Lịch chạy
            </th>
            <th className="px-3 py-2 text-left font-semibold text-slate-700 border-b border-line">
              Thời gian
            </th>
            <th className="px-3 py-2 text-left font-semibold text-slate-700 border-b border-line">
              Hệ thống
            </th>
          </tr>
        </thead>
        <tbody>
          {workflows.map((wf) => {
            const job = wf.repeatJobKey && jobs.find((j) => j.key === wf.repeatJobKey)
            const isSelected = selectedWorkflowId && Number(selectedWorkflowId) === wf.id

            return (
              <tr
                key={wf.id}
                onClick={() => onSelect(wf)}
                className={`border-b border-line last:border-0 cursor-pointer transition ${
                  isSelected ? "bg-blue-50" : "hover:bg-gray-50"
                }`}
              >
                <td className="px-3 py-2 font-medium">
                  <p>{wf.name}</p>
                  <p className="text-[0.775rem]">ID: {wf.id}</p>
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    {/* Schedule type */}
                    {wf.scheduleType === "RUN_IMMEDIATELY" ? (
                      <span className="px-2 py-0.5 rounded bg-gray-200 text-gray-700 text-xs font-semibold">
                        Thủ công
                      </span>
                    ) : job ? (
                      <span className="px-2 py-0.5 rounded bg-success-bg text-success text-xs font-semibold">
                        Hợp lệ
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-danger-bg text-danger text-xs font-semibold">
                        Thiếu
                      </span>
                    )}

                    {/* Running status */}
                    {wf.isRunning ? (
                      <span className="px-2 py-0.5 rounded bg-primary-bg text-primary text-xs font-semibold">
                        Đang chạy
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-xs font-semibold">
                        Không hoạt động
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 text-slate-600">{wf.time || "(none)"}</td>
                <td className="px-3 py-2 text-slate-600">
                  <div className="mb-1">ID: {wf.jobId || "(none)"}</div>
                  <div className="">Key: {wf.repeatJobKey || "(none)"}</div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
