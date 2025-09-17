"use client"

import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { useState } from "react"
import { AdMetadataConfig } from "../page"
import LinkButton from "@/components/common/button/LinkButton"

interface GlobalConfigSidebarProps {
  globalConfig: AdMetadataConfig
  setGlobalConfig: React.Dispatch<React.SetStateAction<AdMetadataConfig>>
  templates: TemplateCampaign[]
  pageWelcomeMessages: PageWelcomeMessage[]
}

export default function GlobalConfigSidebar({
  globalConfig,
  setGlobalConfig,
  templates,
  pageWelcomeMessages,
}: GlobalConfigSidebarProps) {
  const [selectedTemplateCampagin, setSelectedTemplateCampaign] = useState<TemplateCampaign | null>(
    globalConfig.templateCampaign ?? null,
  )
  const [selectedPageWelcomeMessage, setSelectedPageWelcomeMessage] =
    useState<PageWelcomeMessage | null>(globalConfig.pageWelcomeMessage ?? null)

  return (
    <div className="relative w-[400px] h-screen-minus-header">
      <div className="fixed bottom-0 w-[400px] h-screen-minus-header bg-white border-l border-line p-content">
        <div className="w-full h-full space-y-3">
          <h3 className="font-bold">Cấu hình chung</h3>
          <LinkButton href="/ads-creator">Quay lại</LinkButton>
          <DefaultSelectDropdown
            label="Mẫu chiến dịch"
            options={templates}
            value={selectedTemplateCampagin}
            onChange={(data) => {
              setGlobalConfig((prev) => ({ ...prev, templateCampaign: data }))
              setSelectedTemplateCampaign(data)
            }}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt}
          />
          <DefaultSelectDropdown
            label="Tin nhắn mẫu"
            options={pageWelcomeMessages}
            value={selectedPageWelcomeMessage}
            onChange={(data) => {
              setGlobalConfig((prev) => ({ ...prev, pageWelcomeMessage: data }))
              setSelectedPageWelcomeMessage(data)
            }}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt}
          />
          <div>
            <BaseTextInput
              label="Tiêu đề"
              value={globalConfig.title}
              onChange={(value) => setGlobalConfig((prev) => ({ ...prev, title: value }))}
            />
          </div>
          <div>
            <BaseTextInput
              label="Mô tả"
              value={globalConfig.linkDescription}
              onChange={(value) => setGlobalConfig((prev) => ({ ...prev, linkDescription: value }))}
            />
          </div>
          <div>
            <BaseTextarea
              label="Nội dung"
              value={globalConfig.message}
              onChange={(value) => setGlobalConfig((prev) => ({ ...prev, message: value }))}
            />
          </div>
          <div>
            <DateTimePicker
              label="Thời gian chạy"
              defaultValue={globalConfig.timeStart}
              onChange={(value) =>
                setGlobalConfig((prev) => ({ ...prev, timeStart: value ?? undefined }))
              }
            />
          </div>
        </div>
      </div>
    </div>
  )
}
