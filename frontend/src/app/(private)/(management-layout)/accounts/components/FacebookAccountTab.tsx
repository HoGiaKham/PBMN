import Button from '@/components/ui/Button'
import { Account } from '@/features/account/types'
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery'
import { formatDate } from '@/lib'
import clsx from 'clsx'
import { Clock, History, Mail, RefreshCw, SquarePen, Trash, X } from 'lucide-react'
import Image from 'next/image'
import { memo, useCallback, useState } from 'react'
import FacebookAccountModal from './FacebookAccountModal'

export default function FacebookAccountTab() {
	const { data, refetch } = useAccountsQuery()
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
		<div>
			<div className="mb-4">
				<div className='h-full w-full flex items-center gap-4'>
					<FacebookLoginButton />
					<Button variant='secondary' type='button' onClick={() => refetch()} className='pl-2 pr-4 flex gap-2 items-center border border-line'>
						<RefreshCw size={16} />
						Tải lại
					</Button>
				</div>
			</div>
			<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
				{data?.map(item => (
					<FacebookAccountItem key={item.id} account={item} onView={handleSetAccount} />
				))}
			</div>
			<div
				className={clsx(
					'fixed inset-0 bg-black/60 transition-opacity duration-500 z-[1000]',
					isModalOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
				)}
				onClick={handleClose}
			/>
			<div className={clsx(
				'fixed top-0 right-0 flex gap-0 h-full z-[1001] transform transition-transform duration-500 ease-in-out',
				isModalOpen ? 'translate-x-0' : 'translate-x-full'
			)}>
				<div className="p-4 bg-gray-200 border-r border-line">
					<button type='button' className='w-[42px] h-[42px] flex items-center justify-center bg-white shadow rounded'>
						<History />
					</button>
				</div>
				<div className="w-[1200px] bg-white shadow-lg overflow-y-auto h-full min-w-max overflow-x-hidden">
					<div className='p-4 border-b border-line mb-2 flex items-center justify-between gap-10'>
						<h2 className='font-semibold text-lg leading-none'>Cấu hình tài khoản</h2>
						<button type='button' onClick={handleClose}>
							<X size={22} className="text-gray-500 bg-white" />
						</button>
					</div>
					<div className="p-4">
						<FacebookAccountModal
							account={selectedAccount}
							onClose={handleClose}
						/>
					</div>
				</div>
			</div>
		</div>
	)
}

function FacebookLoginButton() {
	const handleLogin = () => {
		window.location.href = '/api/auth/facebook'
	}

	return (
		<button
			onClick={handleLogin}
			className="flex items-center gap-3 px-4 py-2.5 bg-[#1877F2] hover:bg-[#166FE5] text-white rounded-df font-medium transition"
		>
			<img
				src="https://uxwing.com/wp-content/themes/uxwing/download/brands-and-social-media/facebook-app-round-white-icon.png"
				alt="Facebook"
				width={20}
				height={20}
			/>
			Đăng nhập bằng Facebook
		</button>
	)
}

type FacebookAccountItemProps = {
	account: Account;
	onView?: (account: Account) => void;
};

const FacebookAccountItem = memo(({ account, onView }: FacebookAccountItemProps) => {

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

				{account.accountUsers[0]?.expiresAt && (
					<p className="italic mb-1 text-sm font-medium leading-none text-red-800 flex items-center gap-2">
						<Clock size={16} />
						Hết hạn lúc {formatDate(account.accountUsers[0]?.expiresAt)}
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
					<Trash size={18} />
					Xóa
				</Button>
			</div>
		</div>
	);
});

FacebookAccountItem.displayName = 'FacebookAccountItem';
