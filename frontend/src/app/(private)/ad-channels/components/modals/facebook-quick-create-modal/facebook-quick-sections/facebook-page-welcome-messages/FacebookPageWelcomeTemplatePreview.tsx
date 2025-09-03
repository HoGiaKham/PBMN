/* eslint-disable @typescript-eslint/no-unused-vars */
"use client"

import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useMemo } from "react"
import { PageWelcomeMessagePayload } from "./type"

type Props = {
  form: QuickAdsDto
}

export default function FacebookPageWelcomeTemplatePreview({ form }: Props) {

  const template: PageWelcomeMessagePayload = useMemo(() => {
    const json = form.ad.creative?.object_story_spec?.video_data?.page_welcome_message;
    if (!json) return null
    return JSON.parse(json)
  }, [form.ad.creative?.object_story_spec?.video_data?.page_welcome_message])

  if (!template) return null;

  const { media_type, text_format, image_format, video_format } = template

  const greeting = image_format?.message?.text
  const ice_breakers = image_format?.message?.ice_breakers

  return (
    <div className="w-full bg-slate-50 px-5 pt-4 pb-8 rounded-df mb-7 border border-line relative">
      <p className="text-[0.8rem] font-semibold mb-1">
        Lời chào
      </p>
      <p className="text-[0.8rem]">
        {greeting}
      </p>
      <p className="text-[0.8rem] font-semibold mt-2">
        Câu hỏi
      </p>
      <div className="">
        {ice_breakers?.map((item: any, i: number) => (
          <div key={i} className="text-[0.8rem] font-medium mt-1">
            Câu hỏi {i + 1}: {item.title}
          </div>
        ))}
      </div>
      <div className="absolute left-4 top-full -translate-y-1/2">
        <button type="button" className="bg-red-50 border text-red-700 text-[0.8rem] px-2.5 py-1 rounded-sm">
          Xóa mẫu tin nhắn
        </button>
      </div>
    </div>
  )
}
