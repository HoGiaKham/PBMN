import TableLoadingOverlay from '@/components/overlay/TableLoadingOverlay'
import Button from '@/components/ui/Button'
import { Account } from '@/features/account/types'
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery'
import { useDelayedLoading } from '@/hooks/useDelayedLoading'
import { formatDate } from '@/lib'
import clsx from 'clsx'
import { CircleFadingPlus, HandCoins, History, RefreshCw, X } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useState } from 'react'
import FacebookAccountItem from './FacebookAccountItem'
import FacebookAccountModal from './FacebookAccountModal'
import FacebookAdAccountModal from './FacebookAdAccountModal'

export default function FacebookAccountTab() {
	const { data, refetch, isFetching } = useAccountsQuery()
	const visibleLoading = useDelayedLoading(isFetching, 1200)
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
			<div className="relative">
				<TableLoadingOverlay show={visibleLoading} />
				<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
					{data?.map(item => (
						<FacebookAccountItem key={item.id} account={item} onView={handleSetAccount} />
					))}
				</div>
			</div>
			<div
				className={clsx(
					'fixed inset-0 bg-black/60 transition-opacity duration-500 z-[1000]',
					isModalOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
				)}
				onClick={handleClose}
			/>
			<div className={clsx(
				'max-w-[1200px] min-w-[1200px] fixed top-0 right-0 flex gap-0 h-full z-[1001] transform transition-transform duration-700 ease-in-out',
				isModalOpen ? 'translate-x-0' : 'translate-x-full'
			)}>
				<div className="p-2 bg-[#1C2B33] border-r border-line flex flex-col gap-2.5">
					<button
						type="button"
						onClick={() => setSelectedTab('pages')}
						className={clsx(
							'w-[42px] h-[42px] flex items-center justify-center rounded-df transition-all duration-300',
							selectedTab === 'pages' ? 'bg-[#344854] text-white' : 'hover:bg-[#344854] bg-transparent text-gray-300'
						)}
					>
						<CircleFadingPlus size={20} />
					</button>

					<button
						type="button"
						onClick={() => setSelectedTab('adaccounts')}
						className={clsx(
							'w-[42px] h-[42px] flex items-center justify-center rounded-df transition-all duration-300',
							selectedTab === 'adaccounts' ? 'bg-[#344854] text-white' : 'hover:bg-[#344854] bg-transparent text-gray-300'
						)}
					>
						<HandCoins size={20} />
					</button>

					<button
						type="button"
						onClick={() => setSelectedTab('history')}
						className={clsx(
							'w-[42px] h-[42px] flex items-center justify-center rounded-df transition-all duration-300',
							selectedTab === 'history' ? 'bg-[#344854] text-white' : 'hover:bg-[#344854] bg-transparent text-gray-300'
						)}
					>
						<History size={20} />
					</button>

				</div>
				<div className="flex-1 bg-white shadow-lg overflow-y-auto h-full overflow-x-hidden">
					<div className='p-4 border-b border-line flex items-center justify-between gap-10'>
						<div className='flex items-center gap-3'>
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

							{selectedAccount?.provider &&
								<p className='mt-1 flex items-center justify-center max-w-max font-bold rounded-full capitalize text-sm bg-primary-bg text-primary px-3 py-1'>
									{selectedAccount?.provider}
								</p>
							}
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								ID Tài khoản
							</p>
							<p className='min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]'>
								{selectedAccount?.providerAccountId}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Email
							</p>
							<p className='min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]'>
								{selectedAccount?.providerAccountEmail}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Tên tài khoản
							</p>
							<p className='min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]'>
								{selectedAccount?.providerAccountName}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Cập nhật lần cuối
							</p>
							<p className='min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]'>
								{formatDate(selectedAccount?.updatedAt || '')}
							</p>
						</div>
						<div className='py-2'>
							<p className='font-medium text-[0.875rem] text-gray-500'>
								Ngày hết hạn
							</p>
							<p className='min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]'>
								{formatDate(selectedAccount?.accountUsers?.[0]?.expiresAt || '')}
							</p>
						</div>
					</div>
					<div className="px-4 pb-4 mt-4">
						{selectedTab === 'pages' &&
							<FacebookAccountModal
								account={selectedAccount}
							/>
						}
						{selectedTab === 'adaccounts' &&
							<FacebookAdAccountModal
								account={selectedAccount}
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

