import { DestinationType, OptimizationGoal, OUTCOME_DESTINATION_OPTIMIZATION, OUTCOME_DESTINATION_OPTIONS, OUTCOME_LABELS } from "@/features/facebook/types";
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto";
import { useEffect, useState } from "react";
import SelectDropdown from "../../dropdowns/SelectDropdown";
import { Field } from "./FacebookQuickCreateForm";

export default function FacebookQuickCreateAdset({
	campaign,
	value,
	onChange,
}: {
	campaign: QuickAdsDto['campaign']
	value: QuickAdsDto['adset']
	onChange: (patch: Partial<QuickAdsDto['adset']>) => void
}) {
	const [hasPage, setHasPage] = useState<boolean>(false)

	const [selectedDestination, setSelectedDestination] = useState<DestinationType | null>(() => {
		return OUTCOME_DESTINATION_OPTIONS[campaign.objective]?.[0]?.value || null
	})

	const [selectedOptimization, setSelectedOptimization] = useState<OptimizationGoal | null>(() => {
		const destination = OUTCOME_DESTINATION_OPTIONS[campaign.objective]?.[0]?.value;
		return OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][destination]?.[0]?.value || null
	})

	useEffect(() => {
		const optimizationGoal = !selectedDestination ? null : OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][selectedDestination]?.[0]?.value
		setSelectedOptimization(optimizationGoal || null)
		onChange({ destinationType: selectedDestination || undefined })
	}, [selectedDestination])

	useEffect(() => {
		if (selectedDestination != null && selectedDestination != undefined) {
			const optimizationGoal = OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][selectedDestination]?.find(d => d.value === selectedOptimization)
			setHasPage(!!optimizationGoal?.hasPage)
		}
		onChange({ optimizationGoal: selectedOptimization || undefined })
	}, [selectedOptimization])

	return (
		<section className="space-y-5">
			<Field label="Tên nhóm quảng cáo" required>
				<input
					required
					value={value.name}
					onChange={(e) => onChange({ name: e.target.value })}
					className="w-full rounded-df border border-line px-3 py-2"
				/>
			</Field>

			<div className="grid grid-cols-2 gap-2">
				<div className="">
					<SelectDropdown<DestinationType>
						label={OUTCOME_LABELS[campaign.objective]}
						options={OUTCOME_DESTINATION_OPTIONS[campaign.objective]}
						value={selectedDestination}
						onChange={(value) => void setSelectedDestination(value)}
						placeholder="Chọn loại chuyển đổi"
					/>
				</div>
				<div className="">
					{value.destinationType &&
						<SelectDropdown<OptimizationGoal>
							label={'Mục tiêu hiệu quả'}
							options={OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][value.destinationType] || []}
							value={selectedOptimization}
							onChange={(value) => void setSelectedOptimization(value)}
							placeholder="Chọn mục tiêu hiệu quả"
						/>
					}
				</div>
			</div>

			{hasPage &&
				<div>
					Load Page
				</div>
			}

			<Field label="Ngân sách hàng ngày (VND)" required>
				<input
					required
					type="number"
					min={0}
					value={value.dailyBudget}
					onChange={(e) => onChange({ dailyBudget: Number(e.target.value) || 0 })}
					className="w-full rounded-df border border-line px-3 py-2"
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
						className="w-full rounded-df border border-line px-3 py-2"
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
						className="w-full rounded-df border border-line px-3 py-2"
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
						className="w-full rounded-df border border-line px-3 py-2 bg-white"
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
					className="w-full rounded-df border border-line px-3 py-2"
				/>
			</Field>
		</section>
	)
}