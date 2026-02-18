/* Translation service for multi-language support
   Exposed as: window.TranslationService
*/

;(function () {
  const STORAGE_KEY = 'ajastin-language'

  const translations = {
    fi: {
      langPrefix: 'fi',
      flag: '🇫🇮',
      appTitle: 'Ajastin',
      appSubtitle: 'Valitse toiminto',
      timerTitle: 'Ääniajastin',
      timerSubtitle: 'Lue aika ääneen valituin välein',
      clockTitle: 'Äänikello',
      clockSubtitle: 'Lue kellonaika ääneen valituin välein',
      timerCardTitle: 'Ääniajastin',
      timerCardSubtitle: 'Puhu aikaa: min / 10 sek',
      clockCardTitle: 'Äänikello',
      clockCardSubtitle: 'Lue kellonaika: 1 / 10 min / 1 h',
      back: 'Takaisin',
      ready: 'Valmis',
      running: 'Käynnissä',
      paused: 'Tauko',
      stopped: 'Pysäytetty',
      voiceOn: 'Ääni päällä',
      voiceOff: 'Ääni pois päältä',
      beep: 'Aika alkoi nyt',
      min: 'Min',
      sec10: '10 Sek',
      min1: '1 min',
      min10: '10 min',
      hour1: '1 h',
      ttsUnavailable: 'TTS ei ole käytettävissä tässä selaimessa.',
      noVoiceError: 'Ääntä ei löydy. Tarkista selaimesi asetukset.',
      settingsTitle: 'Ääniasetukset',
      clockIs: 'Kello on',
      clockExact: 'Kello on tasan',
      clockHalf: 'Kello on puoli',
      minute: 'minuutti',
      minutes: 'minuuttia',
      // Number phrases for TTS
      speakMin: (n) => `${n} min`,
      speakSec: (n) => `${n} sek`,
      speakMinute: (m) => (m === 1 ? '1 minuutti' : `${m} minuuttia`),
      speakFullTime: (h, m, nextH) => {
        if (m === 0) return `Kello on tasan ${h}`
        if (m === 30) return `Kello on puoli ${nextH}`
        return `Kello on ${h}:${String(m).padStart(2, '0')}`
      },
      speakStartTime: (h, m) => `Kello on ${h}:${String(m).padStart(2, '0')}`,
    },
    es: {
      langPrefix: 'es',
      flag: '🇪🇸',
      appTitle: 'Temporizador',
      appSubtitle: 'Seleccionar función',
      timerTitle: 'Temporizador de voz',
      timerSubtitle: 'Leer tiempo en voz alta',
      clockTitle: 'Reloj de voz',
      clockSubtitle: 'Leer hora en voz alta',
      timerCardTitle: 'Temporizador de voz',
      timerCardSubtitle: 'Hablar tiempo: min / 10 seg',
      clockCardTitle: 'Reloj de voz',
      clockCardSubtitle: 'Leer hora: 1 / 10 min / 1 h',
      back: 'Volver',
      ready: 'Listo',
      running: 'En marcha',
      paused: 'Pausa',
      stopped: 'Detenido',
      voiceOn: 'Voz activada',
      voiceOff: 'Voz desactivada',
      beep: 'Tiempo iniciado ahora',
      min: 'Min',
      sec10: '10 Seg',
      min1: '1 min',
      min10: '10 min',
      hour1: '1 h',
      ttsUnavailable: 'TTS no disponible en este navegador.',
      noVoiceError: 'No se encontró voz. Revise la configuración del navegador.',
      settingsTitle: 'Ajustes de voz',
      clockIs: 'Son las',
      clockExact: 'Son las',
      clockHalf: 'Son las y media',
      minute: 'minuto',
      minutes: 'minutos',
      speakMin: (n) => `${n} min`,
      speakSec: (n) => `${n} seg`,
      speakMinute: (m) => (m === 1 ? '1 minuto' : `${m} minutos`),
      speakFullTime: (h, m, nextH) => {
        if (m === 0) return `Son las ${h} en punto`
        if (m === 30) return `Son las ${h} y media`
        return `Son las ${h}:${String(m).padStart(2, '0')}`
      },
      speakStartTime: (h, m) => `Son las ${h}:${String(m).padStart(2, '0')}`,
    },
    de: {
      langPrefix: 'de',
      flag: '🇩🇪',
      appTitle: 'Timer',
      appSubtitle: 'Funktion wählen',
      timerTitle: 'Sprach-Timer',
      timerSubtitle: 'Zeit vorlesen',
      clockTitle: 'Sprach-Uhr',
      clockSubtitle: 'Uhrzeit vorlesen',
      timerCardTitle: 'Sprach-Timer',
      timerCardSubtitle: 'Zeit sprechen: Min / 10 Sek',
      clockCardTitle: 'Sprach-Uhr',
      clockCardSubtitle: 'Uhrzeit: 1 / 10 Min / 1 Std',
      back: 'Zurück',
      ready: 'Bereit',
      running: 'Läuft',
      paused: 'Pause',
      stopped: 'Gestoppt',
      voiceOn: 'Stimme an',
      voiceOff: 'Stimme aus',
      beep: 'Zeit gestartet',
      min: 'Min',
      sec10: '10 Sek',
      min1: '1 Min',
      min10: '10 Min',
      hour1: '1 Std',
      ttsUnavailable: 'TTS ist in diesem Browser nicht verfügbar.',
      noVoiceError: 'Keine Stimme gefunden. Überprüfen Sie die Browser-Einstellungen.',
      settingsTitle: 'Spracheinstellungen',
      clockIs: 'Es ist',
      clockExact: 'Es ist genau',
      clockHalf: 'Es ist halb',
      minute: 'Minute',
      minutes: 'Minuten',
      speakMin: (n) => `${n} Min`,
      speakSec: (n) => `${n} Sek`,
      speakMinute: (m) => (m === 1 ? '1 Minute' : `${m} Minuten`),
      speakFullTime: (h, m, nextH) => {
        if (m === 0) return `Es ist genau ${h} Uhr`
        if (m === 30) return `Es ist halb ${nextH}`
        return `Es ist ${h} Uhr ${m}`
      },
      speakStartTime: (h, m) => `Es ist ${h} Uhr ${m}`,
    },
    fr: {
      langPrefix: 'fr',
      flag: '🇫🇷',
      appTitle: 'Minuteur',
      appSubtitle: 'Choisir une fonction',
      timerTitle: 'Minuteur vocal',
      timerSubtitle: 'Lire le temps à voix haute',
      clockTitle: 'Horloge vocale',
      clockSubtitle: "Lire l'heure à voix haute",
      timerCardTitle: 'Minuteur vocal',
      timerCardSubtitle: 'Parler: min / 10 sec',
      clockCardTitle: 'Horloge vocale',
      clockCardSubtitle: "Lire l'heure: 1 / 10 min / 1 h",
      back: 'Retour',
      ready: 'Prêt',
      running: 'En cours',
      paused: 'Pause',
      stopped: 'Arrêté',
      voiceOn: 'Voix activée',
      voiceOff: 'Voix désactivée',
      beep: 'Temps écoulé',
      min: 'Min',
      sec10: '10 Sec',
      min1: '1 min',
      min10: '10 min',
      hour1: '1 h',
      ttsUnavailable: 'TTS non disponible dans ce navigateur.',
      noVoiceError: 'Aucune voix trouvée. Vérifiez les paramètres du navigateur.',
      settingsTitle: 'Paramètres vocaux',
      clockIs: 'Il est',
      clockExact: 'Il est exactement',
      clockHalf: 'Il est et demie',
      minute: 'minute',
      minutes: 'minutes',
      speakMin: (n) => `${n} min`,
      speakSec: (n) => `${n} sec`,
      speakMinute: (m) => (m === 1 ? '1 minute' : `${m} minutes`),
      speakFullTime: (h, m, nextH) => {
        if (m === 0) return `Il est ${h} heures pile`
        if (m === 30) return `Il est ${h} heures et demie`
        return `Il est ${h} heures ${m}`
      },
      speakStartTime: (h, m) => `Il est ${h} heures ${m}`,
    },
  }

  let currentLang = 'fi'

  function loadLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved && translations[saved]) {
        currentLang = saved
      }
    } catch {
      // localStorage unavailable
    }
    return currentLang
  }

  function saveLanguage(lang) {
    if (!translations[lang]) return false
    currentLang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // localStorage unavailable
    }
    return true
  }

  function getCurrentLang() {
    return currentLang
  }

  function getTranslations() {
    return translations[currentLang] || translations.fi
  }

  function t(key) {
    const trans = getTranslations()
    return trans[key] !== undefined ? trans[key] : key
  }

  function getAllLanguages() {
    return Object.keys(translations).map((code) => ({
      code,
      flag: translations[code].flag,
      langPrefix: translations[code].langPrefix,
    }))
  }

  // Initialize
  loadLanguage()

  window.TranslationService = {
    loadLanguage,
    saveLanguage,
    getCurrentLang,
    getTranslations,
    t,
    getAllLanguages,
    translations,
  }
})()
