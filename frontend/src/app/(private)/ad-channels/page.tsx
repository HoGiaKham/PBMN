'use client';

import AdAccountDropdown from './components/AdAccountDropdown';
import FacebookAdChannelTab from './components/FacebookAdChannelTab';
import { useAdChannelSelection } from './provider.account';

export default function Page() {
	const {
		accounts,
		isLoading,
		selectedAccountId,
		selectedChannelId,
		setChannel,
	} = useAdChannelSelection();

	if (isLoading)
		return <div className="p-10 text-medium text-center">Đang tải…</div>;
	// if (!accounts?.length || accounts?.length <= 0 || !accounts?.find(acc => acc.accountAdChannels?.length > 0))
	// 	return <div className="p-10 text-medium text-center">Không có tài khoản nào</div>;
	// if (!selectedAccountId)
	// 	return <div className="p-10 text-medium text-center">Đang chọn mặc định…</div>;
	// if (!selectedChannelId)
	// 	return <div className="p-10 text-medium text-center">Đang chọn mặc định…</div>;

	return (
		<div className="w-full">
			<div className='p-4 border-b border-line flex justify-between'>
				<AdAccountDropdown
					accounts={accounts}
					selectedAccountId={selectedAccountId}
					selectedChannelId={selectedChannelId}
					onSelectChannel={setChannel}
				/>
				{/* <div className="flex items-center gap-2">
					<Button type='button' variant='secondary' className="px-2 py-1 border rounded">
						Refetch
					</Button>
				</div> */}
			</div>

			<div className=''>
				<FacebookAdChannelTab />
			</div>
		</div>
	);
}
