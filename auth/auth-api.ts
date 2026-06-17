import { CONFIG } from "../config/config"

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
}

export async function login(
  request: LoginRequest
): Promise<LoginResponse> {
    console.log(request);
  const response = await fetch(
    `${CONFIG.authApiBaseUrl}/auth/api/login`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(request)
    }
  )
  console.log("response", response);
  if (!response.ok) {
    throw new Error("Invalid credentials")
  }

  return response.json()
}