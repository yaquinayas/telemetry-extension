import { jwtDecode } from "jwt-decode"

export interface JwtPayload {
  sub: string
  email?: string
}

export function extractTeacherId(
  token: string
): string {

  const payload =
    jwtDecode<JwtPayload>(token)

  return payload.sub
}