'use client'

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { History, Wallet } from "lucide-react"
import { useEffect, useState } from "react"
import FacebookAccountTab from "./components/FacebookAccountTab"
import { AccountTabSwitcher, TabType } from "./components/TabSwitcher"

export default function AccountPage() {
	const { setHeaderSectionPage } = useManagementLayoutState()
	const [currentTab, setCurrentTab] = useState<TabType>('facebook')

	useEffect(() => {
		setHeaderSectionPage({
			title: 'Quản lý tài khoản',
			subTitle: 'Management your accounts',
			icon: <Wallet className="text-primary" />,
			actions: [
				{
					label: 'Xem lịch sử hoạt động',
					variant: 'secondary',
					onClick: () => { alert('Chưa hỗ trợ tính năng này') },
					icon: <History size={18} />,
					className: 'pl-2 pr-4 flex gap-2 items-center border border-line',
				},
			],
		})
	}, [setHeaderSectionPage])

	return (
		<div className="p-6">
			<AccountTabSwitcher onTabChange={setCurrentTab} />

			{currentTab === 'facebook' && (<FacebookAccountTab />)}

			{currentTab === 'google' && (
				<div className="text-gray-500 italic">Tính năng Google đang phát triển...</div>
			)}
		</div>
	)
}
