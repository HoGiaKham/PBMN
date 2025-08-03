'use client'

import { Search } from 'lucide-react'
import { useState, ChangeEvent, KeyboardEvent } from 'react'

interface SearchInputProps {
	className?: string
	placeholder?: string
	onChange?: (value: string) => void
	onSubmit?: (value: string) => void
}

export default function SearchInput({
	className = '',
	placeholder = 'Search keyword',
	onChange,
	onSubmit,
}: SearchInputProps) {
	const [value, setValue] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		const val = e.target.value
		setValue(val)
		onChange?.(val)
	}

	const triggerSubmit = () => {
		if (isSubmitting) return

		setIsSubmitting(true)
		onSubmit?.(value)

		// Lock for 1 second
		setTimeout(() => {
			setIsSubmitting(false)
		}, 1000)
	}

	const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') {
			e.preventDefault()
			triggerSubmit()
		}
	}

	return (
		<div
			className={`flex items-center border border-line rounded-md pr-4 pl-2 py-2 bg-white shadow transition-all duration-300 ${isSubmitting ? 'opacity-70 cursor-wait ring-1 ring-primary/30' : ''
				} ${className}`}
		>
			<Search
				className={`w-5 h-5 mr-2 cursor-pointer text-gray-500 transition-transform ${isSubmitting ? 'animate-spin' : ''
					}`}
				onClick={triggerSubmit}
			/>
			<input
				type="text"
				value={value}
				onChange={handleChange}
				onKeyDown={handleKeyDown}
				placeholder={placeholder}
				disabled={isSubmitting}
				className={`flex-1 border-none outline-none text-gray-700 placeholder-gray-400 text-sm font-medium bg-transparent leading-[1.5rem] placeholder:leading-[1.5rem] ${isSubmitting ? 'bg-gray-100 text-gray-500 cursor-wait' : ''}`}
			/>
		</div>
	)
}
