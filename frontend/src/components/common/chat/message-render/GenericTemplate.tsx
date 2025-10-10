"use client"

import clsx from "clsx"
import Image from "next/image"

interface GenericTemplateProps {
  templateData: {
    type: "generic" | "button"
    title?: string
    subtitle?: string
    image_url?: string
    cta?: Array<{
      title?: string
      url?: string
      type?: string
    }>
    buttons?: Array<{
      title?: string
      url?: string
      type?: string
    }>
  }
  direction: "inbound" | "outbound"
}

/**
 * Component render Generic Template từ Facebook
 * Hỗ trợ: Generic Template, Button Template
 */
export default function GenericTemplate({ templateData, direction }: GenericTemplateProps) {
  const isOutbound = direction === "outbound"
  const buttons = templateData.cta || templateData.buttons || []

  return (
    <div
      className={clsx(
        "max-w-sm rounded-xl border overflow-hidden shadow-sm",
        isOutbound
          ? "bg-blue-50 border-blue-200"
          : "bg-white border-slate-200"
      )}
    >
      {/* Image (nếu có) */}
      {templateData.image_url && (
        <div className="relative w-full h-40 bg-slate-100">
          <Image
            src={templateData.image_url}
            alt={templateData.title || "Template image"}
            fill
            className="object-cover"
            unoptimized
          />
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {/* Title */}
        {templateData.title && (
          <div
            className={clsx(
              "font-semibold text-sm mb-2 whitespace-pre-wrap",
              isOutbound ? "text-blue-900" : "text-slate-800"
            )}
          >
            {templateData.title}
          </div>
        )}

        {/* Subtitle */}
        {templateData.subtitle && (
          <div
            className={clsx(
              "text-xs mb-3 whitespace-pre-wrap",
              isOutbound ? "text-blue-700" : "text-slate-600"
            )}
          >
            {templateData.subtitle}
          </div>
        )}

        {/* Buttons/CTA */}
        {buttons.length > 0 && (
          <div className="space-y-2 mt-3">
            {buttons.map((button, index) => {
              const isPhoneButton = button.title === "phone_number"
              const displayText = isPhoneButton ? button.url : button.title
              const actionValue = isPhoneButton ? button.type : button.url

              return (
                <div
                  key={index}
                  className={clsx(
                    "w-full px-4 py-2.5 rounded-lg text-center font-medium text-sm transition-colors",
                    isOutbound
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "bg-slate-700 text-white hover:bg-slate-800"
                  )}
                >
                  {isPhoneButton ? (
                    <a href={`tel:${actionValue}`} className="block">
                      📞 {displayText || actionValue}
                    </a>
                  ) : button.type === "web_url" ? (
                    <a
                      href={actionValue}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      {displayText}
                    </a>
                  ) : (
                    <span>{displayText || actionValue}</span>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

