"use client"

import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import clsx from "clsx"
import { CircleX } from "lucide-react"
import { memo, useEffect } from "react"
import LazyPreview from "./LazyPreview"

export interface UploadFile {
	file: File
	adMetadata: AdMetadata
	previewUrl: string
}

export interface AdMetadata {
	title: string
	content: string
	timeRun?: Date
	useGlobal: boolean
}

interface FileCardProps {
	fileData: UploadFile
	index: number
	onChange: (index: number, field: keyof AdMetadata, value?: string | Date) => void
	onCardChange: (index: number, value: AdMetadata) => void
	onRemove: (index: number) => void
	onToggleGlobal: (index: number, value: boolean) => void
	globalConfig: AdMetadata
}

const FileCard = memo(function FileCard({
	fileData,
	index,
	onChange,
	onCardChange,
	onRemove,
	onToggleGlobal,
	globalConfig,
}: FileCardProps) {
	const { adMetadata } = fileData;

	useEffect(() => {
		if (adMetadata.useGlobal) {
			onCardChange(index, globalConfig)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [globalConfig, onCardChange, index])

	return (
		<div>
			<div className="px-4 relative flex justify-between items-center">
				<div
					className={clsx(
						"relative w-[75%] h-[28px] flex items-center pt-0.5",
						"rounded-tl-lg",
						"bg-primary-bg px-2.5 z-[2]",
						// after pseudo
						"after:content-[''] after:absolute",
						"after:top-[0] after:bottom-[0] after:right-[-25px]",
						"after:w-[50px] after:z-[-1] after:bg-primary-bg",
						"after:rounded-tr-[10px]",
						"after:[transform:skew(50deg,0)]"
					)}
				>
					<span className="text-xs font-semibold text-primary leading-none">
						Quảng cáo #{index + 1}
					</span>
				</div>
				<button
					type="button"
					tabIndex={-1}
					onClick={() => onRemove(index)}
					className="rounded-full text-red-800 hover:text-red-800"
				>
					<CircleX size={18} />
				</button>
			</div>
			<div className="relative border border-line rounded-md p-4 space-y-3 bg-white">

				<LazyPreview type={fileData.file.type} src={fileData.previewUrl} alt={fileData.file.name} />

				<label className="flex items-center gap-2 text-sm">
					<input
						type="checkbox"
						checked={adMetadata.useGlobal}
						onChange={(e) => onToggleGlobal(index, e.target.checked)}
					/>
					Dùng cấu hình chung
				</label>

				<div>
					<BaseTextInput
						label="Tiêu đề"
						value={adMetadata.title}
						disabled={adMetadata.useGlobal}
						onChange={(value) => onChange(index, "title", value)}
					/>
				</div>
				<div>
					<BaseTextarea
						label="Nội dung"
						value={adMetadata.content}
						disabled={adMetadata.useGlobal}
						onChange={(value) => onChange(index, "content", value)}
					/>
				</div>
				<div>
					<DateTimePicker
						label="Thời gian chạy"
						defaultValue={adMetadata.timeRun}
						disabled={adMetadata.useGlobal}
						onChange={(value) => onChange(index, "timeRun", value ?? undefined)}
					/>
				</div>
			</div>
		</div>
	)
})

export default FileCard
