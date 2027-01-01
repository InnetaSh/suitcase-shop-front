import { setFieldError } from '../utils/fieldError.js';
import { createActionButton } from '../ui/createActionButton.js';
import { createVariantImageEditor } from './createVariantImageEditor.js';
import { validateModelFields } from './adminModelRow.js';

export function createNewModelRow({
  onCreateModel,
  onCreated,
  onCancel,
  onShowToast,
} = {}) {
  let mainImageFile = null;
  let previewUrl = null;
  let imageEditorInstance = null;

  const revokePreviewUrl = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  };

  const tr = document.createElement('div');
  tr.className = 'admin-table__row admin-table__row--model';
  tr.dataset.newModelRow = 'true';

  const cleanup = () => {
    imageEditorInstance?.destroy?.();
    imageEditorInstance = null;
    revokePreviewUrl();
    mainImageFile = null;
    tr.remove();
  };

  tr._cleanup = cleanup;
  tr.destroy = cleanup;

  const imgTd = document.createElement('div');
  imgTd.className = 'admin-table__th';

  const titleTd = document.createElement('div');
  titleTd.className = 'admin-table__th';

  const descTd = document.createElement('div');
  descTd.className = 'admin-table__th admin-table__muted';

  const catTd = document.createElement('div');
  catTd.className = 'admin-table__th';

  const actionsTd = document.createElement('div');
  actionsTd.className = 'admin-table__th admin-table__actions';

  const imageEditor = createVariantImageEditor({
    initialSrc: '',
    onFileChange: (file) => {
      revokePreviewUrl();
      mainImageFile = file;
    },
    onPreviewUrlChange: (url) => {
      if (previewUrl && previewUrl !== url) URL.revokeObjectURL(previewUrl);
      previewUrl = url;
    },
  });
  imageEditorInstance = imageEditor;
  imgTd.append(imageEditor.wrapper);

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'admin-input';
  titleInput.placeholder = 'Title';
  titleInput.addEventListener('input', () => {
    if (titleInput.value.trim()) setFieldError(titleInput, '');
  });

  const brandInput = document.createElement('input');
  brandInput.type = 'text';
  brandInput.className = 'admin-input';
  brandInput.placeholder = 'Brand';
  brandInput.addEventListener('input', () => {
    if (brandInput.value.trim().length >= 2) setFieldError(brandInput, '');
  });

  titleTd.append(titleInput, brandInput);

  const descInput = document.createElement('textarea');
  descInput.className = 'admin-input admin-textarea';
  descInput.rows = 8;
  descInput.placeholder = 'Description';
  descTd.append(descInput);

  const catInput = document.createElement('input');
  catInput.type = 'text';
  catInput.className = 'admin-input';
  catInput.placeholder = 'Category';
  catTd.append(catInput);

  const saveBtn = createActionButton(
    'Save',
    'btn btn__primary btn--width-full btn--height-xs btn--primary',
    async () => {
      const newModelData = {
        title: titleInput.value.trim(),
        brand: brandInput.value.trim(),
        description: descInput.value.trim(),
        category: catInput.value.trim(),
        ...(mainImageFile ? { imageFile: mainImageFile } : {}),
      };

      if (!validateModelFields(titleInput, brandInput, newModelData)) return;

      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        const createdModel = await onCreateModel?.(newModelData);
        onCreated?.(createdModel);
        cleanup();
      } catch (err) {
        console.error('Failed to create model:', err);
        onShowToast?.(err?.message || 'Error occurred while creating the model.', 'error');
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save';
      }
    }
  );

  const cancelBtn = createActionButton(
    'Cancel',
    'btn btn__secondary btn--width-full btn--height-xs btn--secondary',
    () => {
      onCancel?.();
      cleanup();
    }
  );

  actionsTd.append(saveBtn, cancelBtn);
  tr.append(imgTd, titleTd, descTd, catTd, actionsTd);

  tr.focusTitle = () => titleInput.focus();
  return tr;
}