import TableLoadingOverlay from '@/components/overlay/TableLoadingOverlay'
import LoadingButton from '@/components/ui/LoadingButton'
import { Account } from '@/features/account/types'
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery'
import { useDelayedLoading } from '@/hooks/useDelayedLoading'
import { formatDate } from '@/lib/server'
import clsx from 'clsx'
import { CircleFadingPlus, HandCoins, History, Info, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import FacebookAccountItem from './FacebookAccountItem'
import { FacebookLoginButton } from '../../../../../../components/ui/FacebookLoginButton'
import FacebookAdChannelList from '../facebook-ad-channel/FacebookAdChannelList'
import FacebookChannelList from '../facebook-channel/FacebookChannelList'

export default function FacebookAccountModal() {
  const { data, refetch, isFetching } = useAccountsQuery()
  const visibleLoading = useDelayedLoading(isFetching, 1200)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<Account | undefined>(undefined)
  const [selectedTab, setSelectedTab] = useState<'pages' | 'adaccounts' | 'history' | 'profile'>(
    'adaccounts',
  )

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelectedAccount(undefined)
  }, [])

  const handleSetAccount = useCallback((account: Account) => {
    setSelectedAccount(account)
    setIsModalOpen(true)
  }, [])

  return (
    <div className="w-full">
      <div className="mb-4">
        <div className="h-full w-full flex items-center gap-6">
          <FacebookLoginButton />
          <p className="w-[4px] h-[30px] rounded-full border border-line bg-gray-200"></p>
          <LoadingButton type="button" variant="secondary" className="" onClick={() => refetch()}>
            Tải lại
          </LoadingButton>
        </div>
      </div>
      <div className="relative">
        <TableLoadingOverlay show={visibleLoading} />
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-4 gap-4">
          {data?.map((item) => (
            <FacebookAccountItem key={item.id} account={item} onView={handleSetAccount} />
          ))}
        </div>
      </div>
      <div
        className={clsx(
          'fixed inset-0 bg-black/60 transition-opacity duration-500 z-[1000]',
          isModalOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
        onClick={handleClose}
      />
      <div
        className={clsx(
          'max-w-[calc(100vw-250px)] min-w-[calc(100vw-250px)] fixed top-0 right-0 flex gap-0 h-full z-[1001] transform transition-transform duration-700 ease-in-out',
          isModalOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="p-2 bg-[#1C2B33] border-r border-line flex flex-col gap-2">
          <button
            type="button"
            onClick={handleClose}
            className={clsx(
              'w-[42px] h-[38px] flex items-center justify-center rounded transition-all duration-300 bg-[#D10000] text-white hover:bg-[#B30000]',
            )}
          >
            <X size={20} />
          </button>
          <button
            type="button"
            onClick={() => setSelectedTab('adaccounts')}
            className={clsx(
              'w-[42px] h-[38px] flex items-center justify-center rounded transition-all duration-300',
              selectedTab === 'adaccounts'
                ? 'bg-[#344854] text-white'
                : 'hover:bg-[#344854] bg-transparent text-gray-300',
            )}
          >
            <HandCoins size={20} />
          </button>

          <button
            type="button"
            onClick={() => setSelectedTab('pages')}
            className={clsx(
              'w-[42px] h-[38px] flex items-center justify-center rounded transition-all duration-300',
              selectedTab === 'pages'
                ? 'bg-[#344854] text-white'
                : 'hover:bg-[#344854] bg-transparent text-gray-300',
            )}
          >
            <CircleFadingPlus size={20} />
          </button>

          <button
            type="button"
            onClick={() => setSelectedTab('history')}
            className={clsx(
              'w-[42px] h-[38px] flex items-center justify-center rounded transition-all duration-300',
              selectedTab === 'history'
                ? 'bg-[#344854] text-white'
                : 'hover:bg-[#344854] bg-transparent text-gray-300',
            )}
          >
            <History size={20} />
          </button>
        </div>
        <div className="flex-1 bg-white shadow-lg overflow-y-auto h-full overflow-x-hidden custom-scrollbar">
          {selectedTab === 'adaccounts' && (
            <div className="w-full">
              <div className="py-4 px-6 border-b border-line flex items-center justify-start gap-10">
                <h3 className="font-semibold text-lg">Thông tin tài khoản</h3>
              </div>
              <div className="px-6 pt-3 pb-4 border-b border-line grid grid-cols-2 mb-4">
                <div className="py-2">
                  <p className="font-medium text-[0.875rem] text-gray-500">Loại tài khoản</p>

                  {selectedAccount?.provider && (
                    <p className="mt-1 flex items-center justify-center max-w-max font-bold rounded-full capitalize text-sm bg-primary-bg text-primary px-3 py-1">
                      {selectedAccount?.provider}
                    </p>
                  )}
                </div>
                <div className="py-2">
                  <p className="font-medium text-[0.875rem] text-gray-500">ID Tài khoản</p>
                  <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
                    {selectedAccount?.providerAccountId}
                  </p>
                </div>
                <div className="py-2">
                  <p className="font-medium text-[0.875rem] text-gray-500">Email</p>
                  <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
                    {selectedAccount?.providerAccountEmail}
                  </p>
                </div>
                <div className="py-2">
                  <p className="font-medium text-[0.875rem] text-gray-500">Tên tài khoản</p>
                  <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
                    {selectedAccount?.providerAccountName}
                  </p>
                </div>
                <div className="py-2">
                  <p className="font-medium text-[0.875rem] text-gray-500">Cập nhật lần cuối</p>
                  <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
                    {formatDate(selectedAccount?.updatedAt || '')}
                  </p>
                </div>
                <div className="py-2">
                  <p className="font-medium text-[0.875rem] text-gray-500">Ngày hết hạn</p>
                  <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
                    {formatDate(selectedAccount?.accountUsers?.[0]?.expiresAt || '')}
                  </p>
                </div>
              </div>
              <div className="px-6">
                <FacebookAdChannelList account={selectedAccount} />
              </div>
            </div>
          )}
          {selectedTab === 'pages' && (
            <div className="px-6 py-4">
              <FacebookChannelList account={selectedAccount} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
