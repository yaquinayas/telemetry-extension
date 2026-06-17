import { useState } from "react"

import { login } from "./auth/auth-api"
import { saveAuth } from "./auth/auth-storage"
import { extractTeacherId } from "./auth/jwt-utils"

function IndexPopup() {

  const [email, setEmail] =
    useState("")

  const [password, setPassword] =
    useState("")

  const [message, setMessage] =
    useState("")

  async function handleLogin() {

    try {

      const response =
        await login({
          email,
          password
        })
      
      const teacherId =
        extractTeacherId(
          response.token
        )
      console.log(teacherId)
      await saveAuth({
        token: response.token,
        teacherId
      })

      await chrome.runtime.sendMessage({
        type: "AUTHENTICATED"
      })

      setMessage(
        `Logged as ${teacherId}`
      )

    } catch {

      setMessage(
        "Login failed"
      )
    }
  }

  return (
    <div
      style={{
        width: 300,
        padding: 20
      }}
    >
      <h2>Telemetry Login</h2>

      <input
        placeholder="Email"
        value={email}
        onChange={(e) =>
          setEmail(e.target.value)
        }
      />

      <br />
      <br />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) =>
          setPassword(e.target.value)
        }
      />

      <br />
      <br />

      <button
        onClick={handleLogin}
      >
        Login
      </button>

      <br />
      <br />

      <div>{message}</div>
    </div>
  )
}

export default IndexPopup