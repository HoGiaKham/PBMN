import { CampaignObjective, OBJECTIVE_OPTIONS } from "@/features/facebook/types";
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto";
import { Briefcase, Funnel, Megaphone, MousePointerClick, Smartphone, ThumbsUp } from "lucide-react";
import { Field } from "./FacebookQuickCreateForm";


export default function FacebookQuickCreateAdset({
	value,
	onChange,
}: {
	value: QuickAdsDto['adset']
	onChange: (patch: Partial<QuickAdsDto['adset']>) => void
}) {
	return (
		<section className="space-y-5">
			<Field label="Tên nhóm quảng cáo" required>
				<input
					required
					value={value.name}
					onChange={(e) => onChange({ name: e.target.value })}
					className="w-full rounded-lg border border-zinc-300 px-3 py-2"
				/>
			</Field>

			<Field label="Ngân sách hàng ngày (VND)" required>
				<input
					required
					type="number"
					min={0}
					value={value.dailyBudget}
					onChange={(e) => onChange({ dailyBudget: Number(e.target.value) || 0 })}
					className="w-full rounded-lg border border-zinc-300 px-3 py-2"
				/>
			</Field>

			<div className="grid gap-5 md:grid-cols-3">
				<Field label="Tuổi từ">
					<input
						type="number"
						min={13}
						value={value.ageMin ?? ''}
						onChange={(e) =>
							onChange({
								ageMin: e.target.value ? Number(e.target.value) : undefined,
							})
						}
						className="w-full rounded-lg border border-zinc-300 px-3 py-2"
					/>
				</Field>
				<Field label="đến">
					<input
						type="number"
						min={13}
						value={value.ageMax ?? ''}
						onChange={(e) =>
							onChange({
								ageMax: e.target.value ? Number(e.target.value) : undefined,
							})
						}
						className="w-full rounded-lg border border-zinc-300 px-3 py-2"
					/>
				</Field>
				<Field label="Giới tính">
					<select
						multiple
						value={(value.genders ?? []).map(String)}
						onChange={(e) => {
							const vals = Array.from(e.target.selectedOptions).map((o) => Number(o.value))
							onChange({ genders: vals.length ? vals : [] })
						}}
						className="w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
					>
						<option value="1">Nữ</option>
						<option value="2">Nam</option>
					</select>
					<p className="mt-1 text-xs text-zinc-500">Để trống = Tất cả</p>
				</Field>
			</div>

			<Field label="Quốc gia">
				<input
					placeholder="VD: VN, US"
					value={(value.geoCountries ?? []).join(',')}
					onChange={(e) =>
						onChange({
							geoCountries: e.target.value
								.split(',')
								.map((s) => s.trim().toUpperCase())
								.filter(Boolean),
						})
					}
					className="w-full rounded-lg border border-zinc-300 px-3 py-2"
				/>
			</Field>
		</section>
	)
}