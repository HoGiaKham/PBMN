"use client"

import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import FacebookAdContent from "@/components/common/facebook-components/facebook-ad-content/FacebookAdContent"
import FacebookAdStatusCard from "@/components/common/facebook-components/facebook-ad/FacebookAdStatusCard"
import FacebookPost from "@/components/common/facebook-components/facebook-post/FacebookPost"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { AdStatus, type FacebookPagePost } from "@/features/facebook/types"
import { type QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import clsx from "clsx"
import { useEffect, useMemo, useState } from "react"
import { useQuickAds } from "../quick-ads.context"

export default function FacebookQuickCreateAd() {
  const ctx = useQuickAds()
  if (!ctx.form) return null
  return <FacebookQuickCreateAdInner form={ctx.form} />
}

enum AdCreationMode {
  CREATE_NEW = "CREATE_NEW",
  USE_EXISTING_POST = "USE_EXISTING_POST",
}

const creationOptions: { label: string; value: AdCreationMode }[] = [
  { value: AdCreationMode.CREATE_NEW, label: "Tạo quảng cáo" },
  { value: AdCreationMode.USE_EXISTING_POST, label: "Sử dụng bài viết có sẵn" },
]

type InnerProps = {
  form: QuickAdsDto
}

function FacebookQuickCreateAdInner({ form }: InnerProps) {
  const { patchAd, selectedPage } = useQuickAds()
  const { selectedChannelId } = useAdChannels()

  const [mode, setMode] = useState<AdCreationMode>(AdCreationMode.USE_EXISTING_POST)

  const isActive = useMemo(() => form?.ad.status === AdStatus.ACTIVE, [form?.ad.status])

  const { canCreateContent, canManage } = useMemo(() => {
    const tasks = selectedPage?.accountChannel?.tasks ?? []

    const upper = new Set(tasks.map((t) => String(t).toUpperCase()))

    return {
      canCreateContent: upper.has("CREATE_CONTENT"),
      canManage: upper.has("MANAGEMENT") || upper.has("MANAGE"),
    }
  }, [selectedPage?.accountChannel?.tasks])

  useEffect(() => {
    patchAd({
      creative: {
        ...form.ad.creative,
        object_story_id: undefined,
        object_story_spec: undefined,
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPage?.channel?.id, patchAd])

  const handleSelectPost = (post: FacebookPagePost) => {
    patchAd({
      creative: {
        ...form.ad.creative,
        object_story_id: post.id,
        object_story_spec: undefined,
      },
    })
  }

  return (
    <section className="space-y-4">
      {/* Trạng thái quảng cáo */}
      <FacebookAdStatusCard
        isActive={isActive}
        onToggle={(checked) => patchAd({ status: checked ? AdStatus.ACTIVE : AdStatus.PAUSED })}
      />

      {/* Tên quảng cáo */}
      <div className="w-1/2">
        <BaseTextInput
          label="Tên quảng cáo"
          placeholder="Nhập tên..."
          value={form.ad.name ?? ""}
          onChange={(v) => patchAd({ name: v })}
        />
      </div>

      {/* Chọn mode tạo quảng cáo */}
      <div className="w-1/2">
        <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết lập quảng cáo</p>
        <DefaultSelectDropdown
          label="Thiết lập quảng cáo"
          value={mode}
          options={creationOptions}
          getLabel={(opt) => opt.label}
          getValue={(opt) => opt.value}
          onChange={(opt) => {
            patchAd({
              creative: {
                ...form.ad.creative,
                object_story_id: undefined,
                object_story_spec: undefined,
              },
            })
            setMode(opt.value)
          }}
          placeholder="Chọn cách tạo"
        />
      </div>

      {/* Modal chọn bài viết có sẵn */}
      {mode === AdCreationMode.USE_EXISTING_POST && (
        <FacebookPost
          form={form}
          selectedPage={selectedPage}
          onClear={() =>
            patchAd({
              creative: {
                ...form.ad.creative,
                object_story_id: undefined,
                object_story_spec: undefined,
              },
            })
          }
          onSelectPost={handleSelectPost}
        />
      )}

      {/* Nếu chọn tạo mới */}
      {mode === AdCreationMode.CREATE_NEW &&
        selectedChannelId &&
        (canCreateContent || canManage) && (
          <FacebookAdContent
            adChannelId={selectedChannelId}
            initialMessages={
              form.ad?.creative?.object_story_spec?.video_data?.message
                ? [form.ad.creative.object_story_spec.video_data.message]
                : [""]
            }
            initialTitles={
              form.ad?.creative?.object_story_spec?.video_data?.title
                ? [form.ad.creative.object_story_spec.video_data.title]
                : [""]
            }
            initialDescriptions={
              form.ad?.creative?.object_story_spec?.video_data?.link_description
                ? [form.ad.creative.object_story_spec.video_data.link_description]
                : [""]
            }
            initialPageWelcomeMessage={
              form.ad?.creative?.object_story_spec?.video_data?.page_welcome_message
            }
            initialCTA={form.ad?.callToAction}
            initialSelectedImage={null}
            initialSelectedVideo={null}
            onChange={(v) => {
              patchAd({
                creative: {
                  ...form.ad.creative,
                  object_story_spec: {
                    ...form.ad.creative?.object_story_spec,
                    page_id: form.adset.promoted_object?.page_id,
                    video_data: {
                      ...form.ad.creative?.object_story_spec?.video_data,
                      message: v.messages[0] || "",
                      title: v.titles[0] || "",
                      link_description: v.descriptions[0] || "",
                      page_welcome_message: v.pageWelcomeMessage,
                      video_id: String(v.selectedVideo?.id),
                      image_url: v.selectedImage?.url ?? v.selectedVideo?.previewImage,
                      call_to_action: v.cta ?? undefined,
                    },
                  },
                },
              })
            }}
          />
        )}
    </section>
  )
}
