"use client"

import { AdBatch, AdJob, AdJobLog } from "@/features/marketing/ads-creator/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import { Dot } from "lucide-react"
import React from "react"

interface BatchDetailProps {
	batch: AdBatch
}

export default function BatchDetail({ batch }: BatchDetailProps) {
	return (
		<div className="w-[80vw] h-[85vh] overflow-auto custom-scrollbar">
			<div className="p-4 gap-3 grid grid-cols-3">
				<div className="text-[0.9rem] text-slate-700">
					<strong>Batch ID:</strong> {batch.id}
				</div>
				<div className="text-[0.9rem] text-slate-700">
					<strong>Trạng thái:</strong> {batch.status}
				</div>
				<div className="text-[0.9rem] text-slate-700">
					<strong>Tổng:</strong> {batch.total}
				</div>
				<div className="text-[0.9rem] text-slate-700">
					<strong>Hoàn thành:</strong> {batch.done}
				</div>
				<div className="text-[0.9rem] text-slate-700">
					<strong>Thất bại:</strong> {batch.failed}
				</div>
				<div className="text-[0.9rem] text-slate-700">
					<strong>Ngày tạo:</strong> {formatDate(batch.createdAt, "HH:mm dd/MM/yyyy")}
				</div>
				<div className="text-[0.9rem] text-slate-700">
					<strong>Cập nhật:</strong> {formatDate(batch.updatedAt, "HH:mm dd/MM/yyyy")}
				</div>
			</div>

			<JobTable jobs={batch.jobs || []} />
		</div>
	)
}

function JobTable({ jobs }: { jobs: AdJob[] }) {
	if (!jobs.length) return <div>Chưa có job nào.</div>
	return (
		<div className="border-t border-line p-4 grid grid-cols-3 gap-4 text-[0.9rem]">
			{jobs.map((job) => (
				<div
					key={job.id}
					className="relative p-4 border border-line rounded-md hover:border-primary transition-colors duration-200"
				>
					<div className="mb-2 flex justify-between items-center gap-4">
						<div className="text-[0.9rem] font-semibold">
							Quảng cáo {job.id} - <span className="capitalize">{job.status}</span>
						</div>
						<div className="text-sm">
							Attempts: {job.attempts}/{job.maxAttempts}
						</div>
					</div>
					<div className="hidden">
						{job.errorMessage ? (
							<span className="text-red-600">Error: {job.errorMessage}</span>
						) : (
							<span className="text-green-600">OK</span>
						)}
					</div>
					{/* Logs dạng danh sách step */}
					<JobLogs logs={job.logs || []} />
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
										"block w-2 h-2 rounded-full bg-primary",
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
							<div className="font-medium h-[25px] leading-none flex items-center justify-between">
								{log.message}
								<span className="text-xs text-slate-500">
									{formatDate(log.createdAt, "HH:mm dd/MM/yyyy")}
								</span>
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
