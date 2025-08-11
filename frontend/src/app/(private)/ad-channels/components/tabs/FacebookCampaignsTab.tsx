import { useCampaignsQuery } from "@/hooks/queries/useCampaignsQuery";
import { useMemo } from "react";
import { useAccountsWithAdChannels, useAdChannelSelection } from "../../provider";
import CampaignTable from "../tables/CampaignTable";


export default function FacebookCampaignTab() {
	const { accounts } = useAccountsWithAdChannels();
	const { selectedAccountId, selectedChannelId } = useAdChannelSelection();

	const { internalAccountId, accountId } = useMemo(() => {
		if (!accounts || !selectedChannelId) return { internalAccountId: null, accountId: null };

		const acc = accounts.find(a => a.id === selectedAccountId);
		const pivot = acc?.accountAdChannels?.find(
			x => (x.adChannel?.id ?? x.adChannelId) === selectedChannelId
		);

		return {
			internalAccountId: acc?.id ?? null, // hoặc field phù hợp với BE internalAccountId
			accountId: pivot?.adChannel?.adProviderId ?? null, // ad account id (vd act_123 hoặc 123)
		};
	}, [accounts, selectedAccountId, selectedChannelId]);

	// Gọi hook React Query đã viết
	const { data, isLoading, error, refetch } = useCampaignsQuery({
		internalAccountId: internalAccountId ?? undefined,
		accountId: accountId ?? undefined,
		limit: 100,
	});

	if (!selectedChannelId) return <div className="p-4">Chưa chọn kênh quảng cáo</div>;
	if (!internalAccountId || !accountId) return <div className="p-4">Thiếu account id nội bộ hoặc Facebook ad account id</div>;
	if (isLoading) return <div className="p-4">Đang tải campaign…</div>;
	if (error) return <div className="p-4 text-red-600">Lỗi: {error.message}</div>;

	return (
		<div className="">

			<CampaignTable />
		</div>
	);
}