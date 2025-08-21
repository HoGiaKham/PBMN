import { CampaignObjective, OBJECTIVE_OPTIONS } from "@/features/facebook/types";
import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto";
import { Briefcase, Funnel, Megaphone, MousePointer, Smartphone, ThumbsUp } from "lucide-react";
import { Field } from "./FacebookQuickCreateForm";

export const OUTCOME_ICONS = {
	OUTCOME_TRAFFIC: <MousePointer size={18} />,
	OUTCOME_ENGAGEMENT: <ThumbsUp size={18} />,
	OUTCOME_AWARENESS: <Megaphone size={18} />,
	OUTCOME_LEADS: <Funnel size={18} />,
	OUTCOME_APP_PROMOTION: <Smartphone size={18} />,
	OUTCOME_SALES: <Briefcase size={18} />,
} satisfies Record<CampaignObjective, React.ReactElement>;

export default function FacebookQuickCreateCampaign({
	value,
	onChange,
}: {
	value: QuickAdsDto['campaign']
	onChange: (patch: Partial<QuickAdsDto['campaign']>) => void
}) {
	return (
		<section className="space-y-5">
			<Field label="Tên chiến dịch" required>
				<input
					required
					value={value.name}
					onChange={(e) => onChange({ name: e.target.value })}
					className="w-full rounded-df border border-line px-3 py-2"
				/>
			</Field>

			<Field label="Mục tiêu">
				<div className="grid grid-cols-2 gap-1 gap-y-2">
					{OBJECTIVE_OPTIONS.map((o) => (
						<label key={o.value} className="flex items-center gap-2.5 cursor-pointer hover:bg-primary-bg py-2 px-4 rounded-md">
							<input
								type="radio"
								name="objective"
								value={o.value}
								checked={value.objective === o.value}
								onChange={() =>
									onChange({ objective: o.value as CampaignObjective })
								}
								className="h-4 w-4 border-line focus:ring-zinc-500"
							/>
							<p className='w-[46px] h-[46px] flex items-center justify-center bg-[#efefef] rounded-md text-slate-700 select-none'>
								{OUTCOME_ICONS[o.value]}
							</p>
							<p className='text-slate-700 text-[0.9rem] leading-none select-none'>{o.label}</p>
						</label>
					))}
				</div>
			</Field>

		</section>
	)
}