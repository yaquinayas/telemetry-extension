export interface AuthData {
  token: string
  teacherId: string
}

export async function saveAuth(
  auth: AuthData
): Promise<void> {
    console.log("Saving auth", auth)
  await chrome.storage.local.set({
    auth
  })
}

export async function getAuth():
  Promise<AuthData | null> {

  const result =
    await chrome.storage.local.get("auth")
  console.log("Retrieved auth", result)
  return result.auth ?? null
}

export async function clearAuth():
  Promise<void> {

  await chrome.storage.local.remove("auth")
}

export async function isAuthenticated():
  Promise<boolean> {

  const auth = await getAuth()

  return auth !== null
}