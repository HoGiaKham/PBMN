'use client';

import { AccountWithAdChannels } from '@/features/account/types';
import { TableConfigSource } from '@/features/table-config/types';
import { useAccountsWithAdChannelsQuery } from '@/hooks/queries/useAccountsAdChannelsQuery';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type Ctx = {
	// data
	accounts: AccountWithAdChannels[] | undefined;
	isLoading: boolean;
	error: unknown;
	refetch: () => Promise<unknown>;

	// selection
	selectedAccountId: number | null;
	selectedChannelId: number | null;
	selectedTab: TableConfigSource;

	// actions
	setAccount: (id: number | null) => void;
	setChannel: (id: number | null) => void;
	setTab: (tab: TableConfigSource) => void;
};

const AdChannelsContext = createContext<Ctx | undefined>(undefined);

const parseId = (v: string | null): number | null => (!v || !/^\d+$/.test(v) ? null : Number(v));
const parseTab = (v: string | null): TableConfigSource => (v === TableConfigSource.ADSETS || v === TableConfigSource.ADS ? v : TableConfigSource.CAMPAIGNS);

export function AdChannelsProvider({ children }: { children: React.ReactNode }) {
	const { data: accounts, isLoading, error, refetch } = useAccountsWithAdChannelsQuery({ isActive: true });
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
	const [selectedChannelId, setSelectedChannelId] = useState<number | null>(null);
	const [selectedTab, setSelectedTab] = useState<TableConfigSource>(TableConfigSource.CAMPAIGNS);

	const updateQuery = useCallback(
		(next: { accountId?: number | null; channelId?: number | null; tab?: TableConfigSource | null }) => {
			const params = new URLSearchParams(searchParams.toString());

			// act
			if (next.accountId === null) {
				params.delete('act');
			} else if (next.accountId !== undefined) {
				params.set('act', String(next.accountId));
			}

			// id
			if (next.channelId === null) {
				params.delete('id');
			} else if (next.channelId !== undefined) {
				params.set('id', String(next.channelId));
			}

			// tab: nếu undefined hoặc null thì giữ nguyên (không làm gì)
			if (next.tab !== undefined && next.tab !== null) {
				params.set('tab', next.tab);
			}

			router.replace(`${pathname}?${params.toString()}`, { scroll: false });
		},
		[router, pathname, searchParams]
	);

	// Đồng bộ state từ URL + dữ liệu; normalize URL nếu cần
	useEffect(() => {
		if (!accounts?.length) return;

		const qpAccountId = parseId(searchParams.get('act'));
		const qpChannelId = parseId(searchParams.get('id'));
		const qpTab = parseTab(searchParams.get('tab'));

		// chọn account: ưu tiên QP, fallback account có channel
		const acc =
			(qpAccountId && accounts.find((a) => a.id === qpAccountId)) ||
			accounts.find((a) => (a.accountAdChannels?.length ?? 0) > 0) ||
			null;

		if (!acc) {
			setSelectedAccountId(null);
			setSelectedChannelId(null);
			setSelectedTab(qpTab);
			updateQuery({ accountId: null, channelId: null, tab: qpTab });
			return;
		}

		const channels = acc.accountAdChannels ?? [];
		const chFromQP = qpChannelId
			? channels.find((x) => (x.adChannel?.id ?? x.adChannelId) === qpChannelId)?.adChannel ?? null
			: null;
		const firstCh = channels.find((x) => !!x.adChannel)?.adChannel ?? null;
		const ch = chFromQP ?? firstCh;

		setSelectedAccountId(acc.id);
		setSelectedChannelId(ch?.id ?? null);
		setSelectedTab(qpTab);

		const needNormalize =
			(qpAccountId ?? null) !== acc.id || (qpChannelId ?? null) !== (ch?.id ?? null) || parseTab(searchParams.get('tab')) !== qpTab;

		if (needNormalize) updateQuery({ accountId: acc.id, channelId: ch?.id ?? null, tab: qpTab });
	}, [accounts, searchParams, updateQuery]);

	const setAccount = useCallback(
		(accountId: number | null) => {
			setSelectedAccountId(accountId);

			if (accountId == null) {
				setSelectedChannelId(null);
				updateQuery({ accountId: null, channelId: null }); // giữ tab hiện tại
				return;
			}

			const acc = accounts?.find((a) => a.id === accountId);
			const firstCh = acc?.accountAdChannels?.find((x) => !!x.adChannel)?.adChannel ?? null;

			setSelectedChannelId(firstCh?.id ?? null);
			updateQuery({ accountId, channelId: firstCh?.id ?? null }); // giữ tab hiện tại
		},
		[accounts, updateQuery]
	);

	const setChannel = useCallback(
		(channelId: number | null) => {
			setSelectedChannelId(channelId ?? null);
			updateQuery({ accountId: selectedAccountId, channelId: channelId ?? null }); // giữ tab hiện tại
		},
		[selectedAccountId, updateQuery]
	);

	const setTab = useCallback(
		(tab: TableConfigSource) => {
			setSelectedTab(tab);
			updateQuery({ tab }); // chỉ đổi tab, giữ act/id
		},
		[updateQuery]
	);

	const value = useMemo<Ctx>(
		() => ({
			accounts,
			isLoading,
			error,
			refetch,
			selectedAccountId,
			selectedChannelId,
			selectedTab,
			setAccount,
			setChannel,
			setTab,
		}),
		[accounts, isLoading, error, refetch, selectedAccountId, selectedChannelId, selectedTab, setAccount, setChannel, setTab]
	);

	return <AdChannelsContext.Provider value={value}>{children}</AdChannelsContext.Provider>;
}

export function useAdChannels() {
	const ctx = useContext(AdChannelsContext);
	if (!ctx) throw new Error('useAdChannels must be used within AdChannelsProvider');
	return ctx;
}
