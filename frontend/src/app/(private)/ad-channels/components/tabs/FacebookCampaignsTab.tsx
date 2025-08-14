import { useCampaignsInfiniteQuery } from "@/hooks/queries/useCampaignsQuery";
import { useMemo } from "react";
import { useAccountsWithAdChannels, useAdChannelSelection } from "../../provider.account";
import CampaignTable from "../tables/CampaignTable";
import { useAdChannelsTableConfig } from "../../provider.table-config";

export default function FacebookCampaignTab() {
	const { visibleColumns, activeConfig, configs, setActiveConfigId } = useAdChannelsTableConfig();
	const { accounts } = useAccountsWithAdChannels();
	const { selectedAccountId, selectedChannelId } = useAdChannelSelection();
	const { internalAccountId, accountId } = useMemo(() => {
		if (!accounts || !selectedChannelId) return { internalAccountId: null, accountId: null };

		const acc = accounts.find((a) => a.id === selectedAccountId);
		const pivot = acc?.accountAdChannels?.find(
			(x) => (x.adChannel?.id ?? x.adChannelId) === selectedChannelId
		);

		return {
			internalAccountId: acc?.id ?? null,                  // id nội bộ
			accountId: pivot?.adChannel?.adProviderId ?? null,   // FB ad account id (act_123/123)
		};
	}, [accounts, selectedAccountId, selectedChannelId]);

	const {
		data,
		error,
		isLoading,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
	} = useCampaignsInfiniteQuery({
		internalAccountId: internalAccountId,
		accountId: accountId,
		limit: 30,
	});

	const flatItems = useMemo(() => {
		return data?.pages?.flatMap((p) => p.data ?? []) ?? [];
	}, [data?.pages])

	// Sau khi đã gọi hook, mới render theo điều kiện
	if (!selectedChannelId) return <div className="p-4">Chưa chọn kênh quảng cáo</div>;
	if (isLoading) return <div className="p-4">Đang tải campaign…</div>;
	if (error) return <div className="p-4 text-red-600">Lỗi: {error.message}</div>;

	console.log(visibleColumns, activeConfig, configs);


	return (
		<CampaignTable
			data={{ items: flatItems, hasMore: !!hasNextPage }}
			hasMore={!!hasNextPage}
			isFetchingMore={isFetchingNextPage}
			onLoadMore={() => fetchNextPage()}
		/>
	);
}
