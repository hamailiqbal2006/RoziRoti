import '@testing-library/jest-dom/vitest'
import '../i18n'


// JSDOM does not implement scrolling; viewport behavior is checked separately.
window.scrollTo = () => {}
