"use client"

import type { FacebookPagePost } from "@/features/facebook/types"
import Image from "next/image"
import { LuLoader as Loader } from "react-icons/lu"

interface ChatPostDetailProps {
	postDetail: FacebookPagePost | null | undefined
	isLoading: boolean
}

export function ChatPostDetail({ postDetail, isLoading }: ChatPostDetailProps) {
	if (isLoading) {
		return (
			<div className="flex items-center gap-2 text-slate-500 text-sm mb-4">
				<Loader className="w-4 h-4 animate-spin" />
				<span>Đang tải bài viết...</span>
			</div>
		)
	}

	if (!postDetail) {
		return null
	}

	return (
		<div className="flex flex-col gap-2 max-w-[70%] mb-4">
			{/* Post content */}
			<div className="bg-white rounded-lg border border-slate-200 p-3">
				{postDetail.message && (
					<div className="text-sm text-slate-700 mb-2 whitespace-pre-wrap">
						{postDetail.message}
					</div>
				)}

				{postDetail.full_picture && (
					<div className="rounded-md overflow-hidden mb-2">
						<Image
							src={postDetail.full_picture}
							alt="Post image"
							className="w-full h-auto object-cover"
							unoptimized
						/>
					</div>
				)}

				{/* Post stats */}
				<div className="flex items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
					{postDetail.reactions?.summary?.total_count !== undefined && (
						<div>{postDetail.reactions.summary.total_count} lượt thích</div>
					)}
					{postDetail.comments?.summary?.total_count !== undefined && (
						<div>{postDetail.comments.summary.total_count} bình luận</div>
					)}
					{postDetail.shares?.count !== undefined && (
						<div>{postDetail.shares.count} lượt chia sẻ</div>
					)}
				</div>

				{/* Post link */}
				{postDetail.permalink_url && (
					<a
						href={postDetail.permalink_url}
						target="_blank"
						rel="noopener noreferrer"
						className="text-xs text-blue-600 hover:text-blue-700 mt-2 inline-block"
					>
						Xem bài viết trên Facebook
					</a>
				)}
			</div>
		</div>
	)
}

