"use client"

import { useCallback, useState } from "react"
import { LuPaperclip as Paperclip } from "react-icons/lu"
import PageAttachmentModal from "../upload-file-modal/PageAttachmentModal"
import { UnifiedMediaFile } from "../upload-file-modal/UploadFileModal"

interface ChatFileSelectorProps {
	pageId?: string
	accessToken?: string
	onAttachmentsSelected: (attachments: Array<{ id: string; type: "image" | "video" | "audio" | "file" | "template"; name?: string }>) => void
}

export default function ChatFileSelector({
	pageId,
	accessToken,
	onAttachmentsSelected,
}: ChatFileSelectorProps) {
	const [isModalOpen, setIsModalOpen] = useState(false)

	const handleConfirm = useCallback(
		async (selectedFiles: UnifiedMediaFile[]) => {
			// UnifiedMediaFile từ FacebookPageAttachments đã được upload lên Facebook
			// Chỉ cần convert sang format attachments để gửi message
			const attachments = selectedFiles.map((file) => ({
				id: String(file.id), // Facebook attachment ID
				type: file.mimeType?.startsWith("image/")
					? "image"
					: file.mimeType?.startsWith("video/")
						? "video"
						: file.mimeType?.startsWith("audio/")
							? "audio"
							: "file" as "image" | "video" | "audio" | "file",
				name: file.name,
			}))

			if (attachments.length > 0) {
				onAttachmentsSelected(attachments)
			}

			setIsModalOpen(false)
		},
		[onAttachmentsSelected],
	)

	return (
		<>
			{/* Trigger Button */}
			<button
				type="button"
				onClick={() => setIsModalOpen(true)}
				className="p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
				title="Đính kèm file"
			>
				<Paperclip size={20} />
			</button>

			{/* File Selection Modal */}
			{pageId && accessToken && (
				<PageAttachmentModal
					isOpen={isModalOpen}
					onClose={() => setIsModalOpen(false)}
					onChange={handleConfirm}
					multiple={true}
					pageId={pageId}
					accessToken={accessToken}
				/>
			)}
		</>
	)
}

