"use client"

import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import { BaseTextarea } from "@/components/ui/inputs/BaseTextarea"
import { BaseTextInput } from "@/components/ui/inputs/BaseTextInput"
import { FacebookAdImage, FacebookResponse, FacebookVideo } from "@/features/facebook/types"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { getImages } from "@/features/marketing/facebook-asset/services/facebook-image.service"
import { getVideos } from "@/features/marketing/facebook-asset/services/facebook-video.service"
import { CirclePlus, CircleX } from "lucide-react"
import { useEffect, useState } from "react"
import { useQuickAds } from "../../quick-ads.context"
import { FacebookImagesList } from "./FacebookImagesList"
import { FacebookVideosList } from "./FacebookVideosList"
import LocalFileUploader from "./LocalFileUploader"
import FacebookPageWelcomeMessages from "../facebook-page-welcome-messages/FacebookPageWelcomeMessages"

type SelectedAsset =
  | { kind: "image"; url: string; id?: string; filename?: string }
  | { kind: "video"; url: string; id?: string; filename?: string }

type InnerProps = {
  form: QuickAdsDto
}

export default function FacebookCreateContent() {
  const ctx = useQuickAds()
  if (!ctx.form) return null

  return <FacebookCreateContentInner form={ctx.form} />
}

// const page_welcome_message = {
//   "type": "VISUAL_EDITOR",
//   "version": 2,
//   "landing_screen_type": "welcome_message",
//   "media_type": "image",
//   "text_format": {
//     "customer_action_type": "ice_breakers",
//     "message": {
//       "ice_breakers": [
//         { "title": ">> Tôi muốn đùng thử " },
//         { "title": ">> Tôi muốn mua nhiều - Giá sỉ & Quà lớn" },
//         { "title": ">> Tôi cần tư vấn thêm" }
//       ],
//       "quick_replies": [],
//       "text": "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇"
//     }
//   },
//   "image_format": {
//     "customer_action_type": "ice_breakers",
//     "message": {
//       "attachment": {
//         "type": "template",
//         "payload": {
//           "template_type": "generic",
//           "elements": [
//             {
//               "title": "",
//               "buttons": [],
//               "image_hash": "1054388020180170:6ea4a6370a585ad7e8b5ca34e42be790"
//             }
//           ]
//         }
//       },
//       "text": "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇",
//       "ice_breakers": [
//         { "title": "> Nhận Ưu Đãi 40% + Mua 1 Tặng 1" },
//         { "title": "> Tư vấn kỹ thuật qua SĐT cho tôi" }
//       ]
//     }
//   },
//   "video_format": {
//     "customer_action_type": "quick_replies",
//     "message": {
//       "attachment": {
//         "type": "video",
//         "payload": { "attachment_id": "" }
//       },
//       "quick_replies": [
//         { "title": "Tôi muốn tìm hiểu thêm", "content_type": "text" }
//       ],
//       "text": "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇"
//     }
//   },
//   "user_edit": true,
//   "surface": "visual_editor_new",
//   "ai_generated_icebreaker_toggle_enabled": false,
//   "is_eligible_for_customized_greeting": null,
//   "is_user_editing": false,
//   "is_eligible_for_leveraging_inbox_faqs": false,
//   "reengagement_disabled": true,
//   "reengagement": {
//     "text": "Xin chào {{user_first_name}}! Bạn có thắc mắc nào cần trao đổi thêm với chúng tôi không?",
//     "include_products": true
//   },
//   "welcome_message_edited": true,
//   "has_ai_generated_welcome_message": false,
//   "ice_breakers_edited": true,
//   "performance_booster_enabled": false,
//   "auto_follow_up": {
//     "text": "🥰 Dạ em là Thảo từ Công ty Phân Bón Miền Nam - em xin phép gửi bảng giá gốc qua Zalo hoặc SĐT cho mình nhé.\nAnh/chị {{user_full_name}} nhắn e SĐT em gửi báo giá liền cho mình qua Zalo/SĐT nhé ạ!\n\nLink shop chính hãng: https://shop.phanbonmiennam.net/npk-chinh-hang"
//   }
// }

function FacebookCreateContentInner({ form }: InnerProps) {
  const { patch } = useQuickAds()
  const { selectedAccountId: internalAccountId, selectedProviderChannelId: accountId } =
    useAdChannels()

  const [messages, setMessages] = useState<string[]>([""])
  const [titles, setTitles] = useState<string[]>([""])
  const [descriptions, setDescriptions] = useState<string[]>([""])

  const [fbImages, setFbImages] = useState<FacebookAdImage[]>([])
  const [fbVideos, setFbVideos] = useState<FacebookVideo[]>([])
  const [loadingFb, setLoadingFb] = useState(false)
  const [selected, setSelected] = useState<SelectedAsset | null>(null)
  const [infoMessage, setInfoMessage] = useState("")

  // Load asset từ Facebook
  const handleLoadFromFacebook = async () => {
    if (!internalAccountId || !accountId) {
      setInfoMessage("Thiếu internalAccountId/accountId.")
      return
    }
    setLoadingFb(true)
    setInfoMessage("")
    setFbImages([])
    setFbVideos([])
    setSelected(null)

    try {
      const [imgRes, vidRes]: [FacebookResponse<FacebookAdImage>, FacebookResponse<FacebookVideo>] =
        await Promise.all([
          getImages({
            internalAccountId,
            accountId,
            fields: ["hash", "url", "url_128", "width", "height", "created_time"],
            limit: 50,
          }),
          getVideos({
            internalAccountId,
            accountId,
            fields: ["id", "title", "picture", "source", "created_time", "length"],
            limit: 50,
          }),
        ])

      setFbImages(imgRes?.data ?? [])
      setFbVideos(vidRes?.data ?? [])
      if ((imgRes?.data?.length ?? 0) === 0 && (vidRes?.data?.length ?? 0) === 0) {
        setInfoMessage("Không có asset nào từ Facebook hoặc thiếu quyền truy cập.")
      }
    } catch (err: any) {
      setInfoMessage(err?.message || "Không thể tải tài nguyên từ Facebook.")
    } finally {
      setLoadingFb(false)
    }
  }

  useEffect(() => {
    const pageId = form?.adsetPromotedObject?.page_id
    if (!pageId) return

    patch({
      adCreative: {
        object_story_spec: {
          ...form.adCreative?.object_story_spec,
          page_id: pageId,

          video_data: {
            ...form.adCreative?.object_story_spec?.video_data,
            message: messages[0] || "",
            title: titles[0] || "",
            link_description: descriptions[0] || "",
          },
        },
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, titles, descriptions])

  useEffect(() => {
    if (internalAccountId && accountId) handleLoadFromFacebook()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [internalAccountId, accountId])

  const onSelectImage = (url?: string, id?: string, filename?: string) => {
    setSelected(url ? { kind: "image", url, id, filename } : null)
  }

  const onSelectVideo = (video: FacebookVideo) => {
    setSelected({ kind: "video", url: video.source ?? "", id: video.id, filename: video.id })

    const pageId = form?.adsetPromotedObject?.page_id
    if (!video.id || !pageId) return

    patch({
      adCreative: {
        object_story_spec: {
          ...form.adCreative?.object_story_spec,
          page_id: pageId,
          video_data: {
            ...form.adCreative?.object_story_spec?.video_data,
            video_id: video.id,
            message: messages[0],
            title: titles[0],
            link_description: descriptions[0],
            image_url: video.picture,
            call_to_action: {
              type: "MESSAGE_PAGE",
              value: { app_destination: "MESSENGER" },
            },
          },
        },
      },
    })
  }

  // helpers cho messages
  const updateMessage = (index: number, value: string) =>
    setMessages((prev) => prev.map((m, i) => (i === index ? value : m)))
  const addMessage = () => {
    if (messages.length >= 5) return
    setMessages((prev) => [...prev, ""])
  }
  const removeMessage = (index: number) => setMessages((prev) => prev.filter((_, i) => i !== index))

  // helpers cho titles
  const updateTitle = (index: number, value: string) =>
    setTitles((prev) => prev.map((t, i) => (i === index ? value : t)))
  const addTitle = () => {
    if (titles.length >= 5) return
    setTitles((prev) => [...prev, ""])
  }
  const removeTitle = (index: number) => setTitles((prev) => prev.filter((_, i) => i !== index))

  // helpers cho descriptions
  const updateDescription = (index: number, value: string) =>
    setDescriptions((prev) => prev.map((d, i) => (i === index ? value : d)))
  const addDescription = () => {
    if (descriptions.length >= 5) return
    setDescriptions((prev) => [...prev, ""])
  }
  const removeDescription = (index: number) =>
    setDescriptions((prev) => prev.filter((_, i) => i !== index))

  return (
    <div className="space-y-4">
      <div className="w-1/2">
        <div className="space-y-4">
          {/* Messages */}
          <div className="w-full">
            <label className="font-medium text-sm mb-2 block">
              Văn bản chính ({messages.length}/5)
            </label>
            {messages.map((msg, i) => (
              <div key={i} className="w-full flex gap-2 mb-2">
                <BaseTextarea
                  value={msg}
                  onChange={(v) => updateMessage(i, v)}
                  placeholder="Nhập tùy chọn khác cho văn bản chính"
                  containerClassName="flex-1"
                />
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => removeMessage(i)}
                    className="text-red-500 text-sm"
                  >
                    <CircleX size={16} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              tabIndex={-1}
              onClick={addMessage}
              disabled={messages.length >= 5}
              className="inline-flex items-center gap-2 rounded border border-line bg-white pl-2 pr-2.5 py-1.5 text-[13px] hover:bg-gray-50"
            >
              <CirclePlus size={16} />
              Thêm lựa chọn văn bản
            </button>
          </div>

          {/* Titles */}
          <div className="w-full">
            <label className="font-medium text-sm mb-2 block">Tiêu đề ({titles.length}/5)</label>
            {titles.map((title, i) => (
              <div key={i} className="w-full flex gap-2 mb-2">
                <BaseTextInput
                  value={title}
                  onChange={(v) => updateTitle(i, v)}
                  placeholder="Nhập tùy chọn khác cho tiêu đề"
                  containerClassName="flex-1"
                />
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => removeTitle(i)}
                    className="text-red-500 text-sm"
                  >
                    <CircleX size={16} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              tabIndex={-1}
              onClick={addTitle}
              disabled={titles.length >= 5}
              className="inline-flex items-center gap-2 rounded border border-line bg-white pl-2 pr-2.5 py-1.5 text-[13px] hover:bg-gray-50"
            >
              <CirclePlus size={16} />
              Thêm lựa chọn tiêu đề
            </button>
          </div>

          {/* Descriptions */}
          <div className="w-full">
            <label className="font-medium text-sm mb-2 block">
              Mô tả ({descriptions.length}/5)
            </label>
            {descriptions.map((desc, i) => (
              <div key={i} className="w-full flex gap-2 mb-2">
                <BaseTextInput
                  value={desc}
                  onChange={(v) => updateDescription(i, v)}
                  placeholder="Nhập tùy chọn khác cho mô tả"
                  containerClassName="flex-1"
                />
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => removeDescription(i)}
                    className="text-red-500 text-sm"
                  >
                    <CircleX size={16} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              tabIndex={-1}
              onClick={addDescription}
              disabled={descriptions.length >= 5}
              className="inline-flex items-center gap-2 rounded border border-line bg-white pl-2 pr-2.5 py-1.5 text-[13px] hover:bg-gray-50"
            >
              <CirclePlus size={16} />
              Thêm lựa chọn mô tả
            </button>
          </div>
        </div>
      </div>

      <FacebookPageWelcomeMessages />

      {/* Upload */}
      <LocalFileUploader
        uploadUrl="/upload"
        accept="image/*,video/*"
        onUploaded={handleLoadFromFacebook}
      />

      {/* Message & Loading */}
      {infoMessage && <div className="text-sm text-gray-600 text-center py-5">{infoMessage}</div>}
      {loadingFb && (
        <div className="text-sm text-gray-600 text-center py-5">Đang tải asset từ Facebook...</div>
      )}

      {/* Images List */}
      <FacebookImagesList
        images={fbImages}
        selectedUrl={selected?.kind === "image" ? selected.url : undefined}
        onSelect={onSelectImage}
      />

      {/* Videos List */}
      <FacebookVideosList
        videos={fbVideos}
        selectedUrl={selected?.kind === "video" ? selected.url : undefined}
        onSelect={onSelectVideo}
      />
    </div>
  )
}
