/* Äänikello: speaks the current time at a chosen interval.
   Requires window.TtsService and window.TranslationService.

   Task 5 fix: Announcements aligned to exact computer time boundaries.
   - Start: immediately read current time
   - After: minute/10min/hour readings happen at exactly :00 seconds
*/

function ttsClock$(selector) {
  return document.querySelector(selector)
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function formatClockHMS(date) {
  const h = date.getHours()
  const m = date.getMinutes()
  const s = date.getSeconds()
  const hDisplay = h === 0 ? 24 : h
  return `${pad2(hDisplay)}:${pad2(m)}:${pad2(s)}`
}

function hourDisplay(date) {
  const h = date.getHours()
  return h === 0 ? 24 : h
}

function nextHourDisplay(date) {
  const h = date.getHours()
  const next = (h + 1) % 24
  return next === 0 ? 24 : next
}

function setupTtsClock() {
  const timeEl = ttsClock$('#ttsclock-time')
  const statusEl = ttsClock$('#ttsclock-status')
  const toggleBtn = ttsClock$('#ttsclock-toggle')

  const btn1 = ttsClock$('#ttsclock-interval-1m')
  const btn10 = ttsClock$('#ttsclock-interval-10m')
  const btn1h = ttsClock$('#ttsclock-interval-1h')

  if (!timeEl || !statusEl || !toggleBtn || !btn1 || !btn10 || !btn1h) return

  const tts = window.TtsService
  const ts = window.TranslationService

  let tickIntervalId = null
  let displayIntervalId = null
  let isOn = false
  let startRequestId = 0
  let say1m = btn1.getAttribute('aria-pressed') === 'true'
  let say10m = btn10.getAttribute('aria-pressed') === 'true'
  let say1h = btn1h.getAttribute('aria-pressed') === 'true'
  let lastAnnounceKey = ''

  function getLangPrefix() {
    return ts?.getTranslations?.()?.langPrefix || 'fi'
  }

  function getTrans() {
    return ts?.getTranslations?.() || {}
  }

  function setStatus(text) {
    statusEl.textContent = text
  }

  function setPressed(btn, pressed) {
    btn.setAttribute('aria-pressed', pressed ? 'true' : 'false')
  }

  function syncToggleText() {
    const trans = getTrans()
    toggleBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false')
    toggleBtn.setAttribute('aria-label', isOn ? (trans.voiceOn || 'Voice on') : (trans.voiceOff || 'Voice off'))
  }

  function renderClock() {
    const now = new Date()
    timeEl.textContent = formatClockHMS(now)
  }

  function stopSpeakingAndTimers() {
    if (tickIntervalId) window.clearInterval(tickIntervalId)
    tickIntervalId = null
    tts?.cancel?.()
  }

  // Get phrase for minute announcement
  function getMinutePhrase(date) {
    const trans = getTrans()
    const m = date.getMinutes()
    if (trans.speakMinute) {
      return trans.speakMinute(m)
    }
    // Fallback Finnish
    if (m === 1) return '1 minuutti'
    return `${m} minuuttia`
  }

  // Get phrase for full time announcement
  function getFullTimePhrase(date) {
    const trans = getTrans()
    const h = hourDisplay(date)
    const m = date.getMinutes()
    const nextH = nextHourDisplay(date)
    if (trans.speakFullTime) {
      return trans.speakFullTime(h, m, nextH)
    }
    // Fallback Finnish
    if (m === 0) return `Kello on tasan ${h}`
    if (m === 30) return `Kello on puoli ${nextH}`
    return `Kello on ${h}:${pad2(m)}`
  }

  // Get phrase for start time
  function getStartTimePhrase(date) {
    const trans = getTrans()
    const h = hourDisplay(date)
    const m = date.getMinutes()
    if (trans.speakStartTime) {
      return trans.speakStartTime(h, m)
    }
    // Fallback Finnish
    return `Kello on ${h}:${pad2(m)}`
  }

  async function speakNowStartMessage() {
    const phrase = getStartTimePhrase(new Date())
    const langPrefix = getLangPrefix()
    if (tts?.isSupported?.()) {
      await tts.speakAsync(phrase, { langPrefix })
    }
  }

  async function turnOn() {
    if (isOn) return

    const trans = getTrans()

    // Check voice availability before starting
    if (!tts?.checkVoiceAvailable?.()) {
      setStatus(trans.noVoiceError || 'No voice available')
      return
    }

    isOn = true
    syncToggleText()

    if (!tts?.isSupported?.()) {
      setStatus(trans.ttsUnavailable || 'TTS unavailable')
    } else {
      setStatus(trans.voiceOn || 'Voice on')
      tts?.refreshVoices?.()
    }

    const myId = ++startRequestId
    lastAnnounceKey = ''

    // Speak full time immediately when turning on
    await speakNowStartMessage()
    if (myId !== startRequestId) return

    // Start boundary watcher - checks every 100ms for precise timing
    tickIntervalId = window.setInterval(async () => {
      if (!isOn) return
      const nowDate = new Date()

      const s = nowDate.getSeconds()
      const m = nowDate.getMinutes()
      const h = nowDate.getHours()

      // Only announce at exactly :00 seconds
      if (s !== 0) return

      const key = `${h}-${m}`
      if (key === lastAnnounceKey) return

      const langPrefix = getLangPrefix()

      // Priority: 1 hour -> 10 min -> 1 min
      let phrase = null
      if (say1h && m === 0) {
        // Full hour
        phrase = getFullTimePhrase(nowDate)
      } else if (say10m && m % 10 === 0) {
        // Every 10 minutes
        phrase = getFullTimePhrase(nowDate)
      } else if (say1m) {
        // Every minute
        phrase = getMinutePhrase(nowDate)
      }

      if (!phrase) return
      lastAnnounceKey = key

      if (tts?.isSupported?.()) {
        await tts.speakAsync(phrase, { langPrefix })
      }
    }, 100) // Check every 100ms for precise boundary detection
  }

  function turnOff() {
    if (!isOn) return
    isOn = false
    syncToggleText()
    const trans = getTrans()
    setStatus(trans.voiceOff || 'Voice off')
    stopSpeakingAndTimers()
  }

  function toggleOnOff() {
    if (isOn) turnOff()
    else void turnOn()
  }

  // Interval toggles
  btn1.addEventListener('click', () => {
    say1m = !say1m
    setPressed(btn1, say1m)

    // If minute is enabled, also enable 10 min and 1 hour.
    if (say1m) {
      say10m = true
      say1h = true
      setPressed(btn10, true)
      setPressed(btn1h, true)
    }
  })

  btn10.addEventListener('click', () => {
    say10m = !say10m
    setPressed(btn10, say10m)
  })

  btn1h.addEventListener('click', () => {
    say1h = !say1h
    setPressed(btn1h, say1h)
  })

  toggleBtn.addEventListener('click', toggleOnOff)

  // Pause announcements when dialog closes.
  const dialog = document.getElementById('dialog-aanikello')
  dialog?.addEventListener('close', turnOff)

  // Always keep the display current.
  renderClock()
  displayIntervalId = window.setInterval(renderClock, 250)

  // Initialize UI state
  setPressed(btn1, say1m)
  setPressed(btn10, say10m)
  setPressed(btn1h, say1h)
  syncToggleText()
  const trans = getTrans()
  setStatus(trans.ready || 'Ready')

  // If the page is hidden, pause to avoid unwanted background speaking.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) turnOff()
  })
}

document.addEventListener('DOMContentLoaded', () => {
  setupTtsClock()
})
