"use client"

import Button from "@/components/common/button/Button"
import { AdBatch, AdJob, AdJobLog } from "@/features/marketing/ads-creator/types"
import { formatDate } from "@/lib/server"
import { QueryObserverResult, RefetchOptions } from "@tanstack/react-query"
import clsx from "clsx"
import { Airplay } from "lucide-react"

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
      <div className="p-4 bg-slate-50 w-[400px] min-w-[400px]">
        <div className="bg-white shadow rounded-md p-4">
          <div className="flex justify-between">
            <h3 className="text-base font-semibold mb-3">Thông tin Batch</h3>
            <Button variant="primary" onClick={() => refetch()}>
              Tải lại dữ liệu
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-sm text-slate-700">
            <div>
              <span className="font-medium">Batch ID:</span> {batch.id}
            </div>
            <div>
              <span className="font-medium">Trạng thái:</span> {batch.status}
            </div>
            <div>
              <span className="font-medium">Tổng:</span> {batch.total}
            </div>
            <div>
              <span className="font-medium">Hoàn thành:</span> {batch.done}
            </div>
            <div>
              <span className="font-medium">Thất bại:</span> {batch.failed}
            </div>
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
      </div>
      <div className="flex-1 overflow-auto custom-scrollbar">
        <JobTable jobs={batch.jobs || []} />
      </div>
    </div>
  )
}

function JobTable({ jobs }: { jobs: AdJob[] }) {
  if (!jobs.length) return <div>Chưa có job nào.</div>
  return (
    <div className="p-4 grid grid-cols-1 gap-2 text-[0.9rem]">
      {jobs.map((job) => (
        <div key={job.id} className="relative flex gap-4">
          <div className="flex flex-col justify-center items-center gap-2">
            <div className="h-[35px] flex items-center justify-center">
              <div className="h-[35px] w-[35px] bg-slate-50 border border-line rounded-full flex items-center justify-center">
                <Airplay size={15} />
              </div>
            </div>
            <p className={clsx("w-[2px] h-full rounded-full bg-primary")} />
          </div>
          <div className="flex-1">
            <div className="relative flex justify-between items-center gap-4">
              <div className="flex items-center">
                <div className="flex items-center text-[0.9rem] font-semibold h-[35px] ">
                  Quảng cáo {job.id} - <span className="capitalize">{job.status}</span>
                  <span className="text-sm">
                    Attempts: {job.attempts}/{job.maxAttempts}
                  </span>
                </div>
              </div>
            </div>
            <div className="p-4 border border-line">
              <JobLogs logs={job.logs || []} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function JobLogs({ logs }: { logs: AdJobLog[] }) {
  if (!logs.length) return <div className="mt-2 text-sm">Không có log.</div>
  return (
    <div className="w-full max-w-full">
      <div className="w-full">
        {logs.map((log) => (
          <div key={log.id} className="flex relative pl-6 max-w-full pb-6">
            {/* Status indicator */}
            <div className="absolute left-0 top-0 bottom-0">
              <div className="absolute left-0 top-0 w-[10px] h-[25px] flex items-center justify-center">
                <p
                  className={clsx(
                    "w-2 h-2 rounded-full bg-primary",
                    // log.status === "success"
                    // 	? "bg-green-700"
                    // 	: log.status === "error"
                    // 		? "bg-red-700"
                    // 		: "bg-blue-700",
                  )}
                />
              </div>
              <div className="flex justify-center w-[10px] h-full pt-[25px]">
                <p className={clsx("w-[2px] h-full rounded-full bg-primary")} />
              </div>
            </div>
            <div className="flex-1 w-full max-w-full">
              <div className="font-medium h-[25px] leading-none flex items-center gap-2">
                <span className="min-w-max text-xs text-slate-500">
                  {formatDate(log.createdAt, "HH:mm dd/MM/yyyy")}
                </span>
                {log.message}
              </div>
              <div className="w-full max-w-full overflow-hidden">
                {log.meta && (
                  <pre className="bg-slate-50 text-xs p-2 rounded mt-1 overflow-auto custom-scrollbar">
                    {JSON.stringify(log.meta, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
