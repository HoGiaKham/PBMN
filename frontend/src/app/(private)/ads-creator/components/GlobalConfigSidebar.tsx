"use client"

import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { useState } from "react"
import { AdMetadata } from "./FileCard"

interface GlobalConfigSidebarProps {
  globalConfig: AdMetadata
  setGlobalConfig: React.Dispatch<React.SetStateAction<AdMetadata>>
  templates: TemplateCampaign[]
  pageWelcomeMessages: PageWelcomeMessage[]
}

export default function GlobalConfigSidebar({
  globalConfig,
  setGlobalConfig,
  templates,
  pageWelcomeMessages,
}: GlobalConfigSidebarProps) {
  const [selected, setSelected] = useState<TemplateCampaign | null>(null)
  const [selectedPageWelcomeMessage, setSelectedPageWelcomeMessage] =
    useState<PageWelcomeMessage | null>(null)

  return (
    <div className="relative w-[400px] h-screen-minus-header">
      <div className="fixed bottom-0 w-[400px] h-screen-minus-header bg-white border-l border-line p-content">
        <div className="w-full h-full space-y-3">
          <h3 className="font-bold">Cấu hình chung</h3>
          <DefaultSelectDropdown
            label="Mẫu chiến dịch"
            options={templates}
            value={selected}
            onChange={(data) => setSelected(data)}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt}
          />
          <DefaultSelectDropdown
            label="Tin nhắn mẫu"
            options={pageWelcomeMessages}
            value={selectedPageWelcomeMessage}
            onChange={(data) => setSelectedPageWelcomeMessage(data)}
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
            <BaseTextarea
              label="Nội dung"
              value={globalConfig.content}
              onChange={(value) => setGlobalConfig((prev) => ({ ...prev, content: value }))}
            />
          </div>
          <div>
            <DateTimePicker
              label="Thời gian chạy"
              defaultValue={globalConfig.timeRun}
              onChange={(value) =>
                setGlobalConfig((prev) => ({ ...prev, timeRun: value ?? undefined }))
              }
            />
          </div>
        </div>
      </div>
    </div>
  )
}
