// Frontend API address.
// On sheilfdixx.github.io (static GitHub Pages) requests go to the hidden Vercel backend.
// On the Vercel domain or localhost, requests stay same-origin.
window.EVENT_FORM_API_BASE =
  window.location.hostname === 'sheilfdixx.github.io'
    ? 'https://event-form-backend.vercel.app'
    : '';
