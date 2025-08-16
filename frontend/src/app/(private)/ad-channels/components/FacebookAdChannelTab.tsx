'use client';

import { TableConfigSource } from '@/features/table-config/types';
import clsx from 'clsx';
import { FolderKanban, LayoutDashboard, SquareKanban } from 'lucide-react';
import { ReactNode, useCallback, useMemo } from 'react';
import { ActiveTableConfigProvider } from '../provider.active-config';
import { useAdChannels } from '../provider.ad-channels'; // <-- import provider bạn vừa sửa
import FacebookAdsetsTab from './tabs/FacebookAdsetsTab';
import FacebookAdsTab from './tabs/FacebookAdsTab';
import FacebookCampaignTab from './tabs/FacebookCampaignsTab';
import { AnimatePresence, motion } from 'framer-motion';

const TABS: { key: TableConfigSource; label: string; icon: ReactNode }[] = [
	{ key: TableConfigSource.CAMPAIGNS, label: 'Chiến dịch', icon: <FolderKanban size={18} /> },
	{ key: TableConfigSource.ADSETS, label: 'Nhóm quảng cáo', icon: <LayoutDashboard size={18} /> },
	{ key: TableConfigSource.ADS, label: 'Quảng cáo', icon: <SquareKanban size={18} /> },
];

export default function FacebookAdChannelTab() {
	const { selectedTab, goToTabWithQueryChanges } = useAdChannels();
	const tabs = useMemo(() => TABS, []);

	const handleChangeTab = useCallback(
		(nextTab: TableConfigSource) => {
			// Trường hợp quay lại Campaigns → clear cả campaignId & adsetId
			if (nextTab === TableConfigSource.CAMPAIGNS) {
				goToTabWithQueryChanges(nextTab, { campaignId: null, adsetId: null })
			}
			// Trường hợp quay lại Adsets từ nơi khác (ví dụ từ Ads) → clear adsetId
			else if (nextTab === TableConfigSource.ADSETS) {
				goToTabWithQueryChanges(nextTab, { adsetId: null })
			}
			// Trường hợp quay lại Adsets từ nơi khác (ví dụ từ Ads) → clear adsetId
			else if (nextTab === TableConfigSource.ADS) {
				goToTabWithQueryChanges(nextTab, {})
			}
		},
		[goToTabWithQueryChanges]
	);

	const TabBody = useMemo(() => {
		switch (selectedTab) {
			case TableConfigSource.CAMPAIGNS:
				return <FacebookCampaignTab />;
			case TableConfigSource.ADSETS:
				return <FacebookAdsetsTab />;
			case TableConfigSource.ADS:
				return <FacebookAdsTab />;
			default:
				return null;
		}
	}, [selectedTab]);

	return (
		<div className="w-full">
			<div className="px-4 pt-2 flex items-center gap-2 bg-gray-100 overflow-hidden">
				{tabs.map(({ key, label, icon }) => {
					const isActive = selectedTab === key;
					return (
						<button
							key={key}
							type="button"
							tabIndex={-1}
							onClick={() => handleChangeTab(key)}
							className={clsx(
								'!outline-none px-3 pt-3 pb-2 flex items-center gap-2 text-[0.9rem] leading-none select-none min-w-[220px] font-semibold border-b-[3px] rounded-t-md transition-colors',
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
					{/* <AnimatePresence mode="wait" initial={false}> */}
						<div
							// key={selectedTab}
							// initial={{ opacity: 0, filter: 'blur(3px)' }}
							// animate={{ opacity: 1, filter: 'blur(0px)' }}
							// exit={{ opacity: 0, filter: 'blur(3px)' }}
							// transition={{ duration: 0.18, ease: 'easeOut' }}
						>
							{TabBody}
						</div>
					{/* </AnimatePresence> */}
				</div>
			</ActiveTableConfigProvider>
		</div>
	);
}
