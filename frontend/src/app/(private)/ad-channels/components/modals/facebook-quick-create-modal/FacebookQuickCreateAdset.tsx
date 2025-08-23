import { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto";
import {
	BID_STRATEGY_LABELS,
	BidStrategy,
	BILLING_EVENT_LABELS,
	BillingEvent,
	DestinationType,
	OptimizationGoal,
	OUTCOME_DESTINATION_OPTIMIZATION,
	OUTCOME_DESTINATION_OPTIONS,
	OUTCOME_LABELS
} from "@/features/facebook/types";
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto";
import { useEffect, useMemo, useState } from "react";
import ChannelDropdown from "../../dropdowns/ChannelDropdown";
import SelectDropdown, { Option } from "@/components/common/SelectDropdown";
import { BaseTextInput } from "@/components/ui/inputs/BaseTextInput";
import { CurrencyInputVi, QuantityInputVi } from "@/components/ui/inputs/NumberInput";
import Image from "next/image";

type Props = {
	campaign: QuickAdsDto['campaign'];
	value: QuickAdsDto['adset'];
	selectedPage: AllowedChannelDto | null;
	setSelectedPage: React.Dispatch<React.SetStateAction<AllowedChannelDto | null>>; // <-- gõ kiểu setter
	allowedChannels: AllowedChannelDto[];
	onChange: (patch: Partial<QuickAdsDto['adset']>) => void;
};

export default function FacebookQuickCreateAdset({
	campaign,
	selectedPage,
	setSelectedPage,
	allowedChannels,
	value,
	onChange,
}: Props) {
	const [hasPage, setHasPage] = useState<boolean>(false);

	const channelId = useMemo<number | null>(() => {
		if (selectedPage) return selectedPage.channel.id;
		const pageId = value?.promotedObject?.page_id;
		if (!pageId) return null;
		const found = allowedChannels.find(({ channel }) => channel.providerId === pageId);
		return found?.channel.id ?? null;
	}, [selectedPage, value?.promotedObject?.page_id, allowedChannels]);

	const [selectedDestination, setSelectedDestination] = useState<DestinationType | null>(() => {
		return OUTCOME_DESTINATION_OPTIONS[campaign.objective]?.[0]?.value || null;
	});

	const [selectedOptimization, setSelectedOptimization] = useState<OptimizationGoal | null>(() => {
		const destination = OUTCOME_DESTINATION_OPTIONS[campaign.objective]?.[0]?.value;
		return OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][destination]?.[0]?.value || null;
	});

	// Khi đổi destination → cập nhật optimization đầu tiên hợp lệ + patch destinationType
	useEffect(() => {
		const optimizationGoal =
			selectedDestination
				? OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][selectedDestination]?.[0]?.value
				: null;

		setSelectedOptimization(optimizationGoal ?? null);
		onChange({ destinationType: selectedDestination ?? undefined });
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedDestination]);

	// Khi đổi optimization → cập nhật yêu cầu hasPage + patch optimizationGoal
	useEffect(() => {
		if (selectedDestination != null) {
			const matched = OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][selectedDestination]
				?.find(d => d.value === selectedOptimization);
			setHasPage(!!matched?.hasPage);
		}
		onChange({ optimizationGoal: selectedOptimization ?? undefined });
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedOptimization]);

	useEffect(() => {
		// Nếu không cần page: clear selectedPage + promotedObject
		if (!hasPage) {
			if (selectedPage) setSelectedPage(null);
			if (value.promotedObject?.page_id) {
				onChange({ promotedObject: undefined });
			}
			return;
		}

		// Cần page nhưng đã chọn rồi -> thôi
		if (selectedPage) return;

		// Nếu payload đã có page_id -> cố gắng map sang allowedChannels
		const fromPayload =
			value.promotedObject?.page_id
				? allowedChannels.find(a => a.channel.providerId === value.promotedObject!.page_id)
				: null;

		// Nếu không có trong payload thì lấy phần tử đầu tiên
		const pick = fromPayload ?? allowedChannels[0];

		if (pick) {
			setSelectedPage(pick);
			onChange({ promotedObject: { page_id: pick.channel.providerId } });
		}
		// nếu allowedChannels rỗng thì giữ nguyên null/undefined
	}, [
		hasPage,
		selectedPage,
		allowedChannels,
		value.promotedObject?.page_id,
		setSelectedPage,
		onChange,
	]);

	function handleChangeChannel(newChannelId: number) {
		const allowed = allowedChannels.find(({ channel }) => channel.id === newChannelId) || null;
		setSelectedPage(allowed);
		onChange({
			promotedObject: { page_id: allowed?.channel.providerId ?? undefined },
		});
	}

	const billingEventOptions = useMemo<Option<BillingEvent>[]>(() => {
		return (Object.values(BillingEvent) as BillingEvent[]).map((be) => ({
			value: be,
			label: BILLING_EVENT_LABELS[be],
		}))
	}, [])

	const bidStrategyOptions = useMemo<Option<BidStrategy>[]>(() => {
		return (Object.values(BidStrategy) as BidStrategy[]).map((v) => ({
			value: v,
			label: BID_STRATEGY_LABELS[v],
		}))
	}, [])

	return (
		<section className="space-y-5">
			<BaseTextInput
				label="Tên nhóm quảng cáo"
				required
				value={value.name}
				onChange={(v) => onChange({ name: v })}
			/>

			<div className="grid grid-cols-2 gap-2">
				<div>
					<SelectDropdown<DestinationType>
						label={OUTCOME_LABELS[campaign.objective]}
						options={OUTCOME_DESTINATION_OPTIONS[campaign.objective]}
						value={selectedDestination}
						onChange={setSelectedDestination}
						placeholder="Chọn loại chuyển đổi"
					/>
				</div>
				<div>
					{value.destinationType && (
						<SelectDropdown<OptimizationGoal>
							label="Mục tiêu hiệu quả"
							options={OUTCOME_DESTINATION_OPTIMIZATION[campaign.objective][value.destinationType] || []}
							value={selectedOptimization}
							onChange={setSelectedOptimization}
							placeholder="Chọn mục tiêu hiệu quả"
						/>
					)}
				</div>
			</div>

			{hasPage && (
				<div>
					<ChannelDropdown
						items={allowedChannels}
						value={channelId}
						onChange={handleChangeChannel}
						label="Trang Facebook"
					/>
					{selectedPage &&
						<div className="flex items-center gap-2 mt-5">
							<Image
								src={`https://graph.facebook.com/${selectedPage.channel.providerId}/picture?type=large`}
								width={40}
								height={40}
								className="rounded-full"
								alt="Kênh"
								unoptimized
							/>
							<p className="text-[0.95rem] font-bold">
								{selectedPage.channel.providerName}
							</p>
						</div>
					}
				</div>
			)}
			<div className="grid grid-cols-2 gap-2">
				<div>
					<SelectDropdown<BillingEvent>
						label="Cách tính phí"
						options={billingEventOptions}
						value={value.billingEvent ?? null}
						onChange={(be) => onChange({ billingEvent: be })}
						placeholder="Chọn hình thức tính phí"
					/>
				</div>
				<div>
					<SelectDropdown<BidStrategy>
						label="Chiến lược đấu giá"
						options={bidStrategyOptions}
						value={value.bidStrategy ?? null}
						onChange={(s) => onChange({ bidStrategy: s })}
						placeholder="Chọn chiến lược"
					/>
				</div>
			</div>

			<CurrencyInputVi
				label="Ngân sách hàng ngày (VND)"
				required
				value={value.dailyBudget ?? 0}
				onChange={(v) => onChange({ dailyBudget: v ?? 0 })}
				placeholder="Ví dụ: 200000"
			/>


			<div className="grid gap-4 md:grid-cols-3">
				<QuantityInputVi
					label="Tuổi từ"
					value={value.ageMin ?? null}
					onChange={(v) => onChange({ ageMin: v ?? undefined })}
					min={13}
					step={1}
					placeholder="VD: 18"
				/>

				<QuantityInputVi
					label="đến"
					formatOnBlur={true}
					value={value.ageMax ?? null}
					onChange={(v) => onChange({ ageMax: v ?? undefined })}
					min={13}
					step={1}
					placeholder="VD: 35"
				/>


				{/* <SelectDropdown<number>
					label="Giới tính"
					hint="Để trống = Tất cả"
					options={[
						{ value: 1, label: "Nữ" },
						{ value: 2, label: "Nam" },
					]}
					multiple
					value={value.genders ?? []}
					onChange={(vals) => onChange({ genders: Array.isArray(vals) ? vals : [] })}
				/> */}

			</div>

			<BaseTextInput
				label="Quốc gia"
				hint="Ví dụ: VN, US"
				placeholder="VN, US"
				value={(value.geoCountries ?? []).join(",")}
				onChange={(v) =>
					onChange({
						geoCountries: v
							.split(",")
							.map((s) => s.trim().toUpperCase())
							.filter(Boolean),
					})
				}
			/>
		</section>
	);
}
