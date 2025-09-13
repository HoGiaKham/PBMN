"use client"

import { BASE_LABEL_CLASS, BaseTextarea } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { createOrUpdatePageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/services/facebook-page-welcome-message.service"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import clsx from "clsx"
import { Pencil } from "lucide-react"
import { useState } from "react"
import { useQuickAds } from "../../../../app/(private)/ad-channels/components/modals/facebook-quick-create-modal/quick-ads.context"
import FacebookAutoFollowMessage from "./FacebookAutoFollowMessage"
import FacebookCustomerAction from "./FacebookCustomerAction"
import FacebookPageWelcomeTemplatePreview from "./FacebookPageWelcomeTemplatePreview"
import FacebookPageWelcomeTemplates from "./FacebookPageWelcomeTemplates"
import FacebookWelcomePreview from "./FacebookWelcomePreview"
import PageWelcomeModeSelect from "./PageWelcomeModeSelect"
import { CustomerAction, customerActionOptions } from "./type"
import { useWelcomeMessageState } from "./useWelcomeMessageState" // <— HOOK GỘP
import { showToast } from "../../ToastMessage"

type Props = {
  onChange: ({ value, json }: { value?: PageWelcomeMessage; json: string }) => void
}

export default function FacebookPageWelcomeMessages({ onChange }: Props) {
  const { form } = useQuickAds()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const handleClose = () => setIsModalOpen(false)

  if (!form) return null

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
        Mẫu tin nhắn
      </h5>
      <div className="p-4">
        <FacebookPageWelcomeTemplatePreview form={form} />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 leading-none rounded border border-line bg-white pl-2 pr-2.5 py-2 text-[13px] hover:bg-gray-50"
        >
          <Pencil size={14} />
          Tùy chỉnh mẫu tin nhắn
        </button>

        <Modal isOpen={isModalOpen} onClose={handleClose} title="">
          <FacebookPageWelcomeMessagesInner
            form={form}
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
  form: QuickAdsDto
  onChange: ({ value, json }: { value?: PageWelcomeMessage; json: string }) => void
  onClose: () => void
  onSuccess: () => void
}

function FacebookPageWelcomeMessagesInner({ form, onChange, onClose, onSuccess }: InnerProps) {
  const state = useWelcomeMessageState({ form })

  const handleSaveAsTemplate = async () => {
    const { payload } = state.buildPayload()
    const name = prompt("Nhập tên mẫu tin nhắn") // tạm, bạn có thể làm form input riêng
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
    onChange({ json: stringify })
  }

  return (
    <div className="flex flex-col min-w-[65vw] max-w-[65vw] min-h-[90vh] max-h-[90vh] overflow-hidden bg-white rounded-md shadow-md w-full">
      <h2 className="px-6 pt-4 pb-3 border-b border-line text-md font-bold leading-none">
        Mẫu tin nhắn (Thiết lập nâng cao)
      </h2>

      <div className="flex flex-1 gap-0 overflow-hidden">
        <div className="min-h-full flex-1 border-r border-line">
          <div className="w-full h-full overflow-y-scroll custom-scrollbar">
            <div className="min-h-full border-r border-line py-4">
              <div className="border-b border-line pb-4 pl-6 pr-4">
                <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Sử dụng mẫu có sẵn</p>
                <FacebookPageWelcomeTemplates
                  value={state.selected ?? undefined}
                  onSelect={handleApplyTemplate}
                />
              </div>

              <div className="space-y-4 border-b border-line py-6 pl-6 pr-6">
                <PageWelcomeModeSelect mode={state.mode} onChange={state.setMode} />
                <BaseTextarea
                  label="Lời chào"
                  value={state.greeting}
                  onChange={state.setGreeting}
                />
              </div>

              <div className="border-b border-line py-6 pl-6 pr-6 bg-slate-50">
                <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Hành động của khách hàng</p>
                <AdvancedSelectDropdown<CustomerAction>
                  options={customerActionOptions}
                  value={state.action.customerAction}
                  onChange={(val) => state.setActionField("customerAction", val)}
                  placeholder="Chọn loại hành động"
                  buttonClassName="py-2.5"
                  className="mb-3"
                />

                <FacebookCustomerAction state={state} />
              </div>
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
              <div className="pt-6 pl-6 pr-6">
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
        <button
          type="button"
          onClick={handleSaveAsTemplate}
          className="rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
        >
          Lưu thành mẫu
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
