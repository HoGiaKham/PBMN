import { Line } from "react-chartjs-2"
import {
	Chart as ChartJS,
	LineElement,
	LinearScale,
	PointElement,
	CategoryScale,
	Filler,
} from "chart.js"
import { useMemo } from "react"

ChartJS.register(LineElement, LinearScale, PointElement, CategoryScale, Filler)

export function SparklineSpendChart() {
	const mockDailySpendData = useMemo(() => {
		const labels = ["01/11", "02/11", "03/11", "04/11", "05/11", "06/11", "07/11"]
		const dataset = [16500000, 17250000, 15400000, 18950000, 21000000, 19800000, 22250000]

		return {
			labels,
			datasets: [
				{
					label: "Chi phí theo ngày",
					data: dataset,
					fill: true,
					borderColor: "#2563eb", // blue-600 — đậm, sắc nét
					borderWidth: 2.5,
					pointRadius: 0,
					tension: 0.15,
					backgroundColor: (context: any) => {
						const chart = context.chart
						const { ctx, chartArea } = chart
						if (!chartArea) return null

						const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)

						// đậm ở trên → nhạt → trong suốt ở dưới
						gradient.addColorStop(0, "rgba(37, 99, 235, 0.4)") // blue-600, alpha 0.4
						gradient.addColorStop(0.6, "rgba(37, 99, 235, 0.1)")
						gradient.addColorStop(1, "rgba(37, 99, 235, 0)") // transparent

						return gradient
					},
				},
			],
		}
	}, [])

	const mockTrendOptions = useMemo(
		() => ({
			responsive: true,
			maintainAspectRatio: false,
			elements: {
				line: { tension: 0.35, borderWidth: 2.5 },
				point: { radius: 0 },
			},
			plugins: {
				legend: { display: false },
				tooltip: { enabled: false },
			},
			scales: {
				x: { display: false, grid: { display: false } },
				y: { display: false, grid: { display: false } },
			},
		}),
		[]
	)

	return (
		<Line data={mockDailySpendData} options={mockTrendOptions} />
	)
}
