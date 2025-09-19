"use client"

import Button from "@/components/common/button/Button"
import { AdBatch, AdBatchStatus, AdJob, AdJobLog, JobStatus } from "@/features/marketing/ads-creator/types"
import { formatDate } from "@/lib/server"
import { QueryObserverResult, RefetchOptions } from "@tanstack/react-query"
import clsx from "clsx"
import { Airplay, CheckCircle2, CircleCheckBig, CircleDot, CircleDotDashed, Clock, Copy, Loader2, XCircle } from "lucide-react"
import React, { useState } from "react"

interface BatchDetailProps {
  batch?: AdBatch
  refetch: (options?: RefetchOptions | undefined) => Promise<QueryObserverResult<AdBatch, Error>>
  loading: boolean
}

export default function BatchDetail({ batch, refetch, loading }: BatchDetailProps) {
  if (!batch) {
    return <div className="">Không tìm thấy dữ liệu</div>
  }

  return (
    <div className="w-[70vw] h-[85vh] relative flex">
      <div className="p-4 bg-slate-50 border-r border-line flex-1">
        <div className="flex items-center justify-between gap-1 text-[0.8rem]">
        </div>
        <div className="flex items-start justify-between mb-5">
          <div className="text-[0.8rem] space-y-2">
            <div>
              <span className="font-medium">Ngày tạo:</span>{" "}
              {formatDate(batch.createdAt, "HH:mm dd/MM/yyyy")}
            </div>
            <div>
              <span className="font-medium">Cập nhật:</span>{" "}
              {formatDate(batch.updatedAt, "HH:mm dd/MM/yyyy")}
            </div>
            <div className="text-[0.8rem]">
              <span className="font-medium">Batch ID:</span> {batch.id}
            </div>
          </div>
          <Button variant="secondary" onClick={() => refetch()} className="">
            Tải lại dữ liệu
          </Button>
        </div>
        <div className="">
          <BatchStatus status={batch.status} />
          <div className="w-full rounded bg-slate-200 h-4 overflow-hidden">
            {/* Hoàn thành */}
            <div
              className="h-full bg-green-700 inline-block transition-[width] duration-700 ease-in-out"
              style={{ width: `${(batch.done / batch.total) * 100}%` }}
            />
            {/* Thất bại */}
            <div
              className="h-full bg-red-700 inline-block transition-[width] duration-700 ease-in-out"
              style={{ width: `${(batch.failed / batch.total) * 100}%` }}
            />
          </div>

          <div className="flex justify-between text-sm mt-2 font-semibold text-slate-700 text-[0.775rem] mb-3">
            <div>
              <span className="">{batch.total}</span> Tổng
            </div>
            <div>
              <span className="text-green-700 ">{batch.done}</span> Hoàn thành
            </div>
            <div>
              <span className="text-red-700 ">{batch.failed}</span> Thất bại
            </div>
          </div>
        </div>
      </div>
      <div className="w-max overflow-y-auto custom-scrollbar">
        <JobTable batch={batch} jobs={batch.jobs || []} />
      </div>
    </div>
  )
}

function JobTable({ batch, jobs }: { batch: AdBatch, jobs: AdJob[] }) {
  if (!jobs.length) return <div>Chưa có job nào.</div>
  return (
    <div className="p-4 w-full text-[0.9rem]">
      {jobs.map((job) => (
        <div key={job.id} className="relative flex w-full pb-3">
          <div className="w-max flex flex-col justify-center items-end gap-2">
            <div className="relative h-[35px] flex items-center justify-center">
              <div className="text-[0.775rem] mr-4 min-w-max leading-none">
                {formatDate(job.createdAt, "HH:mm:ss dd/MM/yyyy")}
              </div>
              <JobStatusIcon status={job.status} />
            </div>
            <div className="w-[35px] h-full flex justify-center">
              <p className={clsx("w-[1px] h-full bg-line")} />
            </div>
          </div>
          <div className="flex-1 w-[750px] pl-4">
            <div className="flex items-center justify-between h-[35px] w-full">
              <div className="text-[0.85rem] font-semibold leading-none">
                Quảng cáo {batch.id} - {job.id}
              </div>
              <span className="text-[0.775rem] leading-none font-medium pr-1">
                Lần thực hiện: {job.attempts}/{job.maxAttempts}
              </span>
            </div>
            <div className="px-4 py-3 border border-line rounded-sm w-full">
              <JobLogs logs={job.logs || []} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function JobLogs({ logs }: { logs: AdJobLog[] }) {
  if (!logs.length) return <div className="font-medium text-sm text-center py-2">Không có ghi nhận</div>
  return (
    <div className="w-full max-w-full">
      <div className="w-full">
        {logs.map((log) => (
          <div key={log.id} className="flex relative pl-6 ml-1 max-w-full pb-6">
            {/* Status indicator */}
            <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center">
              <div className="w-[25px] h-[25px] flex items-center justify-center">
                <span
                  className={clsx(
                    "inline-block h-1.5 w-1.5 rounded-full bg-primary",
                    "ring-2 ring-primary ring-offset-2 ring-offset-white"
                  )}
                />
              </div>
              <div className="flex-1 flex justify-center w-[2px] bg-primary h-full" />
            </div>
            <div className="flex-1 w-full max-w-full ml-2.5">
              <div className="flex gap-3.5">
                <span className="min-w-max text-xs text-slate-500 h-[25px] flex items-center leading-none">
                  {formatDate(log.createdAt, "HH:mm:ss dd/MM/yyyy")}
                </span>
                <div className="font-medium ">
                  <p className="text-[0.8rem] text-slate-700 h-[25px] leading-none flex items-center">
                    {log.message}
                  </p>
                  <div className="text-[0.8rem] text-slate-700">
                    <LogDescription log={log} />
                  </div>
                </div>
              </div>
              {log.meta && (
                <div className="hidden w-full max-w-full overflow-hidden">
                  <pre className="bg-slate-50 text-xs p-2 rounded mt-1 overflow-auto custom-scrollbar">
                    {JSON.stringify(log.meta, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const jobStatusConfig: Record<
  JobStatus,
  {
    label: string;
    badgeClass: string;
    icon: React.ReactElement;
    iconClass: string
  }
> = {
  pending: {
    label: "Đang chờ",
    badgeClass: "bg-yellow-100 text-yellow-800",
    icon: <Clock size={17} />,
    iconClass: "bg-yellow-50 border-yellow-200 text-yellow-600",
  },
  running: {
    label: "Đang chạy",
    badgeClass: "bg-blue-100 text-blue-800",
    icon: <Loader2 size={17} className="animate-spin" />,
    iconClass: "bg-blue-50 border-blue-200 text-blue-600",
  },
  failed: {
    label: "Thất bại",
    badgeClass: "bg-red-100 text-red-800",
    icon: <XCircle size={17} />,
    iconClass: "bg-red-50 border-red-200 text-red-600",
  },
  succeeded: {
    label: "Thành công",
    badgeClass: "bg-green-100 text-green-800",
    icon: <CircleCheckBig size={18} />,
    iconClass: "bg-green-50 border-green-200 text-green-600",
  },
};

function JobStatusIcon({ status }: { status: JobStatus }) {
  const { icon, iconClass } = jobStatusConfig[status];

  return (
    <div
      className={`h-[35px] w-[35px] rounded-full flex items-center justify-center border ${iconClass}`}
    >
      {icon}
    </div>
  );
}

export function LogDescription({ log }: { log: AdJobLog }) {
  const id = log.meta?.id;

  if (!id) return null;

  switch (log.step) {
    case "CREATE_CAMPAIGN":
      return (
        <span className="h-[25px] inline-flex items-center">
          Chiến dịch mới đã được tạo với ID {id && <CopyableId id={id} />}
        </span>
      );
    case "CREATE_ADSET":
      return (
        <span className="h-[25px] inline-flex items-center">
          Nhóm quảng cáo mới đã được tạo với ID {id && <CopyableId id={id} />}
        </span>
      );
    case "CREATE_AD":
      return (
        <span className="h-[25px] inline-flex items-center">
          Quảng cáo mới đã được tạo với ID {id && <CopyableId id={id} />}
        </span>
      );
    default:
      return null;
  }

}
function CopyableId({ id }: { id: string | number }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(String(id));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <span className="h-[25px] inline-flex items-center gap-1 px-1.5 ml-2 py-0.5 text-[0.775rem] font-mono bg-slate-50 border border-gray-300">
      {id}
      <button
        onClick={handleCopy}
        className="ml-1 text-gray-500 hover:text-gray-700"
        title="Copy ID"
      >
        <Copy size={12} />
      </button>
      {copied && (
        <span className="ml-1 text-green-600 text-[10px]">Copied!</span>
      )}
    </span>
  );
}


const statusMap: Record<
  AdBatchStatus,
  { label: string; color: string }
> = {
  pending: { label: "Chờ xử lý", color: "text-gray-600 bg-gray-100" },
  running: { label: "Đang chạy", color: "text-blue-700 bg-blue-100" },
  partial_failed: { label: "Lỗi một phần", color: "text-yellow-700 bg-yellow-100" },
  failed: { label: "Thất bại", color: "text-red-700 bg-red-100" },
  succeeded: { label: "Thành công", color: "text-green-800 bg-green-100" },
};
function BatchStatus({ status }: { status: AdBatchStatus }) {
  const s = statusMap[status];

  return (
    <div className="flex items-center gap-2 mb-3 text-[0.8rem]">
      <span className="font-medium">Trạng thái:</span>
      <span
        className={`inline-flex items-center rounded-full px-2 py-0.5 text-sm font-semibold ${s.color}`}
      >
        {s.label}
      </span>
    </div>
  );
}