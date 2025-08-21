"use client"

import uploadFile from "@/lib/server/uploadFile"
import { useState } from "react"

export default function UploadPage() {
	const [file, setFile] = useState<File | null>(null)
	const [progress, setProgress] = useState(0)
	const [message, setMessage] = useState("")

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!file) return

		setProgress(0)
		setMessage("")

		try {
			const res = await uploadFile("/upload", file, {
				onProgress: (p) => setProgress(p),
			})
			setMessage(`Uploaded: ${res.filename}`)
		} catch (err: any) {
			setMessage(err.message)
		}
	}

	return (
		<div className="p-4">
			<form onSubmit={handleSubmit}>
				<input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
				<button type="submit" className="ml-2 px-4 py-1 bg-blue-600 text-white rounded">
					Upload
				</button>
			</form>

			{progress > 0 && progress < 100 && (
				<div className="mt-4 w-full bg-gray-200 rounded h-4">
					<div
						className="bg-blue-600 h-4 rounded"
						style={{ width: `${progress}%` }}
					/>
				</div>
			)}

			{message && <p className="mt-4">{message}</p>}
		</div>
	)
}
