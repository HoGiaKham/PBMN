"use client"

import FacebookPageWelcomeMessages from "@/components/common/facebook-components/facebook-page-welcome-messages"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import { BaseTextarea } from "@/components/common/form/BaseTextarea"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import clsx from "clsx"
import {
  CirclePlus,
  CircleX,
  Image as ImageIcon,
  Video,
  X,
} from "lucide-react"
import { useEffect, useState } from "react"
import UploadFileModal, {
  UnifiedMediaFile,
} from "../../upload-file-modal/UploadFileModal"
import { FacebookCallToAction } from "@/features/facebook/types"
import FacebookCTASection from "../facebook-cta/FacebookCTASection"
import Image from "next/image"

type Props = {
  adChannelId?: number

  // dữ liệu controlled từ cha
  initialMessages?: string[]
  initialTitles?: string[]
  initialDescriptions?: string[]
  initialPageWelcomeMessage?: string
  initialSelectedImage?: UnifiedMediaFile | null
  initialSelectedVideo?: UnifiedMediaFile | null
  initialCTA?: FacebookCallToAction | null

  onChange: (v: {
    messages: string[]
    titles: string[]
    descriptions: string[]
    pageWelcomeMessage?: string
    selectedImage?: UnifiedMediaFile | null
    selectedVideo?: UnifiedMediaFile | null
    cta?: FacebookCallToAction | null
  }) => void
}

type ModalContext = "image" | "video" | null

export default function FacebookAdContent({
  adChannelId,
  initialMessages = [""],
  initialTitles = [""],
  initialDescriptions = [""],
  initialPageWelcomeMessage,
  initialSelectedImage = null,
  initialSelectedVideo = null,
  initialCTA = null,
  onChange,
}: Props) {
  // state local
  const [messages, setMessages] = useState<string[]>(initialMessages)
  const [titles, setTitles] = useState<string[]>(initialTitles)
  const [descriptions, setDescriptions] =
    useState<string[]>(initialDescriptions)
  const [pageWelcomeMessage, setPageWelcomeMessage] = useState(
    initialPageWelcomeMessage,
  )
  const [cta, setCta] = useState<FacebookCallToAction | null>(initialCTA)

  const [selectedImage, setSelectedImage] = useState<UnifiedMediaFile | null>(
    initialSelectedImage,
  )
  const [selectedVideo, setSelectedVideo] = useState<UnifiedMediaFile | null>(
    initialSelectedVideo,
  )

  // modal control: "image" | "video" | null
  const [modalContext, setModalContext] = useState<ModalContext>(null)

  // Sync changes ra ngoài
  useEffect(() => {
    onChange({
      messages,
      titles,
      descriptions,
      pageWelcomeMessage,
      selectedImage,
      selectedVideo,
      cta,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    messages,
    titles,
    descriptions,
    pageWelcomeMessage,
    selectedImage,
    selectedVideo,
    cta,
  ])

  // helpers
  const updateMessage = (i: number, v: string) =>
    setMessages((prev) => prev.map((m, idx) => (idx === i ? v : m)))
  const addMessage = () =>
    messages.length < 5 && setMessages((prev) => [...prev, ""])
  const removeMessage = (i: number) =>
    setMessages((prev) => prev.filter((_, idx) => idx !== i))

  const updateTitle = (i: number, v: string) =>
    setTitles((prev) => prev.map((t, idx) => (idx === i ? v : t)))
  const addTitle = () =>
    titles.length < 5 && setTitles((prev) => [...prev, ""])
  const removeTitle = (i: number) =>
    setTitles((prev) => prev.filter((_, idx) => idx !== i))

  const updateDescription = (i: number, v: string) =>
    setDescriptions((prev) => prev.map((d, idx) => (idx === i ? v : d)))
  const addDescription = () =>
    descriptions.length < 5 && setDescriptions((prev) => [...prev, ""])
  const removeDescription = (i: number) =>
    setDescriptions((prev) => prev.filter((_, idx) => idx !== i))

  return (
    <div className="space-y-4">
      <div className="w-1/2 space-y-4">
        {/* Messages */}
        <div>
          <p className="mb-1">
            <span className={clsx(BASE_LABEL_CLASS, "leading-none")}>
              Văn bản chính
            </span>
            <span className="text-[0.775rem] ml-1.5 font-semibold text-slate-500 leading-none">
              ({messages.length}/5)
            </span>
          </p>
          {messages.map((msg, i) => (
            <div key={i} className="flex gap-2 mb-2">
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
                  className="text-red-500"
                >
                  <CircleX size={16} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addMessage}
            disabled={messages.length >= 5}
            className="inline-flex items-center gap-2 rounded border border-line bg-white px-2.5 py-2 text-[13px] hover:bg-gray-50"
          >
            <CirclePlus size={16} />
            Thêm lựa chọn văn bản
          </button>
        </div>

        {/* Titles */}
        <div>
          <p className="mb-1">
            <span className={clsx(BASE_LABEL_CLASS, "leading-none")}>
              Tiêu đề
            </span>
            <span className="text-[0.775rem] ml-1.5 font-semibold text-slate-500 leading-none">
              ({titles.length}/5)
            </span>
          </p>
          {titles.map((title, i) => (
            <div key={i} className="flex gap-2 mb-2">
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
                  className="text-red-500"
                >
                  <CircleX size={16} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addTitle}
            disabled={titles.length >= 5}
            className="inline-flex items-center gap-2 rounded border border-line bg-white px-2.5 py-2 text-[13px] hover:bg-gray-50"
          >
            <CirclePlus size={16} />
            Thêm lựa chọn tiêu đề
          </button>
        </div>

        {/* Descriptions */}
        <div>
          <p className="mb-1">
            <span className={clsx(BASE_LABEL_CLASS, "leading-none")}>
              Mô tả
            </span>
            <span className="text-[0.775rem] ml-1.5 font-semibold text-slate-500 leading-none">
              ({descriptions.length}/5)
            </span>
          </p>
          {descriptions.map((desc, i) => (
            <div key={i} className="flex gap-2 mb-2">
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
                  className="text-red-500"
                >
                  <CircleX size={16} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addDescription}
            disabled={descriptions.length >= 5}
            className="inline-flex items-center gap-2 rounded border border-line bg-white px-2.5 py-2 text-[13px] hover:bg-gray-50"
          >
            <CirclePlus size={16} />
            Thêm lựa chọn mô tả
          </button>
        </div>

        {/* CTA section */}
        <FacebookCTASection
          value={cta ?? undefined}
          onChange={(next) => setCta(next)}
        />
      </div>
      <div className="w-full space-y-4">
        {/* Buttons open modal */}
        <div className="flex gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
            onClick={() => setModalContext("image")}
          >
            <ImageIcon size={18} />
            Chọn hình ảnh
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
            onClick={() => setModalContext("video")}
          >
            <Video size={18} />
            Chọn video
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 items-stretch">
          {/* Preview image */}
          {selectedImage && (
            <div className="relative w-full aspect-video border rounded-md overflow-hidden flex items-center justify-center bg-black">
              <Image
                src={selectedImage.previewImage || selectedImage.url || ""}
                alt={selectedImage.name}
                fill
                className="object-contain" // giữ nguyên tỷ lệ, hiển thị ngang
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <button
                type="button"
                className="absolute top-1 right-1 bg-white/80 rounded-full p-1 text-red-500"
                onClick={() => setSelectedImage(null)}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Preview video */}
          {selectedVideo && (
            <div className="relative w-full aspect-video border rounded-md overflow-hidden bg-black">
              <video
                src={selectedVideo.url}
                controls
                className="w-full h-full object-contain" // video fit ngang, giữ tỷ lệ
                poster={selectedVideo.previewImage}
              />
              <button
                type="button"
                className="absolute top-1 right-1 bg-white/80 rounded-full p-1 text-red-500"
                onClick={() => setSelectedVideo(null)}
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Welcome message */}
      <FacebookPageWelcomeMessages
        pageWelcomeMessage={pageWelcomeMessage}
        onChange={({ json }) => setPageWelcomeMessage(json)}
      />

      {/* Single modal */}
      <UploadFileModal
        adChannel={adChannelId}
        isOpen={modalContext !== null}
        onClose={() => setModalContext(null)}
        onChange={(files) => {
          if (modalContext === "image") setSelectedImage(files[0] ?? null)
          if (modalContext === "video") setSelectedVideo(files[0] ?? null)
        }}
        type={modalContext ?? undefined}
        multiple={false}
      />
    </div>
  )
}
