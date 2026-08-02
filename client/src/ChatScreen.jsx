import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'

export default function ChatScreen({ name }) {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [connected, setConnected] = useState(false)
  const socketRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    const socket = io({ path: '/socket.io' })
    socketRef.current = socket

    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))
    socket.on('history', (history) => setMessages(history))
    socket.on('message', (msg) => setMessages((prev) => [...prev, msg]))

    return () => socket.disconnect()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSend(e) {
    e.preventDefault()
    const text = draft.trim()
    if (!text || !socketRef.current) return
    socketRef.current.emit('message', text)
    setDraft('')
  }

  return (
    <div className="screen chat-screen">
      <header className="chat-header">
        <span>Chat</span>
        <span className={`status ${connected ? 'online' : 'offline'}`}>
          {connected ? 'Connected' : 'Reconnecting…'}
        </span>
      </header>

      <div className="messages">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`bubble-row ${m.sender_name === name ? 'own' : ''}`}
          >
            <div className="bubble">
              {m.sender_name !== name && (
                <div className="sender">{m.sender_name}</div>
              )}
              <div className="text">{m.text}</div>
              <div className="time">
                {new Date(m.created_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="composer" onSubmit={handleSend}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message"
          maxLength={2000}
          autoComplete="off"
        />
        <button type="submit" disabled={!draft.trim()}>
          Send
        </button>
      </form>
    </div>
  )
}
