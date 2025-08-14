'use client';

import clsx from 'clsx';
import { FolderKanban, LayoutDashboard, SquareKanban } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ReactNode, useMemo } from 'react';
import FacebookAdsetsTab from './tabs/FacebookAdsetsTab';
import FacebookAdsTab from './tabs/FacebookAdsTab';
import FacebookCampaignTab from './tabs/FacebookCampaignsTab';

type TabKey = 'campaigns' | 'adsets' | 'ads';

const TABS: { key: TabKey; label: string, icon: ReactNode }[] = [
	{ key: 'campaigns', label: 'Chiến dịch', icon: <FolderKanban size={18} /> },
	{ key: 'adsets', label: 'Nhóm quảng cáo', icon: <LayoutDashboard size={18} /> },
	{ key: 'ads', label: 'Quảng cáo', icon: <SquareKanban size={18} /> },
];

export default function FacebookAdChannelTab() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const activeTab = (searchParams.get('tab') as TabKey) ?? 'campaigns';

	const makeUrl = (key: TabKey) => {
		const params = new URLSearchParams(searchParams.toString());
		params.set('tab', key);
		return `${pathname}?${params.toString()}`;
	};

	const onChangeTab = (key: TabKey) => {
		router.replace(makeUrl(key), { scroll: false });
	};

	const tabs = useMemo(() => TABS, []);

	return (
		<div className="w-full">
			<div className="px-4 pt-2 flex items-center gap-2 bg-gray-100 overflow-hidden">
				{tabs.map(({ key, label, icon }) => {
					const isActive = activeTab === key;
					return (
						<button
							key={key}
							type='button'
							onClick={() => onChangeTab(key)}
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

			<div className="">

			</div>

			<div className="p-4">
				{activeTab === 'campaigns' && <FacebookCampaignTab />}
				{activeTab === 'adsets' && <FacebookAdsetsTab />}
				{activeTab === 'ads' && <FacebookAdsTab />}
			</div>
		</div>
	);
}
