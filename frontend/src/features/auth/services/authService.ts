import { httpRequest } from "@/lib";
import { LoginRequestDto, LoginResponseDto } from "../types";

export async function login(payload: LoginRequestDto): Promise<LoginResponseDto> {
	return httpRequest('/auth/login', {
		method: 'POST',
		body: payload,
	});
}

