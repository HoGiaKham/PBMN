import { useState } from 'react'
import { Facebook, Mail } from 'lucide-react'

export type TabType = 'facebook' | 'google'

export function AccountTabSwitcher({
	onTabChange,
}: {
	onTabChange: (tab: TabType) => void
}) {
	const [activeTab, setActiveTab] = useState<TabType>('facebook')

	const handleTabClick = (tab: TabType) => {
		setActiveTab(tab)
		onTabChange(tab)
	}

	return (
		<div className="flex gap-4 border-b border-line mb-6">
			<button
				className={`px-4 py-2 flex items-center gap-2 border-b-2 transition ${
					activeTab === 'facebook'
						? 'border-primary text-primary font-semibold'
						: 'border-transparent text-gray-500 hover:text-primary'
				}`}
				onClick={() => handleTabClick('facebook')}
			>
				<Facebook className="w-4 h-4" />
				Facebook
			</button>

			<button
				className={`px-4 py-2 flex items-center gap-2 border-b-2 transition ${
					activeTab === 'google'
						? 'border-primary text-primary font-semibold'
						: 'border-transparent text-gray-500 hover:text-primary'
				}`}
				onClick={() => handleTabClick('google')}
			>
				<Mail className="w-4 h-4" />
				Google
			</button>
		</div>
	)
}
