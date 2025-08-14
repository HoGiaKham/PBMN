'use client'

import { AccountWithAdChannels } from '@/features/account/types'
import { useAccountsWithAdChannelsQuery } from '@/hooks/queries/useAccountsAdChannelsQuery'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

type Ctx = {
	// data
	accounts: AccountWithAdChannels[] | undefined
	isLoading: boolean
	error: unknown
	refetch: () => Promise<unknown>

	// selection
	selectedAccountId: number | null
	selectedChannelId: number | null

	// actions
	setAccount: (id: number | null) => void
	setChannel: (id: number | null) => void
}

const AdChannelsContext = createContext<Ctx | undefined>(undefined)

const parseId = (v: string | null): number | null => {
	if (!v) return null
	return /^\d+$/.test(v) ? Number(v) : null
}

export function AdChannelsProvider({ children }: { children: React.ReactNode }) {
	const { data: accounts, isLoading, error, refetch } = useAccountsWithAdChannelsQuery({ isActive: true })

	const router = useRouter()
	const pathname = usePathname()
	const searchParams = useSearchParams()

	const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null)
	const [selectedChannelId, setSelectedChannelId] = useState<number | null>(null)

	const updateQuery = useCallback((next: { accountId?: number | null; channelId?: number | null }) => {
		const params = new URLSearchParams(searchParams.toString())

		if (next.accountId === null || next.accountId === undefined) params.delete('act')
		else params.set('act', String(next.accountId))

		if (next.channelId === null || next.channelId === undefined) params.delete('id')
		else params.set('id', String(next.channelId))

		router.replace(`${pathname}?${params.toString()}`, { scroll: false })
	}, [router, pathname, searchParams])

	// Đồng bộ state từ URL + dữ liệu; normalize URL nếu cần
	useEffect(() => {
		if (!accounts?.length) return

		const qpAccountId = parseId(searchParams.get('act'))
		const qpChannelId = parseId(searchParams.get('id'))

		// chọn account: ưu tiên QP, fallback account có channel
		const acc =
			(qpAccountId && accounts.find(a => a.id === qpAccountId)) ||
			accounts.find(a => (a.accountAdChannels?.length ?? 0) > 0) ||
			null

		if (!acc) {
			setSelectedAccountId(null)
			setSelectedChannelId(null)
			updateQuery({ accountId: null, channelId: null })
			return
		}

		const channels = acc.accountAdChannels ?? []
		const chFromQP = qpChannelId
			? channels.find(x => (x.adChannel?.id ?? x.adChannelId) === qpChannelId)?.adChannel ?? null
			: null
		const firstCh = channels.find(x => !!x.adChannel)?.adChannel ?? null
		const ch = chFromQP ?? firstCh

		setSelectedAccountId(acc.id)
		setSelectedChannelId(ch?.id ?? null)

		const needNormalize = (qpAccountId ?? null) !== acc.id || (qpChannelId ?? null) !== (ch?.id ?? null)
		if (needNormalize) updateQuery({ accountId: acc.id, channelId: ch?.id ?? null })
	}, [accounts, searchParams, updateQuery])

	const setAccount = useCallback((accountId: number | null) => {
		setSelectedAccountId(accountId)

		if (accountId == null) {
			setSelectedChannelId(null)
			updateQuery({ accountId: null, channelId: null })
			return
		}

		const acc = accounts?.find(a => a.id === accountId)
		const firstCh = acc?.accountAdChannels?.find(x => !!x.adChannel)?.adChannel ?? null

		setSelectedChannelId(firstCh?.id ?? null)
		updateQuery({ accountId, channelId: firstCh?.id ?? null })
	}, [accounts, updateQuery])

	const setChannel = useCallback((channelId: number | null) => {
		setSelectedChannelId(channelId ?? null)
		updateQuery({ accountId: selectedAccountId, channelId: channelId ?? null })
	}, [selectedAccountId, updateQuery])

	const value = useMemo<Ctx>(() => ({
		accounts,
		isLoading,
		error,
		refetch,
		selectedAccountId,
		selectedChannelId,
		setAccount,
		setChannel,
	}), [accounts, isLoading, error, refetch, selectedAccountId, selectedChannelId, setAccount, setChannel])

	return (
		<AdChannelsContext.Provider value={value}>
			{children}
		</AdChannelsContext.Provider>
	)
}

export function useAdChannels() {
	const ctx = useContext(AdChannelsContext)
	if (!ctx) throw new Error('useAdChannels must be used within AdChannelsProvider')
	return ctx
}
