/* Shared TTS utilities (Web Speech API)
   Exposed as: window.TtsService

   MDN Best Practices Applied:
   - Use onvoiceschanged event to wait for voices
   - Prefer remote/cloud voices (higher quality)
   - Set both voice and lang on utterance
   - Proper event handling with onend/onerror
*/

;(function () {
  const synth = window.speechSynthesis
  const hasTts = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

  let cachedVoices = []
  let voicesLoaded = false

  // Refresh voice list from browser
  function refreshVoices() {
    if (!hasTts()) return []
    try {
      cachedVoices = synth.getVoices() || []
      voicesLoaded = cachedVoices.length > 0
      return cachedVoices
    } catch {
      return []
    }
  }

  // Score a voice for quality - higher is better
  function scoreVoice(v, langPrefix) {
    const lang = (v.lang || '').toLowerCase()
    const name = (v.name || '').toLowerCase()
    const uri = (v.voiceURI || '').toLowerCase()
    let score = 0

    // Language match is important
    if (langPrefix && lang.startsWith(langPrefix)) {
      score += 500
      // Exact locale match bonus (e.g., fi-FI for fi)
      if (lang.length > 2) score += 50
    }

    // Detect speech-dispatcher voices (Linux Firefox)
    // Format: "Language+VoiceName" - these are local synthesizers, often low quality
    const isSpeechDispatcher = name.includes('+')

    // Only trust localService on non-speech-dispatcher voices
    if (v.localService === false && !isSpeechDispatcher) {
      score += 300
    }

    // Premium voice indicators (neural, natural, etc.)
    if (name.includes('neural')) score += 400
    if (name.includes('natural')) score += 350
    if (name.includes('wavenet')) score += 350
    if (name.includes('premium')) score += 300
    if (name.includes('enhanced')) score += 250

    // Known high-quality voice providers (cloud/native)
    if (name.includes('google') && !isSpeechDispatcher) score += 300
    if (name.includes('microsoft') && !isSpeechDispatcher) score += 250
    if (name.includes('samantha')) score += 200  // macOS
    if (name.includes('daniel')) score += 200    // macOS
    if (name.includes('karen')) score += 150     // macOS
    if (name.includes('moira')) score += 150     // macOS
    if (name.includes('alex')) score += 150      // macOS

    // Linux - only a few are decent
    if (name.includes('pico') || uri.includes('pico')) score += 100  // SVOX Pico

    // AVOID: Known low-quality synthesizers
    // speech-dispatcher/Linux bad voices
    if (name.includes('robosoft')) score -= 600
    if (name.includes('robosof')) score -= 600
    if (name.includes('andy')) score -= 400
    if (name.includes('jacky')) score -= 400
    if (name.includes('steph')) score -= 400
    if (name.includes('nguyen')) score -= 400

    if (name.includes('espeak') || uri.includes('espeak')) score -= 800
    if (name.includes('mbrola') || uri.includes('mbrola')) score -= 500
    if (name.includes('festival') || uri.includes('festival')) score -= 400

    // Generic speech-dispatcher voices get penalty
    if (isSpeechDispatcher) score -= 200

    // speech-dispatcher default is usually espeak
    if (name === 'default' || name === 'speechd') score -= 600

    return score
  }

  // Get best voice for a language with fallbacks
  // If native language voice is robotic (low score), use English instead
  function getBestVoice({ langPrefix = 'fi' } = {}) {
    if (!hasTts()) return null

    const voices = voicesLoaded ? cachedVoices : refreshVoices()
    if (!voices || voices.length === 0) return null

    // Minimum quality score - below this, voice is considered "robotic"
    const MIN_QUALITY = 100

    // Helper: find best voice that matches a language prefix
    function findBestForLang(prefix) {
      let best = null
      let bestScore = -Infinity
      for (const voice of voices) {
        const lang = (voice.lang || '').toLowerCase()
        if (!lang.startsWith(prefix)) continue
        const score = scoreVoice(voice, prefix)
        if (score > bestScore) {
          bestScore = score
          best = voice
        }
      }
      return { voice: best, score: bestScore }
    }

    // 1. Try requested language
    const native = findBestForLang(langPrefix)

    // 2. If native language is good quality, use it
    if (native.voice && native.score >= MIN_QUALITY) {
      return native.voice
    }

    // 3. Native is robotic - try English as fallback
    if (langPrefix !== 'en') {
      const english = findBestForLang('en')
      if (english.voice && english.score >= MIN_QUALITY) {
        console.info(`TTS: Using English fallback (${langPrefix} voice too robotic)`)
        return english.voice
      }
    }

    // 4. If we have a native voice (even robotic), use it
    if (native.voice) {
      return native.voice
    }

    // 5. Last resort: any voice
    let bestVoice = voices[0]
    let bestScore = scoreVoice(voices[0], null)
    for (const voice of voices) {
      const score = scoreVoice(voice, null)
      if (score > bestScore) {
        bestScore = score
        bestVoice = voice
      }
    }

    return bestVoice
  }

  // Check if any voice is available
  function checkVoiceAvailable() {
    if (!hasTts()) return false
    const voices = voicesLoaded ? cachedVoices : refreshVoices()
    return voices && voices.length > 0
  }

  // Wait for voices to load (Chrome loads them async)
  function waitForVoices(timeout = 3000) {
    return new Promise((resolve) => {
      if (!hasTts()) {
        resolve(false)
        return
      }

      // Check if already loaded
      const voices = refreshVoices()
      if (voices.length > 0) {
        resolve(true)
        return
      }

      let resolved = false
      const done = (result) => {
        if (resolved) return
        resolved = true
        resolve(result)
      }

      // Use onvoiceschanged property (better compatibility per MDN)
      const originalHandler = synth.onvoiceschanged
      synth.onvoiceschanged = () => {
        const v = refreshVoices()
        if (v.length > 0) {
          done(true)
        }
        // Call original handler if exists
        if (originalHandler) originalHandler()
      }

      // Timeout fallback
      setTimeout(() => {
        refreshVoices()
        done(cachedVoices.length > 0)
      }, timeout)
    })
  }

  // Cancel any ongoing speech
  function cancel() {
    if (!hasTts()) return
    try {
      synth.cancel()
    } catch {
      // ignore
    }
  }

  // Resume if paused
  function resume() {
    if (!hasTts()) return
    try {
      synth.resume()
    } catch {
      // ignore
    }
  }

  // Speak text (fire and forget)
  function speak(text, { langPrefix = 'fi', rate = 1.0, pitch = 1.0, volume = 1.0 } = {}) {
    if (!hasTts()) return false

    const voice = getBestVoice({ langPrefix })
    if (!voice) return false

    const utterance = new SpeechSynthesisUtterance(text)

    // Set voice first, then lang (MDN best practice)
    utterance.voice = voice
    utterance.lang = voice.lang  // Use voice's lang, not a default

    // Natural speech settings
    utterance.rate = rate
    utterance.pitch = pitch
    utterance.volume = volume

    // Cancel any previous speech, resume if paused
    cancel()
    resume()

    try {
      synth.speak(utterance)
      return true
    } catch {
      return false
    }
  }

  // Speak text and wait for completion
  function speakAsync(text, opts = {}) {
    return new Promise((resolve) => {
      if (!hasTts()) {
        resolve(false)
        return
      }

      const langPrefix = opts.langPrefix ?? 'fi'
      const voice = getBestVoice({ langPrefix })

      if (!voice) {
        resolve(false)
        return
      }

      const utterance = new SpeechSynthesisUtterance(text)

      // Set voice first, then lang
      utterance.voice = voice
      utterance.lang = voice.lang

      utterance.rate = opts.rate ?? 1.0
      utterance.pitch = opts.pitch ?? 1.0
      utterance.volume = opts.volume ?? 1.0

      let resolved = false
      const done = (ok) => {
        if (resolved) return
        resolved = true
        resolve(ok)
      }

      // Event handlers per MDN
      utterance.onend = () => done(true)
      utterance.onerror = (event) => {
        console.warn('TTS error:', event.error)
        done(false)
      }

      cancel()
      resume()

      try {
        synth.speak(utterance)
      } catch (e) {
        console.warn('TTS speak failed:', e)
        done(false)
        return
      }

      // Safety timeout (some browsers don't fire events reliably)
      setTimeout(() => done(true), 10000)
    })
  }

  // Get all available voices (for debugging)
  function getAllVoices() {
    return voicesLoaded ? cachedVoices : refreshVoices()
  }

  // Log available voices to console (debugging helper)
  function logVoices() {
    const voices = getAllVoices()
    const remoteVoices = voices.filter(v => v.localService === false)
    const localVoices = voices.filter(v => v.localService === true)

    console.group(`🔊 TTS Voices (${voices.length} total)`)

    // Remote voices first (usually better)
    console.group(`☁️ REMOTE voices (${remoteVoices.length})`)
    if (remoteVoices.length === 0) {
      console.log('(none)')
    } else {
      remoteVoices.forEach((v, i) => {
        const score = scoreVoice(v, v.lang?.substring(0, 2) || 'en')
        console.log(`${i}: [score:${score}] "${v.name}" (${v.lang})`)
      })
    }
    console.groupEnd()

    // Local voices
    console.group(`💻 LOCAL voices (${localVoices.length})`)
    if (localVoices.length === 0) {
      console.log('(none)')
    } else {
      localVoices.forEach((v, i) => {
        const score = scoreVoice(v, v.lang?.substring(0, 2) || 'en')
        console.log(`${i}: [score:${score}] "${v.name}" (${v.lang})`)
      })
    }
    console.groupEnd()

    console.groupEnd()

    // Show selected voice per language
    console.group('🎯 Selected voice per language')
    let allBadVoices = true
    for (const lang of ['fi', 'en', 'es', 'de', 'fr']) {
      const best = getBestVoice({ langPrefix: lang })
      if (best) {
        const score = scoreVoice(best, lang)
        const quality = score >= 100 ? '✓' : '⚠️ robotic'
        const type = best.localService ? 'local' : 'remote'
        console.log(`${lang}: "${best.name}" (${best.lang}) score=${score} ${quality} [${type}]`)
        if (score >= 100) allBadVoices = false
      } else {
        console.log(`${lang}: ❌ NO VOICE FOUND`)
      }
    }
    console.groupEnd()

    if (allBadVoices) {
      console.warn('⚠️ All voices are low quality. For better voices:')
      console.info('  • Linux: sudo apt install libttspico-utils')
      console.info('  • Or use Chrome/Edge (better built-in voices)')
    }
  }

  // Initialize: load voices on startup
  if (hasTts()) {
    refreshVoices()

    // Per MDN: use onvoiceschanged for async voice loading (especially Chrome)
    if (synth.onvoiceschanged !== undefined) {
      synth.onvoiceschanged = refreshVoices
    }
  }

  window.TtsService = {
    isSupported: hasTts,
    refreshVoices,
    getBestVoice,
    getAllVoices,
    logVoices,
    speak,
    speakAsync,
    cancel,
    resume,
    checkVoiceAvailable,
    waitForVoices,
  }
})()
