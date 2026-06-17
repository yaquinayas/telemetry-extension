import { CONFIG } from "../config/config"
import type { BatchRequest } from "../models/batch-request"
import {
  getTelemetrySession
} from "../telemetry/telemetry-storage"
export async function sendBatch(
  request: BatchRequest
): Promise<void> {

  const session =
    await getTelemetrySession()

  if (!session) {

    throw new Error(
      "Telemetry session not initialized"
    )
  }

  const response = await fetch(
    `${CONFIG.telemetryApiBaseUrl}/telemetry_sessions/${session.sessionId}/events/batch`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(request)
    }
  )

  if (!response.ok) {

    throw new Error(
      `Failed to send batch ${response.status}`
    )
  }
}