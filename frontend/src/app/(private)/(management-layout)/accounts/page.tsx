'use client'

import { useManagementLayoutState } from "@/context/ManagementLayoutContext";
import { useAccountsQuery } from "@/hooks/useAccountsQuery";
import { BASE_URL } from "@/lib/constants";
import { Link, RefreshCw, UsersRound } from "lucide-react";
import { useEffect } from "react";
import AccountMenu from "./AccountMenu";

export default function AccountPage() {
	const { setHeaderSectionPage } = useManagementLayoutState()
	const { data, isLoading, refetch } = useAccountsQuery()

	useEffect(() => {
		setHeaderSectionPage({
			title: 'Quản lý tài khoản',
			subTitle: 'Management your accounts',
			icon: <UsersRound className="text-primary" />,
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
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [refetch])

	return (
		<div className="p-6">
			<div>
				<AccountMenu data={data} />
			</div>
		</div>
	)
}
