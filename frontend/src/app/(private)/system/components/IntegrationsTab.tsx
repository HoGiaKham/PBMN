"use client"

import { useState } from "react"
import IntegrationConfigPanel from "./IntegrationConfigPanel"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import Image from "next/image"

type IntegrationOption = {
	id: string
	name: string
	initials: string
	logo: string
	description: string
	tags: string[]
	provider: IntegrationProvider
}

const integrationOptions: IntegrationOption[] = [
	{
		id: "ghn",
		name: "Giao Hàng Nhanh",
		initials: "GHN",
		logo: "/images/logo-ghn.png",
		description: "Đồng bộ trạng thái đơn giao hàng, in vận đơn trực tiếp và kiểm soát phí ship trong dashboard.",
		tags: ["Vận chuyển"],
		provider: IntegrationProvider.GHN,
	},
	{
		id: "ghtk",
		name: "Giao Hàng Tiết Kiệm",
		initials: "GHTK",
		logo: "/images/logo-ghtk.jpg",
		description: "Kết nối tài khoản để nhận cập nhật thời gian thực, quản lý hoàn trả và soát đối soát COD.",
		tags: ["Vận chuyển"],
		provider: IntegrationProvider.GHTK,
	},
	{
		id: "viettel_post",
		name: "Viettel Post",
		initials: "VTP",
		logo: "/images/logo-viettel-post.png",
		description: "Tự động tạo mã vận đơn, cấu hình điểm lấy hàng, token và thông tin người gửi chỉ một lần.",
		tags: ["Vận chuyển"],
		provider: IntegrationProvider.VIETTEL_POST,
	},
	{
		id: "misa",
		name: "MISA",
		initials: "MS",
		logo: "/images/logo-misa.png",
		description: "Đẩy chứng từ bán hàng sang MISA để kế toán cân đối tồn kho, doanh thu và công nợ.",
		tags: ["Kế toán"],
		provider: IntegrationProvider.MISA,
	},
]

export default function IntegrationsTab() {
	const [activeIntegration, setActiveIntegration] = useState<IntegrationOption | null>(null)

	return (
		<section className="space-y-4">
			<header className="space-y-2 pt-3 text-left">
				<p className="text-lg font-semibold text-slate-900">Kết nối ứng dụng bên ngoài</p>
				<p className="text-sm text-slate-500">
					Chọn nhà cung cấp để đồng bộ đơn hàng, vận hành và kế toán. Mỗi ứng dụng có thể cấu hình nhiều tài khoản khác nhau.
				</p>
			</header>

			<div className="grid gap-3 lg:grid-cols-2">
				<div className="h-fit grid gap-3 lg:grid-cols-2">
					{integrationOptions.map((integration) => {
						const isActive = activeIntegration?.id === integration.id

						return (
							<article
								key={integration.id}
								onClick={() => setActiveIntegration(integration)}
								className={`max-h-fit cursor-pointer rounded-md border bg-white p-3 transition ${isActive ? "border-primary ring-2 ring-primary/25" : "border-line hover:border-primary/30"
									}`}
							>
							<div className="flex items-start gap-4">
								<div className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-white border border-line overflow-hidden">
									<Image
										src={integration.logo}
										alt={integration.name}
										width={48}
										height={48}
										className="object-contain"
									/>
								</div>

								<div className="space-y-1.5">
									<p className="text-base font-semibold text-slate-900 select-none">{integration.name}</p>
									<p className="text-sm text-slate-500">{integration.description}</p>
								</div>
							</div>

								<div className="mt-5 flex items-center justify-between flex-wrap gap-2">
									<button
										type="button"
										className="inline-flex items-center rounded-df border border-line px-3 py-1.5 text-[0.775rem] font-semibold text-slate-700 hover:border-primary/40"
									>
										Tìm hiểu thêm
									</button>
									<div className="text-[0.725rem] text-slate-400 select-none">{integration.tags.join("")}</div>
								</div>
							</article>
						)
					})}
				</div>

				<aside className="rounded-md border border-line bg-white p-4">
					{activeIntegration ? (
						<IntegrationConfigPanel integration={activeIntegration} />
					) : (
						<div className="flex h-full flex-col justify-center gap-1 text-center text-sm text-slate-500">
							<p className="font-medium text-slate-700">Chọn ứng dụng để bắt đầu cấu hình</p>
							<p className="text-xs text-slate-400">Bạn có thể thêm nhiều tài khoản cho cùng một nhà cung cấp.</p>
						</div>
					)}
				</aside>
			</div>
		</section>
	)
}

