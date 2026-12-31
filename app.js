(() => {
  const form = document.getElementById('event-form');
  const statusEl = document.getElementById('form-status');
  const submitBtn = document.getElementById('submit-btn');
  const btnText = submitBtn.querySelector('.btn-text');

  // Address of hidden backend (see config.js).
  const API_BASE = window.EVENT_FORM_API_BASE || '';

  function setStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = `form-status is-visible is-${type}`;
  }

  function clearStatus() {
    statusEl.textContent = '';
    statusEl.className = 'form-status';
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    btnText.textContent = isLoading ? 'Отправляем...' : 'Отправить заявку';
    form.setAttribute('aria-busy', isLoading ? 'true' : 'false');
  }

  function getPayload() {
    const formData = new FormData(form);
    return {
      name: String(formData.get('name') || '').trim(),
      discord: String(formData.get('discord') || '').trim(),
      dotaNumbers: String(formData.get('dotaNumbers') || '').trim()
    };
  }

  function validate(payload) {
    if (payload.name.length < 2) return { field: 'name', message: 'Напиши своё имя.' };
    if (payload.discord.length < 2) return { field: 'discord', message: 'Укажи ник в Discord.' };
    if (payload.dotaNumbers.length < 2) return { field: 'dotaNumbers', message: 'Укажи цифры в Доте (MMR или ID профиля).' };
    return null;
  }

  function markError(fieldName) {
    const fields = form.querySelectorAll('input');
    fields.forEach((el) => el.classList.remove('has-error'));
    if (!fieldName) return;
    const field = form.elements.namedItem(fieldName);
    if (field && typeof field.focus === 'function') {
      field.classList.add('has-error');
      field.focus({ preventScroll: false });
    }
  }

  form.addEventListener('input', (event) => {
    const target = event.target;
    if (target && target.classList) {
      target.classList.remove('has-error');
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearStatus();

    const payload = getPayload();
    const validationError = validate(payload);
    if (validationError) {
      markError(validationError.field);
      setStatus(validationError.message, 'error');
      return;
    }

    markError(null);
    setLoading(true);
    setStatus('Отправляем заявку...', 'loading');

    try {
      const response = await fetch(`${API_BASE}/api/event-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.ok) {
        setStatus(result.error || 'Не удалось отправить заявку. Попробуй ещё раз.', 'error');
        return;
      }

      form.reset();
      setStatus('Заявка отправлена. Свяжемся с тобой в Discord.', 'success');
    } catch {
      setStatus('Нет связи с сервером. Проверь интернет или попробуй позже.', 'error');
    } finally {
      setLoading(false);
    }
  });
})();
