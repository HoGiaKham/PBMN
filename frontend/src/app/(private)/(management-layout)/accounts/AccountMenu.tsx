import Modal from '@/components/ui/Modal'
import { Account } from '@/features/account/types'
import { formatDate } from '@/lib'
import { Clock, Mail, SquarePen, Trash } from 'lucide-react'
import Image from 'next/image'
import { memo, useCallback, useState } from 'react'
import AccountInfoModal from './AccountInfoModal'
import OffCanvas from '@/components/ui/OffCanvas'
import Button from '@/components/ui/Button'

type AccountMenu = {
	data?: Account[],
}

export default function AccountMenu({ data }: AccountMenu) {
	const [isModalOpen, setIsModalOpen] = useState(false)
	const [selectedAccount, setSelectedAccount] = useState<Account | undefined>(undefined)

	const handleClose = useCallback(() => {
		setIsModalOpen(false)
		setSelectedAccount(undefined)
	}, [])

	const handleSetAccount = useCallback((account: Account) => {
		setSelectedAccount(account)
		setIsModalOpen(true)
	}, [])

	return (
		<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
			<OffCanvas isOpen={isModalOpen} onClose={handleClose}>
				<AccountInfoModal
					account={selectedAccount}
					onClose={handleClose}
				/>
			</OffCanvas>
			{data?.map(item => (
				<AccountMenuItem key={item.id} account={item} onView={handleSetAccount} />
			))}
		</div >
	)
}

type AccountMenuItemProps = {
	account: Account;
	onView?: (account: Account) => void;
};

const AccountMenuItem = memo(({ account, onView }: AccountMenuItemProps) => {

	return (
		<div
			key={account.id}
			className="bg-white rounded-md border border-line hover:border-primary transition-all"
		>
			<div className="p-2">
				<div className="flex items-start justify-between">
					<div className="flex gap-3">
						<div className="flex-shrink-0">
							<Image
								src={account.providerAccountAvatarUrl || '/default-avatar.png'}
								alt="User avatar"
								width={50}
								height={50}
								className="rounded-md border border-line"
								unoptimized
							/>
						</div>

						<div className="flex-1">
							<h3 className="mt-1 mb-2 leading-none text-lg font-semibold text-gray-800">
								{account.providerAccountName}
							</h3>
							<p className="text-sm font-medium text-gray-500">ID: {account.providerAccountId}</p>
						</div>
					</div>
					<span className="text-sm px-2.5 py-0.5 flex items-center justify-center bg-primary-bg text-primary rounded-full font-semibold capitalize">
						{account.provider}
					</span>
				</div>

				{account.providerAccountEmail && (
					<p className="mt-4 mb-3 text-sm font-medium leading-none text-gray-500 flex items-center gap-2">
						<Mail size={16} />
						{account.providerAccountEmail}
					</p>
				)}

				{account.updatedAt && (
					<p className="mb-3 text-sm font-medium leading-none text-gray-500 flex items-center gap-2">
						<Clock size={16} />
						Cập nhật lần cuối {formatDate(account.updatedAt)}
					</p>
				)}

				{account.expiresAt && (
					<p className="italic mb-1 text-sm font-medium leading-none text-red-800 flex items-center gap-2">
						<Clock size={16} />
						Hết hạn lúc {formatDate(account.expiresAt)}
					</p>
				)}
			</div>

			<div className="flex items-center gap-2 border-t border-line px-2 py-2.5 bg-gray-100 rounded-b-md">
				<Button
					type="button"
					onClick={() => onView?.(account)}
					className="pl-2 pr-4 flex gap-2 items-center"
				>
					<SquarePen size={18} />
					Xem chi tiết
				</Button>
				<Button
					type="button"
					variant='secondary'
					onClick={() => onView?.(account)}
					className="pl-2 pr-4 flex gap-2 items-center"
				>
					<Trash size={18}/>
					Xóa
				</Button>
			</div>
		</div>
	);
});

AccountMenuItem.displayName = 'AccountMenuItem';