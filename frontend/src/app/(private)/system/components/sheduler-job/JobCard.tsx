"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import { SchedulerJobInfo } from "@/features/workflow/types"
import clsx from "clsx"
import { Trash2 } from "lucide-react"

interface JobCardProps {
  job: SchedulerJobInfo
  workflow?: { id: number; name: string } | null
  highlighted?: boolean
  onDelete?: (key: string) => void
}

export default function JobCard({ job, workflow, highlighted, onDelete }: JobCardProps) {
  return (
    <div
      className={clsx(
        "relative border border-line rounded-df p-3 transition",
        highlighted ? "bg-primary-bg border-primary" : "bg-slate-50 hover:bg-slate-100",
      )}
    >
      {onDelete && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2">
          <SingleIconButton
            variant="danger"
            type="button"
            onClick={() => onDelete(job.key)}
            icon={<Trash2 size={18} />}
          />
        </div>
      )}

      <div className="space-y-2 text-xs text-slate-700">
        <div className="grid grid-cols-[25%_1fr]">
          <span className="font-medium">Workflow</span>
          <span>{workflow ? workflow.name : job.pattern ? "-" : "System Job"}</span>
        </div>

        <div className="grid grid-cols-[25%_1fr]">
          <span className="font-medium">Key</span>
          <span>{job.key}</span>
        </div>

        <div className="grid grid-cols-[25%_1fr]">
          <span className="font-medium">Pattern</span>
          <span>{job.pattern || "-"}</span>
        </div>

        <div className="grid grid-cols-[25%_1fr]">
          <span className="font-medium">Lần chạy tiếp theo</span>
          <span>{job.next ? new Date(job.next).toLocaleString() : "-"}</span>
        </div>
      </div>
    </div>
  )
}
