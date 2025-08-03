'use client'
import { Bell, Mail } from 'lucide-react'
import SearchInput from '../ui/SearchInput'

export default function AppHeader() {

	return (
		<header className="fixed left-[250px] h-[72px] right-0 flex justify-between px-6 border-b border-line bg-white z-[999]">
			<div className="flex items-center space-x-4">
				<SearchInput className='w-[400px]' />
			</div>
			<div className='flex items-center gap-3'>
				<button
					type='button'
					className='rounded-df border border-line w-[40px] h-[40px] flex items-center justify-center shadow'
				>
					<Mail size={20} className='text-gray-700' />
				</button>
				<button
					type='button'
					className='rounded-df border border-line w-[40px] h-[40px] flex items-center justify-center shadow'
				>
					<Bell size={20} className='text-gray-700' />
				</button>
			</div>
		</header>
	)
}
