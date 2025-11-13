"use client"

import Modal from "@/components/common/modal/Modal"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import Image from "next/image"
import { useState } from "react"
import clsx from "clsx"
import { LuWebhook as Webhook, LuInfo as Info, LuMegaphone as Megaphone } from "react-icons/lu"
import WebhookSettings from "./FacebookChannelWebhookTab"

interface PageSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  channelId: string | null
  pageId: string | null
  pageName: string | null
  accessToken: string | null
  onWebhookStatusUpdate?: (pageId: string, webhookStatus: string) => void
}

type TabType = "webhook" | "general" | "notifications"

interface TabConfig {
  id: TabType
  label: string
  icon: React.ReactNode
}

const TABS: TabConfig[] = [
  { id: "webhook", label: "Webhook", icon: <Webhook className="h-4 w-4" /> },
  { id: "general", label: "Thông tin chung", icon: <Info className="h-4 w-4" /> },
  { id: "notifications", label: "Thông báo", icon: <Megaphone className="h-4 w-4" /> },
]

export default function PageSettingsModal({
  isOpen,
  onClose,
  pageId,
  pageName,
  accessToken,
  onWebhookStatusUpdate,
}: PageSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>("webhook")

  return (
    <Modal title="Cài đặt Trang" isOpen={isOpen} onClose={onClose}>
      <div className="w-[55vw] h-[75vh] overflow-hidden flex flex-col">
        {/* Page Header */}
        {pageId && (
          <div className="flex items-start gap-4 p-4 border-b border-line bg-gray-50">
            <Image
              src={getFacebookPictureUrl(pageId)}
              alt={pageName || `Page ${pageId}`}
              width={50}
              height={50}
              className="rounded-full min-w-[50px] min-h-[50px] max-w-[50px] max-h-[50px]"
            />
            <div className="flex flex-col flex-1">
              <h3 className="font-semibold text-[0.9rem] tracking-tight text-slate-700">
                {pageName || "Unknown Page"}
              </h3>
              <p className="mt-1 text-[0.775rem] tracking-tight text-slate-500">ID: {pageId}</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-line bg-white pt-3 px-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                "relative flex items-center gap-2 px-3.5 pt-2 pb-1.5 !outline-none rounded-t-df border-x border-t -mb-px transition duration-150",
                activeTab === tab.id
                  ? "text-slate-700 border-line bg-white"
                  : "text-slate-500 border-transparent hover:text-slate-900",
              )}
              aria-current={activeTab === tab.id ? "page" : undefined}
            >
              {tab.icon}
              <span className="align-middle tracking-[-0.025px] font-semibold text-[0.8rem]">
                {tab.label}
              </span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === "webhook" && pageId && accessToken && (
            <WebhookSettings
              pageId={pageId}
              accessToken={accessToken}
              onWebhookStatusUpdate={onWebhookStatusUpdate}
            />
          )}

          {activeTab === "general" && (
            <div className="space-y-4">
              <div className="p-4 bg-white rounded-lg border border-line">
                <h4 className="font-semibold text-sm text-gray-900 mb-3">Thông tin trang</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tên trang:</span>
                    <span className="font-medium">{pageName || "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">ID:</span>
                    <span className="font-mono text-xs">{pageId || "N/A"}</span>
                  </div>
                </div>
              </div>
              <div className="text-center py-8 text-gray-500 text-sm">
                Các cài đặt khác sẽ được bổ sung sau...
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="text-center py-12 text-gray-500 text-sm">
              <svg
                className="mx-auto h-16 w-16 text-gray-400 mb-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              <p>Cài đặt thông báo sẽ được bổ sung sau...</p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
