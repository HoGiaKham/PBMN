'use client'

import { createContext, useContext } from 'react'
import { Channel } from '@/features/channel/types'

export const ChannelContext = createContext<Channel[]>([])

export const useChannels = () => useContext(ChannelContext)
