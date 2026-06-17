import { CONFIG } from "./config/config"
import { sendBatch } from "./api/telemetry-api"
import {
  initializeSession
} from "./telemetry/session-manager"
import { getAuth } from "./auth/auth-storage"
import type { TelemetryEvent } from "./models/telemetry-event"

const buffer: TelemetryEvent[] = []

let lastUrl: string | null = null

function addEvent(event: TelemetryEvent) {

  buffer.push(event)

  console.log(
    "[Telemetry] Event added",
    event
  )
}

function createPageChangedEvent(
  url: string
): TelemetryEvent {

  return {
    occurred_at: new Date().toISOString(),
    event_type: "PAGE_CHANGED",
    application_name: CONFIG.applicationName,
    url,
    domain: new URL(url).hostname
  }
}

chrome.tabs.onActivated.addListener(
  async (activeInfo) => {

    const tab = await chrome.tabs.get(
      activeInfo.tabId
    )

    if (!tab.url) {
      return
    }

    if (tab.url === lastUrl) {
      return
    }

    lastUrl = tab.url

    addEvent(
      createPageChangedEvent(tab.url)
    )
  }
)

chrome.tabs.onUpdated.addListener(
  (_tabId, changeInfo, tab) => {

    if (changeInfo.status !== "complete") {
      return
    }

    if (!tab.url) {
      return
    }

    if (tab.url === lastUrl) {
      return
    }

    lastUrl = tab.url

    addEvent(
      createPageChangedEvent(tab.url)
    )
  }
)
chrome.runtime.onMessage.addListener(
  async (message) => {

    if (
      message.type === "AUTHENTICATED"
    ) {

      try {

        console.log(
          "[Telemetry] User authenticated"
        )

        const sessionId =
          await initializeSession()

        console.log(
          "[Telemetry] Session initialized",
          sessionId
        )

      } catch (error) {

        console.error(
          "[Telemetry] Session init failed",
          error
        )
      }
    }
  }
)
//configura los segundos de espera para validar si existe actividad
chrome.idle.setDetectionInterval(30)

chrome.idle.onStateChanged.addListener(

  (newState) => {

    console.log(

      "[Telemetry] Idle state",

      newState

    )

    if (newState === "idle") {

      addEvent({

        occurred_at: new Date().toISOString(),

        event_type: "IDLE_STARTED",

        application_name: CONFIG.applicationName

      })

    } else if (newState === "active") {

      addEvent({

        occurred_at: new Date().toISOString(),

        event_type: "IDLE_ENDED",

        application_name: CONFIG.applicationName

      })

    }

  }

)

async function flushEvents() {

  if (buffer.length === 0) {
    return
  }

  const events = [...buffer]

  try {

    console.log(
      "chrome.storage",
      chrome.storage
    )

    console.log(
      "chrome.storage.local",
      chrome.storage?.local
    )

    const auth = await getAuth()
    console.log("Flushing events", events, "Auth:", auth)
    if (!auth) {

      return

    }

    await sendBatch({

      teacher_id: auth.teacherId,

      events

    })

    buffer.length = 0

    console.log(
      `[Telemetry] Sent ${events.length} events`
    )

  } catch (error) {

    console.error(
      "[Telemetry] Batch failed",
      error
    )
  }
}

async function bootstrap() {

  const auth =
    await getAuth()

  if (!auth) {

    console.log(
      "[Telemetry] Waiting login"
    )

    return
  }

  await initializeSession()
}


bootstrap()

setInterval(
  flushEvents,
  CONFIG.flushIntervalMs
)

