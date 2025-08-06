'use client'

import { useEffect } from 'react'

export default function HomePage() {
	// 🛠️ Thay bằng accessToken và pageId thật của bạn
	// const accessToken = 'EAAVC5U35dzwBPFZCTmooZBAa82wq815Jeay48sdNGrcUYuVQp9UoWWWQ0K6l6q7WiPyOVbE4KPdt4fsfT9ZApj0zZAXQG3ZBIs6AlySvPNoO6ZCOekQaJUlWj8JqJUihjaZBeYZAIUWUjSQHTG9EkxRWq2iNpQLpzcIYElhkT0CG4Jo4VFgUQw9NIvkjZBjpBUwGyeRqBNSCm'
	// const pageId = '680127775192230'
	// const conversationId = 't_4535485456698379'

	// useEffect(() => {
	// 	const fetchConversationsAndOlder = async () => {
	// 		try {
	// 			// ✅ 1. Lấy 1 conversation mới nhất
	// 			const conversationFields = 'id,snippet,updated_time'
	// 			const conversationUrl = `https://graph.facebook.com/v19.0/${pageId}/conversations?access_token=${accessToken}&fields=${conversationFields}&limit=1`

	// 			const conversationRes = await fetch(conversationUrl)
	// 			const conversationData = await conversationRes.json()

	// 			console.log('📩 Latest conversation:', conversationData)

	// 			const latest = conversationData?.data?.[0]
	// 			const updatedTime = latest?.updated_time

	// 			// ✅ 2. Lấy các conversation cũ hơn bằng `until`
	// 			if (updatedTime) {
	// 				const olderUrl = `https://graph.facebook.com/v19.0/${pageId}/conversations?access_token=${accessToken}&fields=${conversationFields}&limit=5&until=${updatedTime}`

	// 				const olderRes = await fetch(olderUrl)
	// 				const olderData = await olderRes.json()

	// 				console.log('📁 Older conversations (until=updated_time):', olderData)
	// 			}

	// 			// ✅ 3. (Bonus) Lấy tin nhắn của conversation cụ thể
	// 			const messageFields = 'message,from,created_time'
	// 			const messageUrl = `https://graph.facebook.com/v19.0/${conversationId}/messages?access_token=${accessToken}&fields=${messageFields}&limit=1`

	// 			const messageRes = await fetch(messageUrl)
	// 			const messageData = await messageRes.json()

	// 			console.log(`💬 Messages of ${conversationId}:`, messageData)
	// 		} catch (err) {
	// 			console.error('❌ Fetch error:', err)
	// 		}
	// 	}

	// 	fetchConversationsAndOlder()
	// }, [])

	return (
		<div className="p-6 text-center">
			<span className="inline-block px-8 py-2 text-md font-semibold bg-yellow-100 text-yellow-800 rounded-md border border-yellow-900">
				Đang lấy dữ liệu từ Facebook... (xem console)
			</span>
		</div>
	)
}
