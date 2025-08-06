'use client'

import clsx from 'clsx'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

export type TabType = 'facebook' | 'google'

export function AccountTabSwitcher({ onTabChange }: { onTabChange: (tab: TabType) => void }) {
	const router = useRouter()
	const searchParams = useSearchParams()

	// Đọc tab từ URL query
	const tabFromUrl = searchParams.get('tab') as TabType | null
	const [activeTab, setActiveTab] = useState<TabType>(tabFromUrl || 'facebook')

	// Update state khi URL thay đổi (nếu người dùng nhập URL thủ công)
	useEffect(() => {
		if (tabFromUrl && tabFromUrl !== activeTab) {
			setActiveTab(tabFromUrl)
			onTabChange(tabFromUrl)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [tabFromUrl])

	const handleTabClick = (tab: TabType) => {
		setActiveTab(tab)
		onTabChange(tab)

		const newSearchParams = new URLSearchParams(searchParams.toString())
		newSearchParams.set('tab', tab)

		// Thay đổi URL mà không reload trang
		router.replace(`?${newSearchParams.toString()}`)
	}

	return (
		<div className="flex gap-4 border-b border-line mb-6">

			<button
				className={clsx(
					'px-4 py-2 flex items-center gap-2 border-b-2 transition font-semibold',
					activeTab === 'facebook'
						? 'border-primary text-primary'
						: 'border-transparent text-gray-500 hover:text-primary'
				)}
				onClick={() => handleTabClick('facebook')}
			>
				<Image src="/icons/facebook.svg" alt="Facebook" width={20} height={20} />
				Facebook
			</button>

			<button
				className={clsx(
					'px-4 py-2 flex items-center gap-2 border-b-2 transition font-semibold',
					activeTab === 'google'
						? 'border-primary text-primary'
						: 'border-transparent text-gray-500 hover:text-primary'
				)}
				onClick={() => handleTabClick('google')}
			>
				<Image src="/icons/google.svg" alt="Google" width={20} height={20} />
				Google
			</button>
		</div>
	)
}
