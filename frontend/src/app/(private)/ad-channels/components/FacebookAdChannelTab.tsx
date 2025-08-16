'use client';

import { TableConfigSource } from '@/features/table-config/types';
import clsx from 'clsx';
import { FolderKanban, LayoutDashboard, SquareKanban } from 'lucide-react';
import { ReactNode, useMemo } from 'react';
import { ActiveTableConfigProvider } from '../provider.active-config';
import { useAdChannels } from '../provider.ad-channels'; // <-- import provider bạn vừa sửa
import FacebookAdsetsTab from './tabs/FacebookAdsetsTab';
import FacebookAdsTab from './tabs/FacebookAdsTab';
import FacebookCampaignTab from './tabs/FacebookCampaignsTab';

const TABS: { key: TableConfigSource; label: string; icon: ReactNode }[] = [
	{ key: TableConfigSource.CAMPAIGNS, label: 'Chiến dịch', icon: <FolderKanban size={18} /> },
	{ key: TableConfigSource.ADSETS, label: 'Nhóm quảng cáo', icon: <LayoutDashboard size={18} /> },
	{ key: TableConfigSource.ADS, label: 'Quảng cáo', icon: <SquareKanban size={18} /> },
];

export default function FacebookAdChannelTab() {
	const { selectedTab, setTab } = useAdChannels();
	const tabs = useMemo(() => TABS, []);

	return (
		<div className="w-full">
			<div className="px-4 pt-2 flex items-center gap-2 bg-gray-100 overflow-hidden">
				{tabs.map(({ key, label, icon }) => {
					const isActive = selectedTab === key;
					return (
						<button
							key={key}
							type="button"
							onClick={() => setTab(key)}
							className={clsx(
								'px-3 pt-3 pb-2 flex items-center gap-2 text-[0.9rem] leading-none select-none min-w-[220px] font-semibold border-b-[3px] rounded-t-md transition-colors',
								isActive
									? 'border-primary text-primary bg-primary-bg shadow-2xl'
									: 'border-transparent text-gray-500 hover:text-gray-900 bg-white shadow'
							)}
							aria-current={isActive ? 'page' : undefined}
						>
							{icon}
							{label}
						</button>
					);
				})}
			</div>

			<ActiveTableConfigProvider tab={selectedTab}>
				<div className="p-4">
					{selectedTab === 'campaigns' && <FacebookCampaignTab />}
					{selectedTab === 'adsets' && <FacebookAdsetsTab />}
					{selectedTab === 'ads' && <FacebookAdsTab />}
				</div>
			</ActiveTableConfigProvider>
		</div>
	);
}
