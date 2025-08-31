"use client"

import Modal from "@/components/common/modal/Modal"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { CirclePlus } from "lucide-react"
import { useMemo, useState } from "react"
import { useQuickAds } from "../../quick-ads.context"
import FacebookAutoFollowMessage from "./FacebookAutoFollowMessage"
import FacebookCustomerAction from "./FacebookCustomerAction"
import FacebookWelcomePreview from "./FacebookWelcomePreview"
import PageWelcomeModeSelect from "./PageWelcomeModeSelect"
import { CustomerAction, customerActionOptions, PageWelcomeMessageMode } from "./type"
import { useWelcomeMessageState } from "./useWelcomeMessageState" // <— HOOK GỘP
import { BaseTextarea } from "@/components/common/input"
import SelectDropdown from "@/components/common/input/SelectDropdown"

export default function FacebookPageWelcomeMessages() {
  const ctx = useQuickAds()
  const [isModalOpen, setIsModalOpen] = useState(true)
  const handleClose = () => setIsModalOpen(false)

  if (!ctx.form) return null

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
        Mẫu tin nhắn
      </h5>
      <div className="p-4">
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 leading-none rounded border border-line bg-white pl-2 pr-2.5 py-2 text-[13px] hover:bg-gray-50"
        >
          <CirclePlus size={16} />
          Tùy chỉnh mẫu tin nhắn
        </button>

        <Modal isOpen={isModalOpen} onClose={handleClose}>
          <FacebookPageWelcomeMessagesInner
            form={ctx.form}
            onClose={handleClose}
            onSuccess={handleClose}
          />
        </Modal>
      </div>
    </div>
  )
}

type InnerProps = {
  form: QuickAdsDto
  onClose: () => void
  onSuccess: () => void
}

function FacebookPageWelcomeMessagesInner({ form, onClose, onSuccess }: InnerProps) {
  const { patchAd } = useQuickAds()

  const state = useWelcomeMessageState()

  const handleSave = () => {
    const { json, payload } = state.buildPayload() // luôn build đủ text/image/video
    console.log(payload)

    patchAd({
      ...form.ad,
      creative: {
        ...(form.ad?.creative ?? {}),
        object_story_spec: {
          ...(form.ad?.creative?.object_story_spec ?? {}),
          page_welcome_message: json, // string
          page_id: form?.adset?.promoted_object?.page_id,
        } as any,
      },
    })

    // onSuccess()
  }

  return (
    <div className="flex flex-col min-w-[65vw] max-w-[65vw] min-h-[90vh] max-h-[90vh] overflow-hidden bg-white rounded-md shadow-md w-full">
      <h2 className="px-6 pt-4 pb-3 border-b border-line text-md font-bold leading-none">
        Mẫu tin nhắn (Thiết lập nâng cao)
      </h2>

      <div className="flex flex-1 gap-0 overflow-hidden">
        <div className="min-h-full flex-1 border-r border-line">
          <div className="w-full h-full overflow-y-scroll custom-scrollbar">
            <div className="min-h-full space-y-6 border-r border-line py-4 pl-6 pr-4">
              <PageWelcomeModeSelect mode={state.mode} onChange={state.setMode} />

              <BaseTextarea label="Lời chào" value={state.greeting} onChange={state.setGreeting} />

              <SelectDropdown<CustomerAction>
                options={customerActionOptions}
                value={state.action.customerAction}
                onChange={(val) => state.setActionField("customerAction", val)}
                placeholder="Chọn loại hành động"
                buttonClassName="py-2.5"
              />

              <FacebookCustomerAction state={state} />

              {/* TEXT */}
              {/* {state.mode === PageWelcomeMessageMode.TEXT && (
                <section className="space-y-2">
                  <BaseTextarea value={state.textGreeting} onChange={state.setTextGreeting} />
                  <FacebookCustomerAction
                    title="Hành động (Text)"
                    value={state.textAction}
                    onChange={state.setTextAction}
                  />
                </section>
              )} */}

              {/* IMAGE */}
              {/* {state.mode === PageWelcomeMessageMode.TEXT_AND_IMAGE && (
                <section className="space-y-2">
                 
                  <FacebookCustomerAction
                    title="Hành động (Image)"
                    value={state.imageAction}
                    onChange={state.setImageAction}
                  />
                </section>
              )} */}

              {/* VIDEO */}
              {/* {state.mode === PageWelcomeMessageMode.TEXT_AND_VIDEO && (
                <section className="space-y-2">
                  <FacebookCustomerAction
                    title="Hành động (Video)"
                    value={state.videoAction}
                    onChange={state.setVideoAction}
                  />
                </section>
              )}
 */}

              {/* ===== NÂNG CAO ===== */}
              <FacebookAutoFollowMessage
                autoFollowUpText={state.autoFollowUpText}
                setAutoFollowUpText={state.setAutoFollowUpText} // ✅ truyền nguyên setter từ hook
                reengagementText={state.reengagementText}
                setReengagementText={state.setReengagementText}
              />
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
        <button
          type="button"
          disabled={!state.canSave}
          onClick={handleSave}
          className="rounded bg-primary px-3 py-2 text-[13px] text-white disabled:opacity-50"
        >
          Lưu mẫu tin nhắn
        </button>
      </div>
    </div>
  )
}
