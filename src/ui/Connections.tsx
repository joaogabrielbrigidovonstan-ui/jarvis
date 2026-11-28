import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

/**
 * The Connections panel — the visual home for the integrations JARVIS can
 * reach. This is the *foundation*: it lists what exists and what each one
 * needs to actually work. Reading real data (Gmail, WhatsApp, …) requires the
 * bridge running on a computer (Claude Code) or the provider's own API/OAuth —
 * the panel is honest about that rather than pretending a toggle is enough.
 */
const SERVICES: { name: string; icon: string; note: string }[] = [
  { name: 'Gmail', icon: '✉️', note: 'Requer o bridge no computador ou a API do Google (OAuth).' },
  { name: 'WhatsApp', icon: '💬', note: 'Requer o bridge no computador (Claude Code).' },
  { name: 'GitHub', icon: '🐙', note: 'Requer o bridge no computador (Claude Code).' },
  { name: 'Calendário', icon: '📅', note: 'Requer o bridge no computador (Claude Code).' },
]

export function Connections() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        className="conn-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-label="Conexões"
        title="Conexões"
      >
        🔗
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="conn-panel"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            <div className="conn-head">CONEXÕES</div>
            {SERVICES.map((s) => (
              <div key={s.name} className="conn-item">
                <span className="conn-icon">{s.icon}</span>
                <div className="conn-info">
                  <span className="conn-name">{s.name}</span>
                  <span className="conn-status dim">desconectado</span>
                  <span className="conn-note">{s.note}</span>
                </div>
              </div>
            ))}
            <button className="conn-close" onClick={() => setOpen(false)}>
              Fechar
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
