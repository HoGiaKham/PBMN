"use client"

import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import { BaseTextarea } from "@/components/common/form/BaseTextarea"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import {
  FacebookAdImage,
  FacebookCallToActionType,
  FacebookResponse,
  FacebookVideo,
} from "@/features/facebook/types"
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { getImages } from "@/features/marketing/facebook-asset/services/facebook-image.service"
import { getVideos } from "@/features/marketing/facebook-asset/services/facebook-video.service"
import { CirclePlus, CircleX } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { useQuickAds } from "../../../../app/(private)/ad-channels/components/modals/facebook-quick-create-modal/quick-ads.context"
import { FacebookImagesList } from "./FacebookImagesList"
import { FacebookVideosList } from "./FacebookVideosList"
import LocalFileUploader from "./LocalFileUploader"
import TextLoadingOverlay from "@/components/common/overlay/TextLoadingOverlay"
import clsx from "clsx"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import FacebookPageWelcomeMessages from "@/components/common/facebook-components/facebook-page-welcome-messages"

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

function FacebookCreateContentInner({ form }: InnerProps) {
  const { patchAd } = useQuickAds()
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
  const handleLoadFromFacebook = useCallback(async () => {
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
            fields: ["hash", "url", "url_128", "width", "height", "created_time"].join(","),
            limit: 50,
          }),
          getVideos({
            internalAccountId,
            accountId,
            fields: ["id", "title", "picture", "source", "created_time", "length"].join(","),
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
  }, [
    internalAccountId,
    accountId,
    setInfoMessage,
    setLoadingFb,
    setFbImages,
    setFbVideos,
    setSelected,
  ])

  useEffect(() => {
    const pageId = form?.adset.promoted_object?.page_id
    if (!pageId) return

    patchAd({
      creative: {
        object_story_spec: {
          ...form.ad.creative?.object_story_spec,
          page_id: pageId,

          video_data: {
            ...form.ad.creative?.object_story_spec?.video_data,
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

    const pageId = form?.adset.promoted_object?.page_id
    if (!video.id || !pageId) return

    patchAd({
      creative: {
        object_story_spec: {
          ...form.ad.creative?.object_story_spec,
          page_id: pageId,
          video_data: {
            ...form.ad.creative?.object_story_spec?.video_data,
            video_id: video.id,
            message: messages[0],
            title: titles[0],
            link_description: descriptions[0],
            image_url: video.picture,
            call_to_action: {
              type: FacebookCallToActionType.MESSAGE_PAGE,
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
            <p className="mb-1 flex items-center">
              <span className={clsx(BASE_LABEL_CLASS, "mb-1")}>Văn bản chính</span>
              <span className="text-xs ml-1.5 relative font-semibold  -top-px text-slate-500 leading-none">
                ({messages.length}/5)
              </span>
            </p>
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
              className="inline-flex items-center gap-2 leading-none rounded border border-line bg-white pl-2 pr-2.5 py-2 text-[13px] hover:bg-gray-50"
            >
              <CirclePlus size={16} />
              Thêm lựa chọn văn bản
            </button>
          </div>

          {/* Titles */}
          <div className="w-full">
            <p className="mb-1 flex items-center">
              <span className={clsx(BASE_LABEL_CLASS, "mb-1")}>Tiêu đề</span>
              <span className="text-xs ml-1.5 relative font-semibold  -top-px text-slate-500 leading-none">
                ({titles.length}/5)
              </span>
            </p>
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
              className="inline-flex items-center gap-2 leading-none rounded border border-line bg-white pl-2 pr-2.5 py-2 text-[13px] hover:bg-gray-50"
            >
              <CirclePlus size={16} />
              Thêm lựa chọn tiêu đề
            </button>
          </div>

          {/* Descriptions */}
          <div className="w-full">
            <p className="mb-1 flex items-center">
              <span className={clsx(BASE_LABEL_CLASS, "mb-1")}>Mô tả</span>
              <span className="text-xs ml-1.5 relative font-semibold  -top-px text-slate-500 leading-none">
                ({descriptions.length}/5)
              </span>
            </p>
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
              className="inline-flex items-center gap-2 leading-none rounded border border-line bg-white pl-2 pr-2.5 py-2 text-[13px] hover:bg-gray-50"
            >
              <CirclePlus size={16} />
              Thêm lựa chọn mô tả
            </button>
          </div>
        </div>
      </div>

      <FacebookPageWelcomeMessages
        pageWelcomeMessage={form?.ad?.creative?.object_story_spec?.video_data?.page_welcome_message}
        onChange={({ json }) => {
          patchAd({
            ...form.ad,
            creative: {
              ...(form.ad?.creative ?? {}),
              object_story_spec: {
                ...(form.ad?.creative?.object_story_spec ?? {}),
                video_data: {
                  ...(form.ad?.creative?.object_story_spec?.video_data ?? {}),
                  page_welcome_message: json,
                },
              },
            },
          })
        }}
      />

      {/* Upload */}
      <LocalFileUploader accept="image/*,video/*" onUploaded={handleLoadFromFacebook} />

      {/* Message & Loading */}
      {infoMessage && <div className="text-sm text-gray-600 text-center py-5">{infoMessage}</div>}
      <TextLoadingOverlay show={loadingFb} text={"Đang tải dữ liệu"} />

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
