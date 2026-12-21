export function setFieldError(input, message) {
  if (!input) return;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  input.classList.toggle('is-invalid', Boolean(message));

  let errorEl = input.nextElementSibling;
  if (!errorEl || !errorEl.classList.contains('admin-field-error')) {
    errorEl = document.createElement('div');
    errorEl.className = 'admin-field-error';
    input.after(errorEl);
  }
  errorEl.textContent = message || '';
}