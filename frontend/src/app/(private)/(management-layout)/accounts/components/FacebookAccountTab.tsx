import Button from '@/components/ui/Button'
import { Account } from '@/features/account/types'
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery'
import { formatDate } from '@/lib'
import clsx from 'clsx'
import { CircleFadingPlus, Clock, HandCoins, History, Mail, RefreshCw, SquarePen, Trash, X } from 'lucide-react'
import Image from 'next/image'
import { memo, useCallback, useState } from 'react'
import FacebookAccountModal from './FacebookAccountModal'
import FacebookAdAccountModal from './FacebookAdAccountModal'

export default function FacebookAccountTab() {
	const { data, refetch } = useAccountsQuery()
	const [isModalOpen, setIsModalOpen] = useState(false)
	const [selectedAccount, setSelectedAccount] = useState<Account | undefined>(undefined)
	const [selectedTab, setSelectedTab] = useState<'pages' | 'adaccounts' | 'history'>('pages')

	const handleClose = useCallback(() => {
		setIsModalOpen(false)
		setSelectedAccount(undefined)
	}, [])

	const handleSetAccount = useCallback((account: Account) => {
		setSelectedAccount(account)
		setIsModalOpen(true)
	}, [])

	return (
		<div className='w-full'>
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
				'max-w-[1200px] min-w-[1200px] fixed top-0 right-0 flex gap-0 h-full z-[1001] transform transition-transform duration-500 ease-in-out',
				isModalOpen ? 'translate-x-0' : 'translate-x-full'
			)}>
				<div className="p-2 bg-gray-50 border-r border-l border-line flex flex-col gap-2.5">
					<button
						type="button"
						onClick={() => setSelectedTab('pages')}
						className={clsx(
							'w-[42px] h-[42px] flex items-center justify-center border border-line rounded-md transition-all duration-300',
							selectedTab === 'pages' ? 'bg-black text-white' : 'bg-white text-gray-700'
						)}
					>
						<CircleFadingPlus size={20} />
					</button>

					<button
						type="button"
						onClick={() => setSelectedTab('adaccounts')}
						className={clsx(
							'w-[42px] h-[42px] flex items-center justify-center border border-line rounded-md transition-all duration-300',
							selectedTab === 'adaccounts' ? 'bg-black text-white' : 'bg-white text-gray-700'
						)}
					>
						<HandCoins size={20} />
					</button>

					<button
						type="button"
						onClick={() => setSelectedTab('history')}
						className={clsx(
							'w-[42px] h-[42px] flex items-center justify-center border border-line rounded-md transition-all duration-300',
							selectedTab === 'history' ? 'bg-black text-white' : 'bg-white text-gray-700'
						)}
					>
						<History size={20} />
					</button>

				</div>
				<div className="flex-1 bg-white shadow-lg overflow-y-auto h-full overflow-x-hidden">
					<div className='p-4 border-b border-line flex items-center justify-between gap-10'>
						<div className='flex items-center gap-3'>
							<p className='font-bold rounded-full capitalize text-sm bg-primary-bg text-primary px-3 py-1'>
								{selectedAccount?.provider}
							</p>
							<span className='text-xl leading-none font-semibold pb-0.5'>
								Thông tin tài khoản
							</span>
						</div>
						<button type='button' onClick={handleClose}>
							<X size={22} className="text-gray-500 bg-white" />
						</button>
					</div>
					<div className="px-4 pb-4 mt-4 border-b border-line grid grid-cols-2">
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								ID Tài khoản
							</p>
							<p className='font-semibold text-gray-700 pt-1 text-[1rem]'>
								{selectedAccount?.providerAccountId}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Email
							</p>
							<p className='font-semibold text-gray-700 pt-1 text-[1rem]'>
								{selectedAccount?.providerAccountEmail}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Tên tài khoản
							</p>
							<p className='font-semibold text-gray-700 pt-1 text-[1rem]'>
								{selectedAccount?.providerAccountName}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Cập nhật lần cuối
							</p>
							<p className='font-semibold text-gray-700 pt-1 text-[1rem]'>
								{formatDate(selectedAccount?.updatedAt || '')}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Ngày hết hạn
							</p>
							<p className='font-semibold text-gray-700 pt-1 text-[1rem]'>
								{formatDate(selectedAccount?.accountUsers?.[0]?.expiresAt || '')}
							</p>
						</div>
					</div>
					<div className="px-4 pb-4 mt-4">
						{selectedTab === 'pages' &&
							<FacebookAccountModal
								account={selectedAccount}
								onClose={handleClose}
							/>
						}
						{selectedTab === 'adaccounts' &&
							<FacebookAdAccountModal
								account={selectedAccount}
								onClose={handleClose}
							/>
						}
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
			type='button'
			onClick={handleLogin}
			className="flex items-center text-[0.925rem] gap-3 px-4 py-2.5 bg-primary hover:bg-primary-hover border border-line text-white rounded-df font-medium transition"
		>
			<Image
				src="https://uxwing.com/wp-content/themes/uxwing/download/brands-and-social-media/facebook-app-round-white-icon.png"
				alt="Facebook"
				width={19}
				height={19}
				unoptimized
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
			className="bg-white rounded-lg border border-line hover:border-primary transition-all"
		>
			<div className="p-4">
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
					<p className="mt-4 mb-3.5 text-sm font-medium leading-none text-gray-500 flex items-center gap-2">
						<Mail size={16} />
						{account.providerAccountEmail}
					</p>
				)}

				{account.updatedAt && (
					<p className="mb-3.5 text-sm font-medium leading-none text-gray-500 flex items-center gap-2">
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
					className="pl-2 pr-4 flex gap-2 items-center text-[0.9rem]"
				>
					<SquarePen size={18} />
					Xem chi tiết
				</Button>
			</div>
		</div>
	);
});

FacebookAccountItem.displayName = 'FacebookAccountItem';
