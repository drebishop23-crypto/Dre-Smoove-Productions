// Test Mode switch (kept on this device). While on, song making uses the free test engine.
export function isTestMode() {
  try {
    return localStorage.getItem('sp-test-mode') === '1';
  } catch {
    return false;
  }
}

export function setTestMode(on) {
  try {
    localStorage.setItem('sp-test-mode', on ? '1' : '0');
    window.dispatchEvent(new Event('sp-test-mode'));
  } catch {}
}
