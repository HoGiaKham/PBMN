"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form"
import Modal from "@/components/common/modal/Modal"
import { createOrUpdatePageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/services/facebook-page-welcome-message.service"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import clsx from "clsx"
import { Pencil } from "lucide-react"
import { useState } from "react"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"
import { EmojiTextarea } from "../../form/EmojiTextarea"
import { showToast } from "../../ToastMessage"
import FacebookAutoFollowMessage from "./FacebookAutoFollowMessage"
import FacebookCustomerAction from "./FacebookCustomerAction"
import FacebookPageWelcomeTemplatePreview from "./FacebookPageWelcomeTemplatePreview"
import FacebookPageWelcomeTemplates from "./FacebookPageWelcomeTemplates"
import FacebookWelcomeImages from "./FacebookWelcomeImages"
import FacebookWelcomePreview from "./FacebookWelcomePreview"
import FacebookWelcomeVideos from "./FacebookWelcomeVideos"
import PageWelcomeModeSelect from "./PageWelcomeModeSelect"
import { customerActionOptions, PageWelcomeMessageMode } from "./type"
import { useWelcomeMessageState } from "./useWelcomeMessageState" // <— HOOK GỘP

type Props = {
  adChannelId: number
  pageWelcomeMessage: any
  onChange: ({ value, json }: { value?: PageWelcomeMessage; json: string }) => void
}

export default function FacebookPageWelcomeMessages({
  adChannelId,
  pageWelcomeMessage,
  onChange,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const handleClose = () => setIsModalOpen(false)

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
        Mẫu tin nhắn
      </h5>
      <div className="p-4">
        <FacebookPageWelcomeTemplatePreview pageWelcomeMessage={pageWelcomeMessage} />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 leading-none rounded border border-line bg-white pl-2 pr-2.5 py-2 text-[13px] hover:bg-gray-50"
        >
          <Pencil size={14} />
          Tùy chỉnh mẫu tin nhắn
        </button>

        <Modal isOpen={isModalOpen} onClose={handleClose} title="Tin nhắn mẫu">
          <FacebookPageWelcomeMessagesInner
            adChannelId={adChannelId}
            pageWelcomeMessage={pageWelcomeMessage}
            onChange={onChange}
            onClose={handleClose}
            onSuccess={handleClose}
          />
        </Modal>
      </div>
    </div>
  )
}

type InnerProps = {
  adChannelId: number
  pageWelcomeMessage: any
  onChange: ({ value, json }: { value?: PageWelcomeMessage; json: string }) => void
  onClose: () => void
  onSuccess: () => void
}

export function FacebookPageWelcomeMessagesInner({
  adChannelId,
  pageWelcomeMessage,
  onChange,
  onClose,
  onSuccess,
}: InnerProps) {
  const state = useWelcomeMessageState({ pageWelcomeMessage })

  const handleSaveAsTemplate = async () => {
    const { payload } = state.buildPayload()
    const name = state?.selected?.name ?? prompt("Nhập tên mẫu tin nhắn")
    if (!name) return
    try {
      await createOrUpdatePageWelcomeMessage({
        id: state?.selected?.id,
        name: name,
        config: payload,
      })
      showToast({
        status: "success",
        title: "Lưu mẫu tin nhắn thành công",
      })
    } catch {
      showToast({
        status: "failed",
        title: "Lưu mẫu tin nhắn thất bại",
      })
    }
  }

  const handleSave = () => {
    const { payload, json } = state.buildPayload()
    onChange({ value: payload, json })
    onSuccess()
  }

  const handleApplyTemplate = (template: PageWelcomeMessage) => {
    const stringify = JSON.stringify(template.config)
    state.refetch(stringify)
    state.setSelected(template)
  }

  return (
    <div className="flex flex-col min-w-[65vw] max-w-[65vw] min-h-[90vh] max-h-[90vh] overflow-hidden bg-white rounded-md shadow-md w-full">
      <div className="flex flex-1 gap-0 overflow-hidden">
        <div className="min-h-full flex-1 border-r border-line">
          <div className="w-full h-full overflow-y-scroll custom-scrollbar">
            <div className="min-h-full border-r border-line py-4">
              <div className="border-b border-line pb-4 pl-3 pr-3">
                <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Sử dụng mẫu có sẵn</p>
                <FacebookPageWelcomeTemplates
                  value={state.selected ?? undefined}
                  onSelect={handleApplyTemplate}
                />
              </div>

              <div className="space-y-4 border-b border-line py-6 pl-3 pr-3">
                <PageWelcomeModeSelect mode={state.mode} onChange={state.setMode} />
                <EmojiTextarea
                  label="Lời chào"
                  value={state.greeting}
                  onChange={state.setGreeting}
                />
              </div>

              {/* IMAGE */}
              {state.mode === PageWelcomeMessageMode.TEXT_AND_IMAGE && (
                <section className="border-b border-line py-6 pl-3 pr-3 bg-white">
                  <FacebookWelcomeImages
                    adChannelId={adChannelId}
                    imageCaption={state.imageCaption}
                    imageTitle={state.imageTitle}
                    onChangeImageCaption={state.setImageCaption}
                    onChangeImageTitle={state.setImageTitle}
                  />
                </section>
              )}

              {/* VIDEO */}
              {state.mode === PageWelcomeMessageMode.TEXT_AND_VIDEO && (
                <section className="border-b border-line py-6 pl-3 pr-3 bg-white">
                  <FacebookWelcomeVideos
                    adChannelId={adChannelId}
                    imageCaption={state.imageCaption}
                    imageTitle={state.imageTitle}
                    onChangeImageCaption={state.setImageCaption}
                    onChangeImageTitle={state.setImageTitle}
                  />
                </section>
              )}

              <div className="border-b border-line py-6 pl-3 pr-3 bg-slate-50">
                <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Hành động của khách hàng</p>
                <DefaultSelectDropdown
                  options={customerActionOptions}
                  getValue={(opt) => opt.value}
                  getLabel={(opt) => opt.label}
                  value={state.action.customerAction}
                  onChange={(val) => state.setActionField("customerAction", val.value)}
                  placeholder="Chọn loại hành động"
                  buttonClassName="py-2.5"
                  className="mb-3"
                />

                <FacebookCustomerAction state={state} />
              </div>

              {/* ===== NÂNG CAO ===== */}
              <div className="pt-6 pl-3 pr-3">
                <FacebookAutoFollowMessage
                  autoFollowUpText={state.autoFollowUpText}
                  setAutoFollowUpText={state.setAutoFollowUpText}
                  reengagementText={state.reengagementText}
                  setReengagementText={state.setReengagementText}
                />
              </div>
            </div>
          </div>
        </div>

        <FacebookWelcomePreview state={state} />
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-end gap-2 border-t border-line p-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
        >
          Đóng
        </button>
        <button
          type="button"
          onClick={handleSaveAsTemplate}
          className="rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
        >
          {state.selected ? "Cập nhật mẫu" : "Lưu thành mẫu"}
        </button>
        <button
          type="button"
          disabled={!state.canSave}
          onClick={handleSave}
          className="rounded bg-primary px-3 py-2 text-[13px] text-white disabled:opacity-50"
        >
          Áp dụng cho quảng cáo
        </button>
      </div>
    </div>
  )
}
