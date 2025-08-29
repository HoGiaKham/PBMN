"use client"

import { BaseTextarea } from "@/components/common/input/BaseTextarea"
import Modal from "@/components/common/modal/Modal"
import { FacebookAdImage } from "@/features/facebook/types"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useState } from "react"
import { useQuickAds } from "../../quick-ads.context"
import CustomerActionSection from "./CustomerActionSection"
import CustomerActionSelect, { CustomerAction } from "./CustomerActionSelect"
import FacebookWelcomeImageSection from "./FacebookWelcomeImageSection"
import FacebookWelcomePreview from "./FacebookWelcomePreview"
import PageWelcomeModeSelect, { PageWelcomeMessageMode } from "./PageWelcomeModeSelect"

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
  // Visual Editor: dùng image_format + text_format (giống UI), media_type "image"
  const obj: any = {
    type: "VISUAL_EDITOR",
    version: 2,
    landing_screen_type: "welcome_message",
    media_type: "image",
    text_format: {
      customer_action_type: "ice_breakers",
      message: {
        ice_breakers: [], // nếu cần bạn có thể map thêm từ UI khác
        quick_replies: [],
        text: greeting || "",
      },
    },
    user_edit: true,
    surface: "visual_editor_new",
    welcome_message_edited: true,
    ice_breakers_edited: true,
  }

  // Chỉ thêm image_format nếu có chọn ảnh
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
                image_hash: imageHash, // FB yêu cầu image_hash (asset của ad account/page)
              },
            ],
          },
        },
        text: greeting || "",
        ice_breakers: [],
      },
    }
  }

  // Tuỳ chọn: “Thêm số điện thoại” -> thực tế Visual Editor không có flag riêng;
  // nếu bạn muốn hiển thị số điện thoại cứng trong lời chào thì gộp vào text:
  if (showPhone) {
    // bạn có thể nối thêm số điện thoại cố định của doanh nghiệp vào cuối greeting:
    // obj.text_format.message.text += '\n☎ 0901 234 567'
  }

  return JSON.stringify(obj)
}

export default function FacebookPageWelcomeMessages() {
  const ctx = useQuickAds()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const handleClose = () => {
    setIsModalOpen(false)
  }

  if (!ctx.form) return null

  return (
    <div className="">
      <button type="button" onClick={() => setIsModalOpen(true)}>
        open
      </button>
      <Modal isOpen={isModalOpen} onClose={handleClose}>
        <FacebookPageWelcomeMessagesInner
          form={ctx.form}
          onClose={handleClose}
          onSuccess={() => {
            handleClose()
          }}
        />
      </Modal>
    </div>
  )
}
type InnerProps = {
  form: QuickAdsDto
  onClose: () => void
  onSuccess: () => void
}

function FacebookPageWelcomeMessagesInner({ form }: InnerProps) {
  const { patch } = useQuickAds()

  // ---- local states (giống UI Facebook)
  const [greeting, setGreeting] = useState<string>(
    "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇",
  )
  const [imageTitle, setImageTitle] = useState<string>("")
  const [imageCaption, setImageCaption] = useState<string>("")
  const [showPhone, setShowPhone] = useState<boolean>(false)
  const [mode, setMode] = useState<PageWelcomeMessageMode>(PageWelcomeMessageMode.TEXT)
  const [action, setAction] = useState<CustomerAction>(CustomerAction.FQ)

  const [fbImages, setFbImages] = useState<FacebookAdImage[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState<SelectedImage>(null)
  const pageId = form?.adsetPromotedObject?.page_id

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
    </div>
  )
}
