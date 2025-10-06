"use client"

import { useState } from "react"
import IconButton from "@/components/common/button/IconButton"
import SearchInput from "@/components/common/form/SearchInput"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import { FolderCog } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { createGroupChannelChat } from "@/features/group-channel-chat/services/group-channel-chat.service"
import { toast } from "sonner"

export interface ChannelListProps {
	onGroupCreated?: () => void
}

export default function ChannelList({ onGroupCreated }: ChannelListProps) {
	const { data: channels } = useChannelsQuery({ isActive: true })
	const [selectedIds, setSelectedIds] = useState<number[]>([])

	const toggleSelect = (channelId: number) => {
		setSelectedIds((prev) =>
			prev.includes(channelId)
				? prev.filter((id) => id !== channelId)
				: [...prev, channelId]
		)
	}

	const handleGroupPages = async () => {
		if (selectedIds.length === 0) {
			toast.error("Vui lòng chọn ít nhất một trang để gộp")
			return
		}

		const name = prompt("Nhập tên nhóm trang") || "Nhóm trang mới"
		try {
			await createGroupChannelChat({
				name,
				description: "",
				channelIds: selectedIds,
			})
			toast.success("Tạo nhóm trang thành công")
			setSelectedIds([])
			onGroupCreated?.()
		} catch (err) {
			console.error(err)
			toast.error("Có lỗi khi tạo nhóm")
		}
	}

	return (
		<div>
			<div className="mb-3 flex items-center justify-between">
				<div className="flex items-center gap-3">
					<SearchInput className="w-[400px]" />
					<p className="text-sm font-semibold">{channels?.length ?? 0} trang đã được kết nối</p>
				</div>
				<div>
					<IconButton
						type="button"
						tabIndex={-1}
						variant="outline"
						size="sm"
						onClick={handleGroupPages}
					>
						<FolderCog size={16} />
						Gộp trang
					</IconButton>
				</div>
			</div>

			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
				{channels?.map((item) => {
					const isChecked = selectedIds.includes(item.id)
					return (
						<div
							key={item.id}
							onClick={() => toggleSelect(item.id)} // ✅ click toàn div để chọn
							className={`cursor-pointer block bg-white rounded-df p-2 border ${
								isChecked ? "border-primary" : "border-line hover:border-primary"
							}`}
						>
							<div className="flex gap-3 pl-1 items-center">
								<input
									type="checkbox"
									checked={isChecked}
									onChange={() => toggleSelect(item.id)}
									onClick={(e) => e.stopPropagation()} // ✅ tránh double toggle khi click trực tiếp checkbox
									className="accent-primary cursor-pointer"
								/>
								<div className="flex gap-3 flex-1 items-start">
									<Image
										src={`https://graph.facebook.com/v23.0/${item.providerId}/picture?type=large`}
										alt={`${item.accountId} avatar`}
										width={50}
										height={50}
										className="min-w-[50px] max-h-[50px] rounded-sm"
									/>
									<div className="flex flex-col">
										<Link
											href={`chat/${item.id}`}
											onClick={(e) => e.stopPropagation()} // ✅ chặn click lan lên div
											className="font-semibold text-[0.85rem] text-slate-900 leading-normal mb-1 line-clamp-1 hover:text-primary hover:underline"
										>
											{item.providerName}
										</Link>
										<div className="text-[0.775rem] text-slate-700 font-medium mb-1">
											ID: {item.providerId}
										</div>
									</div>
								</div>
							</div>
						</div>
					)
				})}
			</div>
		</div>
	)
}
