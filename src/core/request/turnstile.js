// Cloudflare's public sandbox key forces an interactive widget on the static preview.
const INTERACTIVE_TEST_KEY = '3x00000000000000000000FF';
const SDK_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let sdkPromise;

export function captchaConfig(endpoint = import.meta.env.VITE_FORM_ENDPOINT, key = import.meta.env.VITE_TURNSTILE_SITE_KEY) {
  if (!endpoint?.trim()) return { demo: true, siteKey: INTERACTIVE_TEST_KEY };
  const siteKey = key?.trim() || '';
  return { demo: false, siteKey: /^[123]x0+[A-F]{2}$/.test(siteKey) ? '' : siteKey };
}

export function loadTurnstile() {
  if (window.turnstile?.render) return Promise.resolve(window.turnstile);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(failed, 15000);
    function failed() {
      window.clearTimeout(timer);
      script.onload = script.onerror = null;
      script.remove();
      reject(new Error('Turnstile unavailable'));
    }
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => {
      if (!window.turnstile?.render) return failed();
      window.clearTimeout(timer);
      script.onload = script.onerror = null;
      resolve(window.turnstile);
    };
    script.onerror = failed;
    document.head.appendChild(script);
  }).catch(error => {
    sdkPromise = undefined;
    throw error;
  });
  return sdkPromise;
}
