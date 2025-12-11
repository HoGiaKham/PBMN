"use client"

import { showToast } from "@/components/common/ToastMessage"
import IconButton from "@/components/common/button/IconButton"
import FacebookAutoFollowMessage from "@/components/common/facebook-components/facebook-page-welcome-messages/FacebookAutoFollowMessage"
import FacebookCustomerAction from "@/components/common/facebook-components/facebook-page-welcome-messages/FacebookCustomerAction"
import FacebookWelcomeImages from "@/components/common/facebook-components/facebook-page-welcome-messages/FacebookWelcomeImages"
import FacebookWelcomePreview from "@/components/common/facebook-components/facebook-page-welcome-messages/FacebookWelcomePreview"
import FacebookWelcomeVideos from "@/components/common/facebook-components/facebook-page-welcome-messages/FacebookWelcomeVideos"
import PageWelcomeModeSelect from "@/components/common/facebook-components/facebook-page-welcome-messages/PageWelcomeModeSelect"
import {
  customerActionOptions,
  PageWelcomeMessageMode,
} from "@/components/common/facebook-components/facebook-page-welcome-messages/type"
import { useWelcomeMessageState } from "@/components/common/facebook-components/facebook-page-welcome-messages/useWelcomeMessageState" // <- HOOK GỘP
import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import { EmojiTextarea } from "@/components/common/form/EmojiTextarea"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { createOrUpdatePageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/services/facebook-page-welcome-message.service"
import type { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import clsx from "clsx"
import { LuSave as Save } from "react-icons/lu"
import { useEffect, useState } from "react"

type InnerProps = {
  pageWelcomeMessage?: PageWelcomeMessage
  onClose: () => void
  onSuccess: (template: PageWelcomeMessage) => void
}

export function FacebookPageWelcomeMessagesModal({
  pageWelcomeMessage,
  onClose,
  onSuccess,
}: InnerProps) {
  const state = useWelcomeMessageState({ pageWelcomeMessage: pageWelcomeMessage?.config })
  const { refetch, setSelected } = state
  const [name, setName] = useState(pageWelcomeMessage?.name ?? "")

  useEffect(() => {
    const stringify = JSON.stringify(pageWelcomeMessage?.config ?? {})
    refetch(stringify)
    setSelected(pageWelcomeMessage ?? null)
  }, [pageWelcomeMessage, refetch, setSelected])

  const handleSaveAsTemplate = async () => {
    const { payload } = state.buildPayload()

    try {
      const result = await createOrUpdatePageWelcomeMessage({
        id: state?.selected?.id,
        name: name,
        config: payload,
      })
      onSuccess(result)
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

  return (
    <div className="flex flex-col min-w-[65vw] max-w-[65vw] min-h-[90vh] max-h-[90vh] overflow-hidden bg-white rounded-md shadow-md w-full">
      <div className="flex flex-1 gap-0 overflow-hidden">
        <div className="min-h-full flex-1 border-r border-line">
          <div className="w-full h-full overflow-y-scroll custom-scrollbar">
            <div className="min-h-full border-r border-line py-4">
              <div className="space-y-4 border-b border-line pb-6 pl-3 pr-3">
                <BaseTextInput label="Tên mẫu tin nhắn" value={name} onChange={setName} />
                <PageWelcomeModeSelect mode={state.mode} onChange={state.setMode} />
                <EmojiTextarea
                  label="Lời chào"
                  value={state.greeting}
                  onChange={state.setGreeting}
                />
              </div>

              {/* IMAGE */}
              {state.mode === PageWelcomeMessageMode.TEXT_AND_IMAGE &&
                pageWelcomeMessage?.adChannelId && (
                  <section className="border-b border-line py-6 pl-3 pr-3 bg-white">
                    <FacebookWelcomeImages
                      adChannelId={pageWelcomeMessage?.adChannelId}
                      imageCaption={state.imageCaption}
                      imageTitle={state.imageTitle}
                      onChangeImageCaption={state.setImageCaption}
                      onChangeImageTitle={state.setImageTitle}
                    />
                  </section>
                )}

              {/* VIDEO */}
              {state.mode === PageWelcomeMessageMode.TEXT_AND_VIDEO &&
                pageWelcomeMessage?.adChannelId && (
                  <section className="border-b border-line py-6 pl-3 pr-3 bg-white">
                    <FacebookWelcomeVideos
                      adChannelId={pageWelcomeMessage?.adChannelId}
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
          Hủy
        </button>
        <IconButton variant="primary" type="button" onClick={handleSaveAsTemplate}>
          <Save size={18} />
          Lưu thay đổi
        </IconButton>
      </div>
    </div>
  )
}
