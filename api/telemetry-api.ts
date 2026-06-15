import { CONFIG } from "../config/config"
import type { BatchRequest } from "../models/batch-request"

export async function sendBatch(
  request: BatchRequest
): Promise<void> {

  const response = await fetch(
    `${CONFIG.apiBaseUrl}/telemetry_sessions/${CONFIG.sessionId}/events/batch`,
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
      `Failed to send batch. Status ${response.status}`
    )
  }
}