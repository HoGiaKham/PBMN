import { httpRequest } from "@/lib";
import { AuthenticatedUser, LoginRequestDto, LoginResponseDto } from "../types"; 
import { HttpResult } from "@/lib/types";

export async function login(payload: LoginRequestDto): Promise<LoginResponseDto> {
	return httpRequest('/auth/login', { method: 'POST', body: payload });
}

export async function logout(): Promise<HttpResult> {
	return await httpRequest('/auth/logout', { method: 'POST' })
}

export async function getProfile(): Promise<AuthenticatedUser> {
	return await httpRequest('/auth/me', { method: 'GET' })
}