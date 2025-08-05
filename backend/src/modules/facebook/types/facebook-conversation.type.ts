export interface FacebookUser {
	id: string;
	name: string;
	email?: string;
}

export interface FacebookParticipantList {
	data: FacebookUser[];
}

export interface FacebookConversation {
	can_reply: boolean;
	former_participants: FacebookParticipantList;
	id: string;
	is_subscribed: boolean;
	link: string;
	message_count: number;
	senders: FacebookParticipantList;
	snippet: string;
	unread_count: number;
	participants: FacebookParticipantList;
	scoped_thread_key: string;
	updated_time: string;
}
