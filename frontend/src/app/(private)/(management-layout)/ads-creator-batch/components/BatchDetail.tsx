"use client"

import Button from "@/components/common/button/Button"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import type {
  AdBatch,
  AdJob,
  AdJobLog,
  JobStatus,
  LogStatus,
} from "@/features/marketing/ads-creator/types"
import { formatDate } from "@/lib/server"
import type { QueryObserverResult, RefetchOptions } from "@tanstack/react-query"
import clsx from "clsx"
import {
  LuBriefcase,
  LuCircleCheckBig,
  LuClock,
  LuCopy,
  LuImage,
  LuInfo,
  LuLayers,
  LuLoader,
  LuMegaphone,
  LuUpload,
  LuCircleX,
} from "react-icons/lu"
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
    <div className="w-max h-[85vh] relative flex">
      <TableLoadingOverlay show={loading} text="Đang tải dữ liệu" />
      <div className="w-max overflow-y-auto custom-scrollbar">
        <div className="p-4 border-b border-line">
          <div className="mb-2 flex items-center justify-between gap-4 text-[0.775rem]">
            <Button variant="secondary" onClick={() => refetch()} className="">
              Tải lại dữ liệu
            </Button>
            <div className="flex items-center gap-4">
              <div>
                <span className="font-medium">Ngày tạo:</span>{" "}
                {formatDate(batch.createdAt, "HH:mm dd/MM/yyyy")}
              </div>
              <div>
                <span className="font-medium">Cập nhật:</span>{" "}
                {formatDate(batch.updatedAt, "HH:mm dd/MM/yyyy")}
              </div>
            </div>
          </div>
          <div className="flex-1">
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
            <div className="flex justify-between text-sm mt-2 font-medium tracking-tight text-slate-700 text-[0.825rem]">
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
        <JobTable batch={batch} jobs={batch.jobs || []} />
      </div>
    </div>
  )
}

function JobTable({ batch, jobs }: { batch: AdBatch; jobs: AdJob[] }) {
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
          <div className="flex-1 w-[900px] pl-4">
            <div className="flex items-center justify-between h-[35px] w-full mb-1.5">
              <div className="text-[0.85rem] font-semibold leading-none">
                Quảng cáo {batch.id} - {job.id}
              </div>
              <span className="text-[0.775rem] leading-none font-medium pr-1">
                Lần thực hiện: {job.attempts}/{job.maxAttempts}
              </span>
            </div>
            <div className="px-4 py-3 border border-line rounded-sm w-full">
              <JobLogs logs={job.logs || []} batch={batch} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function JobLogs({ batch, logs }: { batch: AdBatch; logs: AdJobLog[] }) {
  if (!logs.length)
    return <div className="font-medium text-sm text-center py-2">Không có ghi nhận</div>

  const lastTime = logs[logs.length - 1]?.createdAt

  return (
    <div className="w-full max-w-full">
      <div className="w-full">
        {logs.map((log) => (
          <div key={log.id} className="flex relative pl-8 ml-1 max-w-full pb-6">
            {/* Status indicator */}
            <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center">
              <div className="w-[34px] h-[34px] flex items-center justify-center relative z-[1]">
                <LogStatusIndicator step={log.step} status={log.status} />
              </div>
              <div className="flex-1 flex justify-center w-[1px] bg-line h-full -my-2" />
            </div>
            <div className="flex-1 w-full max-w-full ml-2.5">
              <div className="flex gap-3.5">
                <span className="min-w-max text-xs text-slate-500 h-[34px] flex items-center leading-none">
                  {formatDate(log.createdAt, "HH:mm:ss dd/MM/yyyy")}
                </span>
                <div className="font-medium">
                  <p className="text-[0.8rem] text-slate-700 h-[34px] leading-none flex items-center">
                    {log.message}
                  </p>
                  <div className="text-[0.8rem] text-slate-700">
                    <LogDescription log={log} />
                  </div>
                </div>
              </div>
              {/* {log.meta && (
                <div className="hidden w-full max-w-full overflow-hidden">
                  <pre className="bg-slate-50 text-xs p-2 rounded mt-1 overflow-auto custom-scrollbar">
                    {JSON.stringify(log.meta, null, 2)}
                  </pre>
                </div>
              )} */}
            </div>
          </div>
        ))}
        {lastTime && (
          <div className="flex relative pl-8 ml-1 max-w-full">
            <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center">
              <div className="w-[34px] h-[34px] flex items-center justify-center">
                <div
                  className={clsx(
                    "h-[30px] w-[30px] rounded-full flex items-center justify-center border",
                    "bg-green-50 border-green-200 text-green-600",
                  )}
                  title="Kết thúc xử lý"
                >
                  <LuCircleCheckBig size={16} />
                </div>
              </div>
              {/* không có đường thẳng nối xuống */}
            </div>
            <div className="flex-1 w-full max-w-full ml-2.5">
              <div className="flex gap-3.5">
                <span className="min-w-max text-xs text-slate-500 h-[25px] flex items-center leading-none">
                  {formatDate(lastTime, "HH:mm:ss dd/MM/yyyy")}
                </span>
                <div className="font-medium">
                  <p className="text-[0.8rem] text-slate-700 h-[25px] leading-none flex items-center">
                    {batch.status === "running"
                      ? "Đang xử lý"
                      : batch.status === "pending"
                        ? "Tạm dừng xử lý"
                        : "Kết thúc xử lý"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const jobStatusConfig: Record<
  JobStatus,
  {
    label: string
    badgeClass: string
    icon: React.ReactElement
    iconClass: string
  }
> = {
  pending: {
    label: "Đang chờ",
    badgeClass: "bg-yellow-100 text-yellow-800",
    icon: <LuClock size={17} />,
    iconClass: "bg-yellow-50 border-yellow-200 text-yellow-600",
  },
  running: {
    label: "Đang chạy",
    badgeClass: "bg-blue-100 text-blue-800",
    icon: <LuLoader size={17} className="animate-spin" />,
    iconClass: "bg-blue-50 border-blue-200 text-blue-600",
  },
  failed: {
    label: "Thất bại",
    badgeClass: "bg-red-100 text-red-800",
    icon: <LuCircleX size={19} />,
    iconClass: "bg-red-50 border-red-200 text-red-600",
  },
  succeeded: {
    label: "Thành công",
    badgeClass: "bg-green-100 text-green-800",
    icon: <LuCircleCheckBig size={18} />,
    iconClass: "bg-green-50 border-green-200 text-green-600",
  },
}

function JobStatusIcon({ status }: { status: JobStatus }) {
  const { icon, iconClass } = jobStatusConfig[status]

  return (
    <div
      className={`h-[35px] w-[35px] rounded-full flex items-center justify-center border ${iconClass}`}
    >
      {icon}
    </div>
  )
}

export function LogDescription({ log }: { log: AdJobLog }) {
  const id = log.meta?.id

  if (!id) return null

  switch (log.step) {
    case "CREATE_CAMPAIGN":
      return (
        <span className="h-[25px] inline-flex items-center">
          Chiến dịch mới đã được tạo với ID {id && <CopyableId id={id} />}
        </span>
      )
    case "CREATE_ADSET":
      return (
        <span className="h-[25px] inline-flex items-center">
          Nhóm quảng cáo mới đã được tạo với ID {id && <CopyableId id={id} />}
        </span>
      )
    case "CREATE_AD":
      return (
        <span className="h-[25px] inline-flex items-center">
          Quảng cáo mới đã được tạo với ID {id && <CopyableId id={id} />}
        </span>
      )
    default:
      return null
  }
}
function CopyableId({ id }: { id: string | number }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(String(id))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <span className="h-[25px] inline-flex items-center gap-1 px-1.5 ml-2 py-0.5 text-[0.775rem] font-mono bg-slate-50 border border-gray-300">
      {id}
      <button
        onClick={handleCopy}
        className="ml-1 text-gray-500 hover:text-gray-700"
        title="Copy ID"
      >
        <LuCopy size={12} />
      </button>
      {copied && <span className="ml-1 text-green-600 text-[10px]">Copied!</span>}
    </span>
  )
}

const logStatusConfig: Record<LogStatus, { iconWrapper: string; text: string }> = {
  success: {
    iconWrapper: "bg-green-50 border-green-200 text-green-600",
    text: "Thành công",
  },
  error: {
    iconWrapper: "bg-red-50 border-red-200 text-red-600",
    text: "Thất bại",
  },
  info: {
    iconWrapper: "bg-blue-50 border-blue-200 text-blue-600",
    text: "Thông tin",
  },
}

// Định nghĩa icon cho từng step
const logStepConfig: Record<string, React.ReactElement> = {
  UPLOAD_VIDEO: <LuUpload size={16} />,
  UPLOAD_IMAGE: <LuImage size={16} />,
  CREATE_CAMPAIGN: <LuBriefcase size={16} />,
  CREATE_ADSET: <LuLayers size={16} />,
  CREATE_AD: <LuMegaphone size={16} />,
}

// Nếu cần fallback cho step chưa biết
const fallbackIcon = <LuInfo size={16} />

function LogStatusIndicator({ step, status }: { step: string; status: LogStatus }) {
  const s = logStatusConfig[status]
  const icon = logStepConfig[step] || fallbackIcon

  return (
    <div
      className={`h-[30px] w-[30px] rounded-full flex items-center justify-center border ${s.iconWrapper}`}
      title={`${step} - ${s.text}`}
    >
      {icon}
    </div>
  )
}
