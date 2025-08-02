import { useMessageToastStore } from "@/stores/useMessageToastStore";

export default function MessageToast() {
	const { message, clearMessage } = useMessageToastStore();

	return (
		<div className="w-full relative">
			{message && (
				message.messages.map((msg, index) => (
					<div key={index} className={`fixed bottom-${index * 10 + 4} right-4 bg-${msg.type}-500 text-white p-4 rounded shadow-lg`}>
						<p>{msg.content}</p>
						<button onClick={clearMessage} className="mt-2 text-sm underline">
							Close
						</button>
					</div>
				))
			)}
		</div>
	)
}
