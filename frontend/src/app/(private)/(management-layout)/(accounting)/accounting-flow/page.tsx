"use client";

import {
	createAccountingFlow,
	getAccountingFlows,
	updateAccountingFlow,
} from "@/features/accounting";
import { useIntegrationConfigsQuery } from "@/features/integration-config";
import { IntegrationType } from "@/lib/shared/enums";
import { useEffect, useMemo, useState } from "react";

interface IntegrationConfig {
	id: string;
	name: string;
	provider: string;
	type: IntegrationType;
}

interface AccountingFlow {
	id: string;
	sourceConfigId: string;
	sourceProvider: string;
	targetConfigId: string;
	targetProvider: string;
	isActive: boolean;
}

export default function AccountingFlowPage() {
	const { data: configs } = useIntegrationConfigsQuery();
	const [flows, setFlows] = useState<AccountingFlow[]>([]);
	const [loading, setLoading] = useState(false);

	const [selecting, setSelecting] = useState<string | null>(null);
	const [selectedTarget, setSelectedTarget] = useState<string>("");

	/* ================== DATA ================== */

	const shippingConfigs = useMemo(
		() =>
			(configs || []).filter(
				(c: IntegrationConfig) => c.type === IntegrationType.SHIPPING,
			),
		[configs],
	);

	const accountingConfigs = useMemo(
		() =>
			(configs || []).filter(
				(c: IntegrationConfig) => c.type === IntegrationType.ACCOUNTING,
			),
		[configs],
	);

	const flowBySource = useMemo(() => {
		const map = new Map<string, AccountingFlow>();
		flows.forEach((f) => map.set(f.sourceConfigId, f));
		return map;
	}, [flows]);

	/* ================== LOAD ================== */

	const loadFlows = async () => {
		setLoading(true);
		const res = await getAccountingFlows();
		setFlows(res.data || []);
		setLoading(false);
	};

	useEffect(() => {
		loadFlows();
	}, []);

	/* ================== ACTIONS ================== */

	const createFlow = async (source: IntegrationConfig) => {
		if (!selectedTarget) return;

		const target = accountingConfigs.find((c) => c.id === selectedTarget);
		if (!target) return;

		await createAccountingFlow({
			sourceType: IntegrationType.SHIPPING,
			sourceProvider: source.provider,
			sourceConfigId: source.id,
			targetType: IntegrationType.ACCOUNTING,
			targetProvider: target.provider,
			targetConfigId: target.id,
		});

		setSelecting(null);
		setSelectedTarget("");
		loadFlows();
	};

	const toggleFlow = async (flow: AccountingFlow) => {
		await updateAccountingFlow(flow.id, {
			isActive: !flow.isActive,
		});
		loadFlows();
	};

	/* ================== UI ================== */

	return (
		<div className="p-6 space-y-6">
			<h2 className="text-xl font-semibold">Accounting Integration Flow</h2>

			<div className="grid grid-cols-3 gap-6">
				{/* ===== SHIPPING ===== */}
				<div className="space-y-3">
					<h3 className="font-medium">Shipping</h3>

					{shippingConfigs.map((shipping) => {
						const flow = flowBySource.get(shipping.id);

						return (
							<div
								key={shipping.id}
								className="p-3 border rounded flex justify-between items-center"
							>
								<div>
									<div className="font-medium">{shipping.name}</div>
									<div className="text-xs text-gray-500">
										{shipping.provider}
									</div>
								</div>

								{flow ? (
									<button
										onClick={() => toggleFlow(flow)}
										className={`text-xs px-2 py-1 rounded ${flow.isActive
											? "bg-green-100 text-green-700"
											: "bg-gray-200 text-gray-600"
											}`}
									>
										{flow.isActive ? "Active" : "Disabled"}
									</button>
								) : (
									<button
										onClick={() => setSelecting(shipping.id)}
										className="text-xs text-blue-600"
									>
										Create
									</button>
								)}
							</div>
						);
					})}
				</div>

				{/* ===== ARROW ===== */}
				<div className="flex items-center justify-center">
					<span className="text-3xl">→</span>
				</div>

				{/* ===== ACCOUNTING ===== */}
				<div className="space-y-3">
					<h3 className="font-medium">Accounting</h3>

					{selecting ? (
						<div className="p-4 border rounded space-y-3">
							<div className="text-sm font-medium">
								Select Accounting Config
							</div>

							<select
								className="w-full border px-2 py-1 rounded"
								value={selectedTarget}
								onChange={(e) => setSelectedTarget(e.target.value)}
							>
								<option value="">-- Select --</option>
								{accountingConfigs.map((acc) => (
									<option key={acc.id} value={acc.id}>
										{acc.name} ({acc.provider})
									</option>
								))}
							</select>

							<div className="flex gap-2">
								<button
									onClick={() =>
										createFlow(
											shippingConfigs.find((s) => s.id === selecting)!,
										)
									}
									className="px-3 py-1 bg-blue-600 text-white text-sm rounded"
								>
									Save
								</button>

								<button
									onClick={() => setSelecting(null)}
									className="px-3 py-1 text-sm border rounded"
								>
									Cancel
								</button>
							</div>
						</div>
					) : (
						accountingConfigs.map((acc) => (
							<div key={acc.id} className="p-3 border rounded">
								<div className="font-medium">{acc.name}</div>
								<div className="text-xs text-gray-500">
									{acc.provider}
								</div>
							</div>
						))
					)}
				</div>
			</div>

			{loading && <div className="text-sm text-gray-500">Loading...</div>}
		</div>
	);
}
