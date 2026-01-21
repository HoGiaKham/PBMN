"use client"

import { memo, useCallback, useMemo } from "react"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { LuLoader as LoaderIcon } from "react-icons/lu"
import type { TemplateItem } from "../types"

interface TemplateSelectionProps {
  templates: TemplateItem[]
  selectedTemplateId: string | null
  onChange: (templateId: string | null) => void
  isLoading: boolean
  disabled?: boolean
  hasAccountingConfigs: boolean
}

function TemplateSelectionInner({
  templates,
  selectedTemplateId,
  onChange,
  isLoading,
  disabled = false,
  hasAccountingConfigs,
}: TemplateSelectionProps) {
  // All hooks MUST be called unconditionally at the top level, before any early returns
  const getTemplateLabel = useCallback((template: TemplateItem): string => {
    return template.name
  }, [])

  const getTemplateValue = useCallback((template: TemplateItem): string => {
    // Support multiple template formats
    return template.id
  }, [])

  const handleChange = useCallback(
    (template: TemplateItem | null) => {
      if (!template) {
        onChange(null)
        return
      }
      const templateId = getTemplateValue(template)
      onChange(templateId)
    },
    [onChange, getTemplateValue],
  )

  // Find current selected template - must be called unconditionally before any returns
  const currentSelected = useMemo(() => {
    if (!selectedTemplateId || templates.length === 0) return null
    return templates.find((t) => t.id === selectedTemplateId) || null
  }, [templates, selectedTemplateId, getTemplateValue])

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-3 px-4 border border-slate-200 rounded-sm bg-slate-50">
        <LoaderIcon className="w-4 h-4 animate-spin text-primary" />
        <span className="text-sm text-slate-600">Đang tải danh sách template...</span>
      </div>
    )
  }

  if (templates.length === 0) {
    return (
      <div className="py-3 px-4 border border-slate-200 rounded-sm bg-slate-50 text-sm text-slate-500">
        {hasAccountingConfigs
          ? "Không có template nào khả dụng"
          : "Chưa có accounting integration nào được cấu hình"}
      </div>
    )
  }

  return (
    <DefaultSelectDropdown
      options={templates}
      value={currentSelected?.id || null}
      getLabel={getTemplateLabel}
      getValue={getTemplateValue}
      onChange={handleChange}
      label="Biểu mẫu"
      className="w-full"
      buttonClassName="w-full"
      disabled={disabled}
    />
  )
}

const TemplateSelection = memo(TemplateSelectionInner)

export default TemplateSelection
