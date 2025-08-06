'use client'

import { useEffect, useState } from "react"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useAccountsQuery } from "@/hooks/queries/useAccountsQuery"
import { BASE_URL } from "@/lib/constants"
import { Link, RefreshCw, Wallet } from "lucide-react"
import { AccountTabSwitcher, TabType } from "./components/TabSwitcher"
import AccountMenu from "./components/AccountMenu"

export default function AccountPage() {
	const { setHeaderSectionPage } = useManagementLayoutState()
	const { data, isLoading, refetch } = useAccountsQuery()

	const [currentTab, setCurrentTab] = useState<TabType>('facebook')

	useEffect(() => {
		setHeaderSectionPage({
			title: 'Quản lý tài khoản',
			subTitle: 'Management your accounts',
			icon: <Wallet className="text-primary" />,
			actions: [
				{
					label: 'Tải lại',
					onClick: () => { refetch() },
					icon: <RefreshCw size={16} />,
					variant: 'secondary',
					className: 'pl-2 pr-4 flex gap-2 items-center border border-line',
				},
				{
					label: 'Kết nối Facebook',
					onClick: () => { window.location.href = BASE_URL + '/api/auth/facebook' },
					icon: <Link size={18} />,
					className: 'pl-2 pr-4 flex gap-2 items-center',
				},
			],
		})
	}, [refetch, setHeaderSectionPage])

	return (
		<div className="p-6">
			{/* Tabs */}
			<AccountTabSwitcher onTabChange={setCurrentTab} />

			{/* Nội dung theo tab */}
			{currentTab === 'facebook' && (
				<div>
					{data && data.length > 0 ? (<AccountMenu data={data} />) : (<MissingError />)}
				</div>
			)}

			{currentTab === 'google' && (
				<div className="text-gray-500 italic">Tính năng Google đang phát triển...</div>
			)}
		</div>
	)
}

function MissingError() {
	return (
		<div className="py-10 text-center font-bold text-xl">
			<p>Chưa kết nối với tài khoản nào</p>
		</div>
	)
}
