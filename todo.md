# Ajastin Tasks

## Task 1: Settings with LocalStorage
- [x] Add settings icon (cog SVG) to top right of homepage
- [x] Create settings dialog with "Ääniasetukset" header
- [x] Add localStorage for TTS language preference
- [x] Settings persist across page reloads

## Task 2: Translation Service & Language Selection
- [x] Create translation-service.js with translations for Finnish/Spanish/German/French
- [x] Add radio button list with flag symbols only (🇫🇮/🇪🇸/🇩🇪/🇫🇷)
- [x] Provide all UI text translations

## Task 3: Language Switching
- [x] When flag clicked, update UI text to selected language
- [x] TTS reads times in selected language
- [x] Update all visible text dynamically

## Task 4: TTS Voice Fallback
- [x] Use English as fallback when selected language unavailable
- [x] Try to find any supported browser voice
- [x] Show error component if no voice available
- [x] Don't start timer if no voice found

## Task 5: Äänikello Timing Fix
- [x] Read start time when started
- [x] Align minute/10min/hour readings to exact computer time boundaries
- [x] Announcements happen at :00 seconds precisely (100ms polling)
