import { useEffect, useState } from 'react'
import JoinScreen from './JoinScreen.jsx'
import ChatScreen from './ChatScreen.jsx'
import './App.css'

function App() {
  const [name, setName] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    fetch('/api/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.name) setName(data.name)
      })
      .finally(() => setCheckingSession(false))
  }, [])

  if (checkingSession) return null

  if (!name) {
    return <JoinScreen onJoined={setName} />
  }

  return <ChatScreen name={name} />
}

export default App
