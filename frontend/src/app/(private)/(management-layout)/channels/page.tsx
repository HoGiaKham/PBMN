'use client'

import LinkButton from "@/components/ui/LinkButton";
import { useManagementLayoutState } from "@/context/ManagementLayoutContext";
import { Folder } from "lucide-react";
import { useEffect } from "react";
import FacebookPageMenu from "./components/FacebookPageMenu";

export default function ChannelPage() {
	const { setHeaderSectionPage } = useManagementLayoutState()

	useEffect(() => {
		setHeaderSectionPage({
			title: 'Quản lý trang Facebook',
			subTitle: 'Management your Facebook pages',
			icon: <Folder className="text-primary" />,
			actions: [],
		})
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	return (
		<div className="p-6">
			<div>
				<FacebookPageMenu />
			</div>
		</div>
	)
}
