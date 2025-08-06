'use client'

import ChatBox from "@/components/common/ChatBox";
import LinkButton from "@/components/ui/LinkButton";
import { useManagementLayoutState } from "@/context/ManagementLayoutContext";
import { useAccountsQuery } from "@/hooks/queries/useAccountsQuery";
import { BASE_URL } from "@/lib/constants";
import { Folder, Link, RefreshCw } from "lucide-react";
import { useEffect } from "react";

export default function ChannelPage() {
	const { setHeaderSectionPage } = useManagementLayoutState()
	const { data, isLoading, refetch } = useAccountsQuery()

	useEffect(() => {
		setHeaderSectionPage({
			title: 'Quản lý trang Facebook',
			subTitle: 'Management your Facebook pages',
			icon: <Folder className="text-primary" />,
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
				<LinkButton href="chat/1">
					Chat
				</LinkButton>
			</div>
		</div>
	)
}
