'use client'

import HeaderSectionPage from '@/components/common/HeaderSectionPage'
import LinkButton from '@/components/ui/LinkButton'
import { Plus, UsersRound } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useMemo } from 'react'

export default function Layout({ children }: { children: React.ReactNode }) {
	const pathname = usePathname()

	const { showBackButton, labels } = useMemo(() => {
		const labels: string[] = [];
		if (pathname === '/users/create') labels.push('Create')
		return {
			showBackButton: pathname === '/users/create',
			labels
		}
	}, [pathname])

	return (
		<div>
			<div className="border-b border-b-line">
				<HeaderSectionPage
					title="Quản lý người dùng"
					subTitle="Management your users"
					icon={<UsersRound className="text-primary" />}
					showBackButton={showBackButton}
					labels={labels}
				>
					<div className="flex items-center justify-end gap-3">
						<LinkButton variant='secondary' href="/users/create" className="flex items-center justify-between gap-2">
							Export
						</LinkButton>
						<LinkButton href="/users/create" className="flex items-center justify-between gap-2">
							<Plus className="w-[20px]" />
							Tạo người dùng
						</LinkButton>
					</div>
				</HeaderSectionPage>
			</div>
			{children}
		</div>
	)
}
