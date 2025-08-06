import { EventEmitter2 } from '@nestjs/event-emitter';

export const EVENT = new EventEmitter2({
	wildcard: false,   // Cho phép EVENT.on('x.y') nếu bạn cần
	maxListeners: 20,  // Tùy chỉnh nếu bạn phát nhiều
});
