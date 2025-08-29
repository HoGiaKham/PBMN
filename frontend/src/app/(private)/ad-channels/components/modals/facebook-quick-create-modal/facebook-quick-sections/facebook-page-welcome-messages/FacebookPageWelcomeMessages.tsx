"use client"

import { BaseTextarea } from "@/components/common/input/BaseTextarea"
import Modal from "@/components/common/modal/Modal"
import { FacebookAdImage } from "@/features/facebook/types"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useCallback, useMemo, useState } from "react"
import { useQuickAds } from "../../quick-ads.context"
import CustomerActionSection from "./CustomerActionSection"
import CustomerActionSelect, { CustomerAction } from "./CustomerActionSelect"
import FacebookWelcomeImageSection from "./FacebookWelcomeImageSection"
import FacebookWelcomePreview from "./FacebookWelcomePreview"
import PageWelcomeModeSelect, { PageWelcomeMessageMode } from "./PageWelcomeModeSelect"
import { CirclePlus } from "lucide-react"

type SelectedImage = { hash?: string; url?: string; id?: string; filename?: string } | null

function buildPageWelcomeMessage({
  greeting,
  imageHash,
  imageTitle,
  imageCaption,
  showPhone,
}: {
  greeting: string
  imageHash?: string
  imageTitle?: string
  imageCaption?: string
  showPhone: boolean
}) {
  const obj: any = {
    type: "VISUAL_EDITOR",
    version: 2,
    landing_screen_type: "welcome_message",
    media_type: imageHash ? "image" : "text",
    text_format: {
      customer_action_type: "ice_breakers",
      message: {
        ice_breakers: [],
        quick_replies: [],
        text: greeting || "",
      },
    },
    user_edit: true,
    surface: "visual_editor_new",
    welcome_message_edited: true,
    ice_breakers_edited: true,
  }

  if (imageHash) {
    obj.image_format = {
      customer_action_type: "ice_breakers",
      message: {
        attachment: {
          type: "template",
          payload: {
            template_type: "generic",
            elements: [
              {
                title: imageTitle || "",
                subtitle: imageCaption || "",
                buttons: [],
                image_hash: imageHash,
              },
            ],
          },
        },
        text: greeting || "",
        ice_breakers: [],
      },
    }
  }

  if (showPhone) {
    // Nếu muốn append sđt cứng: obj.text_format.message.text += "\n☎ 0901 234 567"
  }

  return JSON.stringify(obj)
}

export default function FacebookPageWelcomeMessages() {
  const ctx = useQuickAds()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const handleClose = () => setIsModalOpen(false)

  if (!ctx.form) return null

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] text-slate-900 font-bold py-3 px-4 leading-none border-b border-line bg-slate-50 rounded-t-df">
        Lượt chuyển đổi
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

  // ---- local states (giống UI Facebook)
  const [greeting, setGreeting] = useState<string>(
    "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇",
  )
  const [imageTitle, setImageTitle] = useState<string>("")
  const [imageCaption, setImageCaption] = useState<string>("")
  const [showPhone, setShowPhone] = useState<boolean>(false)
  const [mode, setMode] = useState<PageWelcomeMessageMode>(PageWelcomeMessageMode.TEXT)
  const [action, setAction] = useState<CustomerAction>(CustomerAction.FQ)

  // Ảnh FB (nếu cần, sau này nối API lấy ảnh thì setFbImages)
  const [fbImages, setFbImages] = useState<FacebookAdImage[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState<SelectedImage>(null)

  const pageId = form?.adset?.promoted_object?.page_id
  const imageHash = selectedImage?.hash

  const canSave = useMemo(() => {
    // Bắt buộc có lời chào; nếu đang dùng TEXT_AND_IMAGE thì ảnh là optional (Facebook cho phép text-only)
    return (greeting?.trim()?.length ?? 0) > 0
  }, [greeting])

  const handleSave = useCallback(() => {
    const welcomeJson = buildPageWelcomeMessage({
      greeting,
      imageHash,
      imageTitle,
      imageCaption,
      showPhone,
    })

    // Lưu vào creative.object_story_spec (để backend đọc và build payload tương ứng)
    // Giữ nguyên các field khác nếu đã tồn tại
    patchAd({
      ...form.ad,
      creative: {
        ...(form.ad?.creative ?? {}),
        object_story_spec: {
          ...(form.ad?.creative?.object_story_spec ?? {}),
          // field custom để backend đọc: welcome_message (json string)
          page_welcome_message: welcomeJson,
          // tiện lưu lại page_id nếu cần cho backend
          page_id: pageId,
        } as any,
      },
    })

    onSuccess()
  }, [
    greeting,
    imageHash,
    imageTitle,
    imageCaption,
    showPhone,
    patchAd,
    onSuccess,
    form.ad?.creative,
    pageId,
  ])

  return (
    <div className="flex flex-col min-w-[65vw] max-w-[65vw] min-h-[90vh] max-h-[90vh] overflow-hidden bg-white rounded-md shadow-md w-full">
      <h2 className="px-6 pt-4 pb-3 border-b border-line text-md font-bold leading-none">
        Mẫu tin nhắn (Thiết lập nâng cao)
      </h2>

      <div className="flex flex-1 gap-0 overflow-hidden">
        <div className="min-h-full flex-1 p-6 pr-0">
          <div className="w-full h-full pr-4 overflow-y-auto custom-scrollbar">
            <div className="space-y-4">
              <PageWelcomeModeSelect mode={mode} onChange={setMode} />

              {/* Lời chào */}
              <div>
                <p className="text-sm text-slate-900 font-semibold mb-1">Nội dung</p>
                <BaseTextarea
                  value={greeting}
                  onChange={setGreeting}
                  placeholder="Nhập lời chào hiển thị khi khách nhấn vào quảng cáo"
                  containerClassName="w-full"
                />
              </div>

              {/* Hình ảnh */}
              {mode === PageWelcomeMessageMode.TEXT_AND_IMAGE && (
                <FacebookWelcomeImageSection
                  className="w-full max-w-2xl"
                  loading={loading}
                  images={fbImages}
                  selectedImage={selectedImage}
                  onSelect={setSelectedImage}
                  imageTitle={imageTitle}
                  onChangeImageTitle={setImageTitle}
                  imageCaption={imageCaption}
                  onChangeImageCaption={setImageCaption}
                />
              )}

              <CustomerActionSelect mode={action} onChange={setAction} />
              <CustomerActionSection mode={action} />

              {/* Tuỳ chọn thêm SĐT */}
              <label className="inline-flex items-center gap-2 text-sm select-none">
                <input
                  type="checkbox"
                  checked={showPhone}
                  onChange={(e) => setShowPhone(e.target.checked)}
                />
                Thêm số điện thoại vào lời chào
              </label>
            </div>
          </div>
        </div>

        <FacebookWelcomePreview
          greeting={greeting}
          imageUrl={selectedImage?.url}
          imageTitle={imageTitle}
          imageCaption={imageCaption}
          showPhone={showPhone}
        />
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
          disabled={!canSave}
          onClick={handleSave}
          className="rounded bg-primary px-3 py-2 text-[13px] text-white disabled:opacity-50"
        >
          Lưu mẫu tin nhắn
        </button>
      </div>
    </div>
  )
}
