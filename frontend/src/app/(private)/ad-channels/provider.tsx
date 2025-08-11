'use client';

import { AccountWithAdChannels } from '@/features/account/types';
import { useAccountsWithAdChannelsQuery } from '@/hooks/queries/useAccountsAdChannelsQuery';
import { usePathname, useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

type ContextType = {
	accounts: AccountWithAdChannels[] | undefined;
	isLoading: boolean;
	error: Error | null;
	refetch: () => void;
};

const Context = createContext<ContextType | undefined>(undefined);

export function AdChannelsProvider({ children }: { children: React.ReactNode }) {
	const { data, isLoading, error, refetch } = useAccountsWithAdChannelsQuery();

	const value = useMemo<ContextType>(() => ({
		accounts: data,
		isLoading,
		error: error ?? null,
		refetch: () => void refetch(),
	}), [data, isLoading, error, refetch]);

	return (
		<Context.Provider value={value}>
			{children}
		</Context.Provider>
	);
}

export function useAccountsWithAdChannels() {
	const ctx = useContext(Context);
	if (!ctx) throw new Error('useAccountsWithAdChannels must be used within AdChannelsProvider');
	return ctx;
}


type Ctx = {
	accounts: ReturnType<typeof useAccountsWithAdChannels>['accounts'];
	isLoading: boolean;

	selectedAccountId: number | null;
	selectedChannelId: number | null;

	setAccount: (id: number) => void;
	setChannel: (id: number) => void;
};

const AdChannelSelectionContext = createContext<Ctx | undefined>(undefined);

export function AdChannelSelectionProvider({ children }: { children: React.ReactNode }) {
	const { accounts, isLoading } = useAccountsWithAdChannels();

	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
	const [selectedChannelId, setSelectedChannelId] = useState<number | null>(null);

	const updateQuery = (next: { accountId?: number | null; channelId?: number | null }) => {
		const params = new URLSearchParams(searchParams.toString());
		if (next.accountId != null) params.set('accountId', String(next.accountId));
		if (next.channelId != null) params.set('channelId', String(next.channelId));
		router.replace(`${pathname}?${params.toString()}`);
	};

	// Resolve mặc định từ URL hoặc phần tử đầu tiên
	useEffect(() => {
		if (!accounts || accounts.length === 0) return;

		const qpAccountId = Number(searchParams.get('accountId') ?? '');
		const qpChannelId = Number(searchParams.get('channelId') ?? '');

		const acc = accounts.find(a => a.id === qpAccountId) ?? accounts[0];

		const channels = acc.accountAdChannels ?? [];
		const chFromQP = channels.find(x => (x.adChannel?.id ?? x.adChannelId) === qpChannelId)?.adChannel;
		const ch = chFromQP ?? channels[0]?.adChannel ?? null;

		setSelectedAccountId(acc.id);
		setSelectedChannelId(ch ? ch.id : null);

		const needNormalize =
			String(qpAccountId || '') !== String(acc.id) ||
			String(qpChannelId || '') !== String(ch?.id ?? '');
		if (needNormalize) {
			updateQuery({ accountId: acc.id, channelId: ch?.id ?? null });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [accounts]);

	const setAccount = (accId: number) => {
		setSelectedAccountId(accId);
		const acc = accounts?.find(a => a.id === accId);
		const firstCh = acc?.accountAdChannels?.[0]?.adChannel;
		const chId = firstCh ? firstCh.id : null;
		setSelectedChannelId(chId);
		updateQuery({ accountId: accId, channelId: chId });
	};

	const setChannel = (chId: number) => {
		setSelectedChannelId(chId);
		updateQuery({ accountId: selectedAccountId, channelId: chId });
	};

	const value = useMemo<Ctx>(() => ({
		accounts,
		isLoading,
		selectedAccountId,
		selectedChannelId,
		setAccount,
		setChannel,
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}), [accounts, isLoading, selectedAccountId, selectedChannelId]);

	return (
		<AdChannelSelectionContext.Provider value={value}>
			{children}
		</AdChannelSelectionContext.Provider>
	);
}

export function useAdChannelSelection() {
	const ctx = useContext(AdChannelSelectionContext);
	if (!ctx) throw new Error('useAdChannelSelection must be used inside AdChannelSelectionProvider');
	return ctx;
}