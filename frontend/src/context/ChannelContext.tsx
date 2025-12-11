"use client"

import { createContext, useContext } from "react"
import type { Channel } from "@/features/channel/types"

export const ChannelContext = createContext<Channel[]>([])

export const useChannels = () => useContext(ChannelContext)
