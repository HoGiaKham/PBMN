'use client';

import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import FacebookCampaignTab from './tabs/FacebookCampaignsTab';
import FacebookAdsetsTab from './tabs/FacebookAdsetsTab';
import FacebookAdsTab from './tabs/FacebookAdsTab';

type TabKey = 'campaigns' | 'adsets' | 'ads';

const TABS: { key: TabKey; label: string }[] = [
	{ key: 'campaigns', label: 'Chiến dịch' },
	{ key: 'adsets', label: 'Nhóm quảng cáo' },
	{ key: 'ads', label: 'Quảng cáo' },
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
			<div className="px-4 pt-2 flex items-center gap-2 border-b border-line">
				{tabs.map(({ key, label }) => {
					const isActive = activeTab === key;
					return (
						<button
							key={key}
							type='button'
							onClick={() => onChangeTab(key)}
							className={clsx(
								'px-4 py-2 text-[0.9rem] font-semibold border-b-[4px] -mb-px transition-colors',
								isActive
									? 'border-primary text-primary'
									: 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
							)}
							aria-current={isActive ? 'page' : undefined}
						>
							{label}
						</button>
					);
				})}
			</div>

			<div className="p-4">
				{activeTab === 'campaigns' && <FacebookCampaignTab />}
				{activeTab === 'adsets' && <FacebookAdsetsTab />}
				{activeTab === 'ads' && <FacebookAdsTab />}
			</div>
		</div>
	);
}
