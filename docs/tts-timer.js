/* Ajastin: dialog routing + Ääniajastin (Web Speech API) + translations + voice check */

function $(selector) {
  return document.querySelector(selector)
}

function formatHMS(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const hh = String(hours).padStart(2, '0')
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function setupDialogs() {
  const openButtons = document.querySelectorAll('[data-open-dialog]')
  const closeButtons = document.querySelectorAll('[data-close-dialog]')

  function openDialogById(id) {
    const dialog = document.getElementById(id)
    if (!dialog) return
    if (typeof dialog.showModal === 'function') {
      dialog.showModal()
    } else {
      dialog.setAttribute('open', '')
    }
  }

  function closeDialog(dialog) {
    if (!dialog) return
    if (typeof dialog.close === 'function') {
      dialog.close()
    } else {
      dialog.removeAttribute('open')
    }
  }

  openButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-dialog')
      if (id) {
        // Clear status text when opening dialog
        if (id === 'dialog-aaaniajastin') {
          const status = document.querySelector('#tts-status')
          if (status) status.textContent = ''
        } else if (id === 'dialog-aanikello') {
          const status = document.querySelector('#ttsclock-status')
          if (status) status.textContent = ''
        }
        openDialogById(id)
      }
    })
  })

  closeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const dialog = btn.closest('dialog')
      closeDialog(dialog)
    })
  })

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog)
    })
  })
}

// Update all UI text based on current language
function updateUITranslations() {
  const ts = window.TranslationService
  if (!ts) return

  const trans = ts.getTranslations()

  // Update all elements with data-t attribute
  document.querySelectorAll('[data-t]').forEach((el) => {
    const key = el.getAttribute('data-t')
    if (trans[key] !== undefined && typeof trans[key] === 'string') {
      el.textContent = trans[key]
    }
  })

  // Handle special voice on/off button (icon button - update aria-label only)
  const toggleBtn = $('#ttsclock-toggle')
  if (toggleBtn) {
    const isOn = toggleBtn.getAttribute('aria-pressed') === 'true'
    toggleBtn.setAttribute('aria-label', isOn ? trans.voiceOn : trans.voiceOff)
  }
}

// Setup language selector in settings
function setupLanguageSelector() {
  const ts = window.TranslationService
  if (!ts) return

  const currentLang = ts.getCurrentLang()
  const radios = document.querySelectorAll('input[name="language"]')

  // Set initial checked state
  radios.forEach((radio) => {
    radio.checked = radio.value === currentLang
  })

  // Listen for changes
  radios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        ts.saveLanguage(radio.value)
        updateUITranslations()
      }
    })
  })
}

// Check if voice is available, show error if not
async function checkVoiceAvailability() {
  const tts = window.TtsService
  const errorEl = $('#voice-error')

  if (!tts || !tts.isSupported()) {
    if (errorEl) errorEl.hidden = false
    return false
  }

  // Wait for voices to load
  const hasVoices = await tts.waitForVoices(2000)

  if (!hasVoices) {
    if (errorEl) errorEl.hidden = false
    return false
  }

  if (errorEl) errorEl.hidden = true
  return true
}

function setupTtsTimer() {
  const timeEl = $('#tts-time')
  const statusEl = $('#tts-status')
  const playBtn = $('#tts-play')
  const pauseBtn = $('#tts-pause')
  const stopBtn = $('#tts-stop')
  const minuteBtn = $('#tts-toggle-minute')
  const tenSecBtn = $('#tts-toggle-10s')

  if (!timeEl || !statusEl || !playBtn || !pauseBtn || !stopBtn || !minuteBtn || !tenSecBtn) {
    return
  }

  let intervalId = null
  let elapsedSeconds = 0
  let lastTickMs = 0
  let isRunning = false
  let startRequestId = 0
  let sayMinute = minuteBtn.getAttribute('aria-pressed') === 'true'
  let say10s = tenSecBtn.getAttribute('aria-pressed') === 'true'
  const tts = window.TtsService
  const ts = window.TranslationService

  function getLangPrefix() {
    return ts?.getTranslations?.()?.langPrefix || 'fi'
  }

  function setStatus(text) {
    statusEl.textContent = text
  }

  function render() {
    timeEl.textContent = formatHMS(elapsedSeconds)
  }

  function setPressed(btn, pressed) {
    btn.setAttribute('aria-pressed', pressed ? 'true' : 'false')
  }

  function announceIfNeeded() {
    if (elapsedSeconds <= 0) return

    const trans = ts?.getTranslations?.() || {}
    const langPrefix = getLangPrefix()
    const minutes = Math.floor(elapsedSeconds / 60)
    const secondsPart = elapsedSeconds % 60

    // Priority: whole minutes announcement.
    if (sayMinute && secondsPart === 0) {
      const phrase = trans.speakMin ? trans.speakMin(minutes) : `${minutes} min`
      const ok = tts?.speak?.(phrase, { langPrefix })
      if (!ok) setStatus(trans.ttsUnavailable || 'TTS unavailable')
      return
    }

    // 10-second announcements within a minute: 10,20,30,40,50
    if (say10s && secondsPart !== 0 && secondsPart % 10 === 0) {
      const phrase = trans.speakSec ? trans.speakSec(secondsPart) : `${secondsPart} sec`
      const ok = tts?.speak?.(phrase, { langPrefix })
      if (!ok) setStatus(trans.ttsUnavailable || 'TTS unavailable')
    }
  }

  function tick() {
    const now = Date.now()
    const deltaMs = now - lastTickMs
    if (deltaMs < 250) return
    const addSeconds = Math.floor(deltaMs / 1000)
    if (addSeconds <= 0) return

    lastTickMs += addSeconds * 1000
    for (let i = 0; i < addSeconds; i++) {
      elapsedSeconds += 1
      render()
      announceIfNeeded()
    }
  }

  function start() {
    if (isRunning) return
    isRunning = true
    const trans = ts?.getTranslations?.() || {}
    setStatus(trans.running || 'Running')
    lastTickMs = Date.now()
    intervalId = window.setInterval(tick, 200)

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices?.()
    }
  }

  function pause() {
    if (!isRunning) return
    isRunning = false
    if (intervalId) window.clearInterval(intervalId)
    intervalId = null
    const trans = ts?.getTranslations?.() || {}
    setStatus(trans.paused || 'Paused')
    tts?.cancel?.()
  }

  function stop() {
    isRunning = false
    if (intervalId) window.clearInterval(intervalId)
    intervalId = null
    elapsedSeconds = 0
    render()
    const trans = ts?.getTranslations?.() || {}
    setStatus(trans.stopped || 'Stopped')
    tts?.cancel?.()
  }

  function toggleMinute() {
    sayMinute = !sayMinute
    setPressed(minuteBtn, sayMinute)
  }

  function toggle10s() {
    say10s = !say10s
    setPressed(tenSecBtn, say10s)
  }

  playBtn.addEventListener('click', async () => {
    if (isRunning) return

    const trans = ts?.getTranslations?.() || {}
    const langPrefix = getLangPrefix()

    // Check voice availability before starting
    const voiceOk = await checkVoiceAvailability()
    if (!voiceOk) {
      setStatus(trans.noVoiceError || 'No voice available')
      return
    }

    const myId = ++startRequestId
    setStatus(trans.beep || 'Beep')

    tts?.refreshVoices?.()
    const ok = await tts?.speakAsync?.(trans.beep || 'Beep', { langPrefix, rate: 1.02, volume: 1 })
    if (myId !== startRequestId) return

    if (ok === false || !tts?.isSupported?.()) {
      setStatus(trans.ttsUnavailable || 'TTS unavailable')
    }

    start()
  })

  pauseBtn.addEventListener('click', pause)
  stopBtn.addEventListener('click', stop)
  minuteBtn.addEventListener('click', toggleMinute)
  tenSecBtn.addEventListener('click', toggle10s)

  const dialog = document.getElementById('dialog-aaaniajastin')
  if (dialog) {
    dialog.addEventListener('close', pause)
  }

  render()
  const trans = ts?.getTranslations?.() || {}
  setStatus(trans.ready || 'Ready')
}

document.addEventListener('DOMContentLoaded', async () => {
  setupDialogs()
  setupLanguageSelector()
  updateUITranslations()

  // Wait for voices and log them for debugging
  const tts = window.TtsService
  if (tts) {
    await tts.waitForVoices(3000)
    console.log('=== TTS Voice Selection Debug ===')
    tts.logVoices()
    const ts = window.TranslationService
    const langPrefix = ts?.getTranslations?.()?.langPrefix || 'fi'
    const selectedVoice = tts.getBestVoice({ langPrefix })
    if (selectedVoice) {
      console.log(`Selected voice for "${langPrefix}":`, selectedVoice.name, `(${selectedVoice.lang})`, selectedVoice.localService ? 'LOCAL' : 'REMOTE')
    } else {
      console.warn('No voice selected!')
    }
  }

  await checkVoiceAvailability()
  setupTtsTimer()
})
