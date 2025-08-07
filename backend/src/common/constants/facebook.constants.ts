export const FACEBOOK_GRAPH_API_BASE = 'https://graph.facebook.com'

export const FACEBOOK_GRAPH_API_VERSION = 'v19.0'

export const FACEBOOK_DEFAULT_LIMIT = 50

export const FACEBOOK_GRAPH_API_URL = `${FACEBOOK_GRAPH_API_BASE}/${FACEBOOK_GRAPH_API_VERSION}`

export const FACEBOOK_MESSAGES_ENDPOINT = (conversationId: string) => `${FACEBOOK_GRAPH_API_URL}/${conversationId}/messages`

export const FACEBOOK_SEND_MESSAGE_ENDPOINT = `${FACEBOOK_GRAPH_API_URL}/me/messages`

export const FACEBOOK_CONVERSATION_FIELDS = [
	'id',
	'snippet',
	'updated_time',
	'senders',
	'participants',
	'message_count',
	'can_reply',
	'is_subscribed',
	'link',
	'unread_count',
	'scoped_thread_key',
].join(',')

export const FACEBOOK_MESSAGE_FIELDS = [
	'id',
	'message',
	'from',
	'to',
	'attachments',
	'created_time',
	'tags',
].join(',')

