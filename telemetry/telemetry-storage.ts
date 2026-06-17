export interface TelemetrySession {
  sessionId: string
  teacherId: string
  status: string
}

export async function saveTelemetrySession(
  session: TelemetrySession
): Promise<void> {

  await chrome.storage.local.set({
    telemetrySession: session
  })
}

export async function getTelemetrySession():
  Promise<TelemetrySession | null> {

  const result =
    await chrome.storage.local.get(
      "telemetrySession"
    )

  return result.telemetrySession ?? null
}