import { getAuth } from "../auth/auth-storage"

import {
  saveTelemetrySession
} from "./telemetry-storage"

import {
  startTelemetrySession
} from "./telemetry-api"

export async function initializeSession() {

  const auth =
    await getAuth()

  if (!auth) {

    console.log(
      "[Telemetry] Not authenticated"
    )

    return null
  }

  console.log(
    "[Telemetry] Creating session..."
  )

  const response =
    await startTelemetrySession(
      auth.teacherId
    )

  console.log(
    "[Telemetry] Start response",
    response
  )

  console.log(
    "[Telemetry] Saving session..."
  )

  await saveTelemetrySession({
    sessionId:
      response.session_id,

    teacherId:
      response.teacher_id,

    status:
      response.status
  })

  console.log(
    "[Telemetry] Session saved"
  )

  console.log(
    "[Telemetry] Session ready",
    response.session_id
  )

  return response.session_id
}