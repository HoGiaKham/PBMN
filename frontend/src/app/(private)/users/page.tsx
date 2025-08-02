'use client'

import DataTable, { DataColumn } from "@/components/common/DataTable"
import { AccordionContent, AccordionTrigger } from "@/components/ui/Accordion"
import SearchInput from "@/components/ui/SearchInput"
import { getUsers, } from "@/features/user/services/userService"
import { User } from "@/features/user/types/user-dto"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

export default function UsersPage() {
	const [users, setUsers] = useState<User[]>([])
	const [loading, setLoading] = useState(true)
	const [filter, setFilter] = useState({ username: '', fullName: '' })
	const [search, setSearch] = useState({ username: '', fullName: '' })
	const [isOpen, setIsOpen] = useState(false)
	const toggle = () => setIsOpen(!isOpen)

	useEffect(() => {
		// This is just a placeholder to simulate data fetching
		getUsers({ page: 1, limit: 10, ...filter })
			.then(response => {
				console.log(response);
				setUsers(response.data)
				setLoading(false)
			})
			.catch(error => {
				console.error("Failed to fetch users:", error)
				setLoading(false)
			})
	}, [filter])

	const handleSearch = () => {
		setFilter(search)
	}

	return (
		<section>

			<div className="p-6">
				<div className="mb-4 flex justify-between items-center gap-6">
					<h3 className="font-bold text-2xl">
						Thông tin người dùng
					</h3>
					<div className="flex items-center gap-4">
						<SearchInput></SearchInput>
						<AccordionTrigger isOpen={isOpen} toggle={toggle}>
							<span className="font-semibold">Filter</span>
						</AccordionTrigger>
					</div>
				</div>
				<AccordionContent isOpen={isOpen}>
					<p className="text-sm text-gray-700">
						Lorem ipsum dolor sit amet, consectetur adipisicing elit. Nulla, minus tempore dolores quidem eos, consectetur facilis minima delectus debitis quasi voluptate atque beatae temporibus alias molestiae natus, quo reiciendis et!
					</p>
				</AccordionContent>


				<UserTable users={users} />
			</div>
		</section>
	)
}


function UserTable({ users }: { users: User[] }) {
	const router = useRouter()

	const columns: DataColumn<User>[] = [
		{ key: 'username', field: 'username', label: 'Tên đăng nhập' },
		{ key: 'fullName', field: 'fullName', label: 'Họ và tên' },
		{ key: 'createdAt', field: 'createdAt', label: 'Ngày tạo' },

		{
			key: 'action',
			label: 'Hành động',
			render: (_: any, row: User) => (
				<button
					onClick={() => router.push(`/users/${row.id}`)}
					className="text-blue-500 hover:underline text-sm"
				>
					Xem
				</button>
			),
		},
	]

	return <DataTable data={users} columns={columns} rowKey={(row) => row.id} />
}