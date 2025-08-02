import { Search } from 'lucide-react';
import React from 'react';

export default function SearchInput() {
	return (
		<div className="flex items-center w-[400px] border rounded-md px-4 py-2 shadow-sm bg-white">
			<Search className="w-5 h-5 text-gray-400 mr-2" />
			<input
				type="text"
				placeholder="Search keyword..."
				className="flex-1 border-none outline-none text-gray-700 placeholder-gray-400 text-sm leading-[1.5rem] placeholder:leading-[1.5rem] bg-transparent"
			/>
		</div>
	);
}
