import '@testing-library/jest-dom/vitest'
import '../i18n'


// JSDOM does not implement scrolling; viewport behavior is checked separately.
window.scrollTo = () => {}
// JSDOM does not implement native dialog methods.
if(!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}
if(!HTMLDialogElement.prototype.close) HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}
