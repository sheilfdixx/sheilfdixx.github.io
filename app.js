(() => {
  const form = document.getElementById('event-form');
  const statusEl = document.getElementById('form-status');
  const submitBtn = document.getElementById('submit-btn');
  const btnText = submitBtn.querySelector('.btn-text');

  // If frontend is hosted separately (e.g. GitHub Pages) from backend,
  // set window.EVENT_FORM_API_BASE = 'https://your-backend.example.com'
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
      contact: String(formData.get('contact') || '').trim(),
      eventType: String(formData.get('eventType') || '').trim(),
      date: String(formData.get('date') || '').trim(),
      guests: String(formData.get('guests') || '').trim(),
      details: String(formData.get('details') || '').trim()
    };
  }

  function validate(payload) {
    if (payload.name.length < 2) return { field: 'name', message: 'Напишите, как к вам обращаться.' };
    if (payload.contact.length < 3) return { field: 'contact', message: 'Оставьте контакт для связи.' };
    if (payload.eventType.length < 2) return { field: 'eventType', message: 'Укажите тип события.' };
    if (payload.date.length < 2) return { field: 'date', message: 'Укажите дату или время.' };
    return null;
  }

  function markError(fieldName) {
    const fields = form.querySelectorAll('input, textarea');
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
        const message = result.error || 'Не удалось отправить заявку. Попробуйте еще раз.';
        setStatus(message, 'error');
        return;
      }

      form.reset();
      setStatus('Заявка отправлена. Я свяжусь с вами в ближайшее время.', 'success');
    } catch (error) {
      setStatus('Нет связи с сервером. Проверьте интернет или попробуйте позже.', 'error');
    } finally {
      setLoading(false);
    }
  });
})();
