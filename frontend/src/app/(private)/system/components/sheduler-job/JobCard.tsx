"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { Workflow, SchedulerJobInfo } from "@/features/workflow/types"
import clsx from "clsx"
import { LuTrash2 as Trash2 } from "react-icons/lu"

interface JobCardProps {
  job: SchedulerJobInfo
  workflows: Workflow[]
  highlighted?: boolean
  onSelect?: () => void
  onDelete?: (key: string) => void
}

export default function JobCard({ job, workflows, highlighted, onSelect, onDelete }: JobCardProps) {
  return (
    <div
      onClick={onSelect}
      className={clsx(
        "relative border border-line rounded-df p-3 transition cursor-pointer",
        highlighted ? "bg-blue-50 border-primary" : "bg-slate-50 hover:bg-slate-100",
      )}
    >
      <div className="absolute right-2 top-1/2 -translate-y-1/2">
        <SingleIconButton
          variant="danger"
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete?.(job.key)
          }}
          icon={<Trash2 size={18} />}
        />
      </div>

      <div className="space-y-2 text-[0.825rem] text-slate-700">
        <div className="grid grid-cols-[25%_1fr] gap-8">
          <span className="font-semibold">Workflows</span>
          <div>
            {workflows.length > 0
              ? workflows.map((wf) => (
                  <p key={wf.id} className="">
                    {wf.name}
                  </p>
                ))
              : "Không có workflow"}
          </div>
        </div>

        <div className="grid grid-cols-[25%_1fr] gap-8">
          <span className="font-semibold">Key</span>
          <span>{job.key}</span>
        </div>

        <div className="grid grid-cols-[25%_1fr] gap-8">
          <span className="font-semibold">Thời gian</span>
          <span>{job.pattern || "-"}</span>
        </div>

        <div className="grid grid-cols-[25%_1fr] gap-8">
          <span className="font-semibold">Lần chạy tiếp theo</span>
          <span>{job.next ? new Date(job.next).toLocaleString() : "-"}</span>
        </div>
      </div>
    </div>
  )
}
