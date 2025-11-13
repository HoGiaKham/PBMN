"use client"

import { getChannelSettingsBatch } from "@/features/channel/services/channel-service"
import { ChannelSettingsDto } from "@/features/channel/types"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { QuickReplyTemplate } from "@/features/conversation-quick-reply-template"
import { QuickReplyTemplate } from "@/features/conversation-quick-reply-template"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

interface ChannelSettingsContextValue {
  settings: Record<string, ChannelSettingsDto>
  allTags: Tag[]
  allUsers: Array<{ id: number; fullName: string }> // Users từ tất cả channels
  loading: boolean

  getSettings: (channelId: string) => ChannelSettingsDto | undefined
  refreshSettings: () => Promise<void>
}

const ChannelSettingsContext = createContext<ChannelSettingsContextValue | null>(null)

export function ChannelSettingsProvider({
  children,
  channelIds,
}: {
  children: ReactNode
  channelIds: string[]
}) {
  const [settings, setSettings] = useState<Record<string, ChannelSettingsDto>>({})
  const [loading, setLoading] = useState(false)

  const channelIdsStr = useMemo(() => channelIds.join(","), [channelIds])

  useEffect(() => {
    const loadSettings = async () => {
      if (channelIds.length === 0) {
        setSettings({})
        return
      }

      setLoading(true)
      try {
        const settingsData = await getChannelSettingsBatch(channelIds)
        setSettings(normalizeSettings(settingsData))
      } catch (error) {
        console.error("Failed to load channel settings:", error)
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelIdsStr])

  const allTags = useMemo(() => {
    const tagsMap = new Map<string, Tag>()

    Object.values(settings).forEach((setting: ChannelSettingsDto) => {
      if (setting.tags) {
        setting.tags.forEach((tag: Tag) => {
          if (!tagsMap.has(tag.globalKey)) {
            tagsMap.set(tag.globalKey, tag)
          }
        })
      }
    })

    return Array.from(tagsMap.values())
  }, [settings])

  const allUsers = useMemo(() => {
    const usersMap = new Map<number, { id: number; fullName: string }>() 

    Object.values(settings).forEach((setting: ChannelSettingsDto) => {
      if (setting.users) {
        setting.users.forEach((user: { id: number; fullName: string }) => {
          if (!usersMap.has(user.id)) {
            usersMap.set(user.id, user)
          }
        })
      }
    })

    return Array.from(usersMap.values())
  }, [settings])

  const getSettings = useMemo(
    () =>
      (channelId: string): ChannelSettingsDto | undefined => {
        return settings[channelId]
      },
    [settings],
  )

  const refreshSettings = useCallback(async () => {
    if (channelIds.length === 0) {
      setSettings({})
      return
    }

    setLoading(true)
    try {
      const settingsData = await getChannelSettingsBatch(channelIds)
      setSettings(normalizeSettings(settingsData))
    } catch (error) {
      console.error("Failed to load channel settings:", error)
    } finally {
      setLoading(false)
    }
  }, [channelIds])

  const value: ChannelSettingsContextValue = useMemo(
    () => ({
      settings,
      allTags,
      allUsers,
      loading,
      getSettings,
      refreshSettings,
    }),
    [settings, allTags, allUsers, loading, getSettings, refreshSettings],
  )

  return <ChannelSettingsContext.Provider value={value}>{children}</ChannelSettingsContext.Provider>
}

export function useChannelSettingsContext() {
  const context = useContext(ChannelSettingsContext)
  if (!context) {
    throw new Error("useChannelSettingsContext must be used within ChannelSettingsProvider")
  }
  return context
}

function normalizeTag(tag: Tag): Tag {
  return {
    ...tag,
    id: String(tag.id),
    channelId: String(tag.channelId),
    createdBy: tag.createdBy ? String(tag.createdBy) : undefined,
    creator: tag.creator
      ? {
          ...tag.creator,
          id: String(tag.creator.id),
        }
      : tag.creator,
  }
}

function normalizeQuickReplyTemplate(template: QuickReplyTemplate): QuickReplyTemplate {
  return {
    ...template,
    channelId: String(template.channelId),
    topic: template.topic
      ? {
          ...template.topic,
          channelId: String(template.topic.channelId),
          createdBy: template.topic.createdBy ? String(template.topic.createdBy) : undefined,
          creator: template.topic.creator
            ? { ...template.topic.creator, id: String(template.topic.creator.id) }
            : template.topic.creator,
        }
      : template.topic,
    createdBy: template.createdBy ? String(template.createdBy) : undefined,
    updatedBy: template.updatedBy ? String(template.updatedBy) : undefined,
  }
}

function normalizeSettings(
  settings: Record<string, ChannelSettingsDto>,
): Record<string, ChannelSettingsDto> {
  return Object.fromEntries(
    Object.entries(settings).map(([key, value]) => [
      key,
      {
        ...value,
        tags: value.tags?.map(normalizeTag) ?? [],
        quickTemplateMessages: value.quickTemplateMessages?.map(normalizeQuickReplyTemplate) ?? [],
        users: value.users?.map((user) => ({ ...user, id: String(user.id) })) ?? [],
        channelId: String(value.channelId),
      },
    ]),
  )
}
