import { BASE_LABEL_CLASS, BaseTextarea } from "@/components/common/form"
import * as React from "react"
import { EmojiTextarea } from "../../form/EmojiTextarea"

type Props = {
  autoFollowUpText: string
  setAutoFollowUpText: (v: string) => void
  reengagementText: string
  setReengagementText: (v: string) => void
  maxLengthAutoFollowUp?: number
  maxLengthReengagement?: number
}

export default function FacebookAutoFollowMessage({
  autoFollowUpText,
  setAutoFollowUpText,
  reengagementText,
  setReengagementText,
  maxLengthAutoFollowUp = 1000,
  maxLengthReengagement = 500,
}: Props) {
  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.825rem] text-slate-700 font-semibold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
        Tin nhắn trao đổi thêm
      </h5>
      <div className="p-4 space-y-7">
        {/* Reengagement */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className={BASE_LABEL_CLASS}>Reengagement message</label>
            <span className="text-xs text-gray-500">
              {reengagementText.length}/{maxLengthReengagement}
            </span>
          </div>

          <EmojiTextarea
            value={reengagementText}
            onChange={(v: string) => v.length <= maxLengthReengagement && setReengagementText(v)}
            placeholder='Hãy nhập tin nhắn trao đổi thêm "Xin chào! Bạn cần hỗ trợ gì thêm không?"'
            hint="Dùng để nhắc khách quay lại sau khi không tương tác một thời gian. Lưu ý chính sách 24h của Messenger."
          />
        </div>

        {/* Auto follow up */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className={BASE_LABEL_CLASS}>Nội dung</label>
            <span className="text-xs text-gray-500">
              {autoFollowUpText.length}/{maxLengthAutoFollowUp}
            </span>
          </div>

          <EmojiTextarea
            value={autoFollowUpText}
            onChange={(v: string) => v.length <= maxLengthAutoFollowUp && setAutoFollowUpText(v)}
            placeholder='Hãy nhập tin nhắn trao đổi thêm "Xin chào! Bạn cần hỗ trợ gì thêm không?"'
            hint="Tin nhắn gửi ngay để tiếp nối hội thoại (xác nhận, gửi link, hướng dẫn…)."
          />
        </div>
      </div>
    </div>
  )
}
