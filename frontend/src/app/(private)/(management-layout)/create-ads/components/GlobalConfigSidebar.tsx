"use client"

import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import { AdMetadata } from "./FileCard"

interface GlobalConfigSidebarProps {
  globalConfig: AdMetadata
  setGlobalConfig: React.Dispatch<React.SetStateAction<AdMetadata>>
}

export default function GlobalConfigSidebar({
  globalConfig,
  setGlobalConfig,
}: GlobalConfigSidebarProps) {
  return (
    <div className="relative w-[400px] h-screen-minus-header-section">
      <div className="fixed bottom-0 w-[400px] h-screen-minus-header-section bg-white border-l border-line p-content">
        <div className="w-full h-full space-y-3">
          <h3 className="font-bold">Cấu hình chung</h3>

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
