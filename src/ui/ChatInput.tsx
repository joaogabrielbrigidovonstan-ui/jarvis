import { useRef, useState } from 'react'
import { useStore } from '../store'

/**
 * The typed question box, ChatGPT-style.
 *
 * JARVIS is voice-first, but typing has its place: a quiet room, a long
 * precise request, or just a user who prefers the keyboard. This is a thin
 * surface over the exact same `respond()` path the mic uses — the text goes
 * through the same model, the same streaming, the same voice read-out.
 *
 * It is hidden until the machine is actually on (offline/boot), so it never
 * competes with the ignition screen.
 */
export function ChatInput({ onSend }: { onSend: (text: string) => void }) {
  const phase = useStore((s) => s.phase)
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  if (phase === 'offline' || phase === 'boot') return null

  const submit = () => {
    const text = value.trim()
    if (!text) return
    onSend(text)
    setValue('')
    inputRef.current?.focus()
  }

  return (
    <div className="chat-input">
      <input
        ref={inputRef}
        className="chat-input-field"
        type="text"
        value={value}
        placeholder="Escreva sua pergunta..."
        autoComplete="off"
        autoCapitalize="sentences"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          // Stop the global shortcuts (Space = talk, G = hands, …) from firing
          // while the user is typing. The window listener never sees this event.
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            submit()
          }
        }}
      />
      <button
        className="chat-input-send"
        onClick={submit}
        aria-label="Enviar"
        disabled={!value.trim()}
      >
        <span className="chat-input-send-icon">↑</span>
      </button>
    </div>
  )
}
