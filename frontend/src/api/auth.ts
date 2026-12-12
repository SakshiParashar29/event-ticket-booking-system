
import api from "./axios";

import type {
  AuthResponse,
  CurrentUserResponse,
  LoginInput,
  RegisterInput,
} from "../types/auth";

export async function registerUser(input: RegisterInput) {
  const response = await api.post<AuthResponse>(
    "/auth/register",
    input
  );

  return response.data.data;
}

export async function loginUser(input: LoginInput) {
  const response = await api.post<AuthResponse>(
    "/auth/login",
    input
  );

  return response.data.data;
}

export async function fetchCurrentUser() {
  const response = await api.get<CurrentUserResponse>(
    "/auth/me"
  );

  return response.data.data.user;
}
