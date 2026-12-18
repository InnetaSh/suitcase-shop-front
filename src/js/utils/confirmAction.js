export function confirmAction({
  title = 'Confirm action',
  message = 'Are you sure?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'confirm-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const dialog = document.createElement('div');
    dialog.className = 'confirm-modal';

    const heading = document.createElement('h3');
    heading.className = 'confirm-modal__title';
    heading.textContent = title;

    const text = document.createElement('p');
    text.className = 'confirm-modal__text';
    text.textContent = message;

    const actions = document.createElement('div');
    actions.className = 'confirm-modal__actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn__secondary btn--height-xs';
    cancelBtn.textContent = cancelText;

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = danger
      ? 'btn btn__primary btn--height-xs btn--delete'
      : 'btn btn__primary btn--height-xs';
    confirmBtn.textContent = confirmText;

    const cleanup = (result) => {
      document.removeEventListener('keydown', onKeyDown);
      backdrop.remove();
      resolve(result);
    };

    const onKeyDown = (event) => {
      if (event.key === 'Escape') cleanup(false);
    };

    cancelBtn.addEventListener('click', () => cleanup(false));
    confirmBtn.addEventListener('click', () => cleanup(true));
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) cleanup(false);
    });

    document.addEventListener('keydown', onKeyDown);
    actions.append(cancelBtn, confirmBtn);
    dialog.append(heading, text, actions);
    backdrop.append(dialog);
    document.body.append(backdrop);
    confirmBtn.focus();
  });
}