"use client"

import { useCallback, useState } from "react"
import { LuPaperclip as Paperclip } from "react-icons/lu"
import PageAttachmentModal from "../../upload-file-modal/PageAttachmentModal"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"
import type { MessageAttachment } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import { mapToMessageAttachment } from "@/lib/server/mapToMessageAttachment"

interface ChatFileSelectorProps {
  pageId?: string
  accessToken?: string
  onAttachmentsSelected: (attachments: Array<MessageAttachment>) => void
}

export default function ChatFileSelector({
  pageId,
  accessToken,
  onAttachmentsSelected,
}: ChatFileSelectorProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleConfirm = useCallback(
    async (selectedFiles: UnifiedMediaFile[]) => {
      if (selectedFiles.length > 0) {
        // Convert UnifiedMediaFile → MessageAttachment
        const messageAttachments = selectedFiles.map(mapToMessageAttachment)
        onAttachmentsSelected(messageAttachments)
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
