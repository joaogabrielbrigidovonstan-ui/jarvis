import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'

/**
 * Native speech recognition for the Android APK.
 *
 * The web build relies on the browser's SpeechRecognition. The Android WebView
 * does not expose that API, so inside the packaged app the assistant is deaf.
 * This module bridges to the platform's own speech recognizer via the Capacitor
 * plugin, which works inside the WebView.
 *
 * The recognizer is single-shot: it listens for one utterance, then stops. We
 * restart it after every stop so the wake word keeps working. Partial results
 * are surfaced live for the caption; the final accumulated text is delivered on
 * stop.
 */

export type NativeRecognizerHandlers = {
  /** Live partial transcript, for the caption under the reactor. */
  onPartial: (text: string) => void
  /** A complete utterance, delivered when the recognizer stops. */
  onFinal: (text: string) => void
  /** The recognizer is unusable. */
  onError: (message: string) => void
}

export type NativeRecognizer = {
  start: () => Promise<void>
  stop: () => Promise<void>
}

/** True when running inside the packaged Capacitor app (not a browser). */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform()
}

/**
 * Create a native recognizer, or return null when not on a native platform or
 * the plugin is unavailable (the caller then falls back to the browser engine).
 */
export async function createNativeRecognizer(
  h: NativeRecognizerHandlers,
): Promise<NativeRecognizer | null> {
  if (!isNativeApp()) return null

  try {
    const { available } = await SpeechRecognition.available()
    if (!available) return null
  } catch {
    return null
  }

  // The recognizer needs the RECORD_AUDIO permission. Ask for it up front so a
  // denial is reported loudly instead of surfacing as silent deafness later.
  try {
    const perm = await SpeechRecognition.checkPermissions()
    if (perm.speechRecognition !== 'granted') {
      const req = await SpeechRecognition.requestPermissions()
      if (req.speechRecognition !== 'granted') {
        h.onError('Microphone access was refused — voice input is unavailable.')
        return null
      }
    }
  } catch {
    // Permission API unavailable; proceed and let start() fail if it must.
  }

  let keepGoing = true
  let accumulated = ''
  let restarting = false

  const restart = async () => {
    if (!keepGoing || restarting) return
    restarting = true
    try {
      await SpeechRecognition.start({
        language: 'pt-BR',
        partialResults: true,
        popup: false,
      })
    } catch {
      // Transient failure — retry shortly.
      setTimeout(() => {
        restarting = false
        void restart()
      }, 300)
      return
    }
    restarting = false
  }

  const partialHandle = await SpeechRecognition.addListener(
    'partialResults',
    (data) => {
      if (data.matches && data.matches.length) {
        accumulated = data.matches[0]
        h.onPartial(accumulated)
      }
    },
  )

  const stateHandle = await SpeechRecognition.addListener(
    'listeningState',
    (data) => {
      if (data.status !== 'stopped') return
      const text = accumulated
      accumulated = ''
      if (text.trim()) h.onFinal(text.trim())
      // Listen for the next utterance.
      setTimeout(restart, 80)
    },
  )

  // Start the first listening session.
  void restart()

  return {
    start: async () => {
      keepGoing = true
      await restart()
    },
    stop: async () => {
      keepGoing = false
      try {
        await SpeechRecognition.stop()
      } catch {
        /* already stopped */
      }
      try {
        await partialHandle.remove()
        await stateHandle.remove()
      } catch {
        /* noop */
      }
    },
  }
}
