import { setFieldError } from '../utils/fieldError.js';
import {
  createVariantsSubRow,
} from '../admin/adminVariantsSubRow.js';
import {
  createAddVariantOnlyRow
} from '../admin/adminAddVariantRow.js';
import { createVariantImageEditor } from './createVariantImageEditor.js';
import { createActionButton } from '../ui/createActionButton.js';

const PLACEHOLDER_IMAGE = '/assets/images/placeholder-suitcase.avif';

export function validateModelFields(titleInput, brandInput, data) {
  if (!data.title) {
    setFieldError(titleInput, 'Model title cannot be empty');
    titleInput.focus();
    return false;
  }

  if (data.brand.length < 2) {
    setFieldError(brandInput, 'Brand must be at least 2 characters long');
    brandInput.focus();
    return false;
  }

  return true;
}

export function createModelRow(model, callbacks = {}) {
  const {
    onUpdateModel,
    onDeleteModel,
    onCreateVariant,
    onUpdateVariant,
    onDeleteVariant,
    onShowToast,
  } = callbacks;

    console.log('Loaded models:', model);
  const tr = document.createElement('div');
  tr.className = 'admin-table__row admin-table__row--model';
  tr.dataset.id = model.id ?? '';

  let isEditing = false;
  let variantsRow = null;
  let addVariantRow = null;
  let toggleBtn = null;

  let mainImageFile = null;
  let previewUrl = null;
  let imageEditorInstance = null;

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

  let titleInput = null;
  let brandInput = null;
  let descInput = null;
  let catInput = null;

  function revokePreviewUrl() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  function resetImageEditorState() {
    imageEditorInstance?.destroy?.();
    imageEditorInstance = null;
    revokePreviewUrl();
    mainImageFile = null;
  }

  function renderImageCell() {
    imageEditorInstance?.destroy?.();
    imageEditorInstance = null;
    imgTd.replaceChildren();

    if (!isEditing) {
      const imageUrl =
        model.mainImage ||
        model.variants?.[0]?.mainImage ||
        model.variants?.[0]?.gallery?.[0] ||
        '';

      const hasSale = Array.isArray(model.variants)
        ? model.variants.some((v) => Boolean(v.salesStatus))
        : false;

      const imgBox = document.createElement('div');
      imgBox.className = 'admin-table__product-card__bg';

      if (hasSale) {
        const badge = document.createElement('span');
        badge.className =
          'admin-table__product-card__badge admin-table__product-card__badge--sale';
        badge.textContent = 'Sale';
        imgBox.append(badge);
      }

      if (imageUrl) {
        const img = document.createElement('img');
        img.src = imageUrl;
        img.alt = model.title || '';
        img.className = 'admin-table__product-card__image';
        img.onerror = () => {
          img.onerror = null;
          img.src = PLACEHOLDER_IMAGE;
        };
        imgBox.append(img);
      }

      imgTd.append(imgBox);
      return;
    }

    const imageEditor = createVariantImageEditor({
      initialSrc: model.mainImage || '',
      onFileChange: (file) => {
        revokePreviewUrl();
        mainImageFile = file;
      },
      onPreviewUrlChange: (url) => {
        if (previewUrl && previewUrl !== url) {
          URL.revokeObjectURL(previewUrl);
        }
        previewUrl = url;
      },
    });

    imageEditorInstance = imageEditor;
    imgTd.append(imageEditor.wrapper);
  }

  function renderDataCells() {
    renderImageCell();
    titleTd.replaceChildren();
    descTd.replaceChildren();
    catTd.replaceChildren();

    if (!isEditing) {
      const titleEl = document.createElement('div');
      titleEl.className = 'admin-table__title';
      titleEl.textContent = model.title || 'Unknown Title';

      const brandEl = document.createElement('div');
      brandEl.className = 'admin-table__sub';
      if (model.brand) brandEl.textContent = `(${model.brand})`;

      titleTd.append(titleEl, brandEl);
      descTd.textContent = model.description || '';
      catTd.textContent = model.category || '';
      return;
    }

    titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'admin-input';
    titleInput.placeholder = 'Title';
    titleInput.value = model.title || '';
    titleInput.addEventListener('input', () => {
      if (titleInput.value.trim()) {
        setFieldError(titleInput, '');
      }
    });

    brandInput = document.createElement('input');
    brandInput.type = 'text';
    brandInput.className = 'admin-input';
    brandInput.placeholder = 'Brand';
    brandInput.value = model.brand || '';
    brandInput.addEventListener('input', () => {
      if (brandInput.value.trim().length >= 2) {
        setFieldError(brandInput, '');
      }
    });

    titleTd.append(titleInput, brandInput);

    descInput = document.createElement('textarea');
    descInput.className = 'admin-input admin-textarea';
    descInput.rows = 8;
    descInput.placeholder = 'Description';
    descInput.value = model.description || '';
    descTd.append(descInput);

    catInput = document.createElement('input');
    catInput.type = 'text';
    catInput.className = 'admin-input';
    catInput.placeholder = 'Category';
    catInput.value = model.category || '';
    catTd.append(catInput);
  }

  function syncVariantsToggleButton() {
    if (!toggleBtn) return;

    if (variantsRow) {
      toggleBtn.textContent = 'Close Variants';
      toggleBtn.className = 'btn btn__primary btn--width-full btn--height-xs btn--text-sm';
    } else {
      toggleBtn.textContent = '+ Show Variants';
      toggleBtn.className = 'btn btn__secondary btn--width-full btn--height-xs btn--mini-accent';
    }
  }

  function openVariantsSubRow() {
    if (variantsRow) return variantsRow;

    variantsRow = createVariantsSubRow(model, {
      onUpdateVariant,
      onDeleteVariant,
    });

    const anchorRow = addVariantRow || tr;
    anchorRow.after(variantsRow);
    syncVariantsToggleButton();
    tr.classList.add('admin-row--expanded');
    return variantsRow;
  }

  function closeVariantsSubRow(force = false) {
    if (!variantsRow) return;

    if (!force && variantsRow.hasDirtyVariants?.()) {
      onShowToast?.('Some variants have unsaved changes.', 'warning');
      variantsRow.focusFirstDirtyVariant?.();
      return;
    }

    variantsRow.galleryEditor?.destroy?.();
    variantsRow.destroy?.();
    variantsRow.remove();
    variantsRow = null;

    syncVariantsToggleButton();
    tr.classList.remove('admin-row--expanded');
  }

  function closeAddVariantRow() {
    if (!addVariantRow) return;
    addVariantRow.destroy?.();
    addVariantRow.remove();
    addVariantRow = null;
  }

  function renderActionsCell() {
    actionsTd.replaceChildren();

    if (isEditing) {
      const saveBtn = createActionButton(
        'Save',
        'btn btn__primary btn--width-full btn--height-xs btn--primary',
        async () => {
          const updatedData = {
            title: titleInput.value.trim(),
            brand: brandInput.value.trim(),
            description: descInput.value.trim(),
            category: catInput.value.trim(),
            ...(mainImageFile ? { imageFile: mainImageFile } : {}),
          };

          if (!validateModelFields(titleInput, brandInput, updatedData)) {
            return;
          }

          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving...';

          try {
            const savedModel = await onUpdateModel?.(model.id, updatedData);
            Object.assign(model, savedModel || updatedData);

            isEditing = false;
            resetImageEditorState();
            tr.classList.remove('admin-row--editing');
            renderDataCells();
            renderActionsCell();
          } catch (err) {
            console.error('Failed to save model:', err);
            onShowToast?.(err?.message || 'Error occurred while saving the model.', 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save';
          }
        },
      );

      const cancelBtn = createActionButton(
        'Cancel',
        'btn btn__secondary btn--width-full btn--height-xs btn--secondary',
        () => {
          isEditing = false;
          resetImageEditorState();
          tr.classList.remove('admin-row--editing');
          renderDataCells();
          renderActionsCell();
        },
      );

      actionsTd.append(saveBtn, cancelBtn);
      return;
    }

    const editBtn = createActionButton(
      'Edit Model',
      'btn btn__secondary btn--width-full btn--height-xs btn--edit',
      () => {
        resetImageEditorState();
        isEditing = true;
        tr.classList.add('admin-row--editing');
        renderDataCells();
        renderActionsCell();
        titleInput?.focus();
      },
    );

    const deleteBtn = createActionButton(
      'Delete Model',
      'btn btn__secondary btn--width-full btn--height-xs btn--delete',
      () =>
        onDeleteModel?.(model, tr, {
          cleanupSubRows: () => {
            closeVariantsSubRow(true);
            closeAddVariantRow();
          },
        }),
    );

    toggleBtn = createActionButton(
      variantsRow ? 'Close Variants' : '+ Show Variants',
      variantsRow
        ? 'btn btn__primary btn--width-full btn--height-xs btn--text-sm'
        : 'btn btn__secondary btn--width-full btn--height-xs btn--mini-accent',
      () => {
        if (variantsRow) {
          closeVariantsSubRow();
        } else {
          openVariantsSubRow();
        }
      },
    );

    const addVariantBtn = createActionButton(
      '+ Add Variant',
      'btn btn__secondary btn--width-full btn--height-xs btn--mini-accent',
      () => {
        if (addVariantRow) {
          addVariantRow.focusSku?.();
          return;
        }

        addVariantRow = createAddVariantOnlyRow(model, {
          onCreateVariant,
          onCreated: (createdVariant) => {
            if (!Array.isArray(model.variants)) {
              model.variants = [];
            }
            model.variants.push(createdVariant);
            closeAddVariantRow();
          },
          onClose: closeAddVariantRow,
        });

        tr.after(addVariantRow);
        addVariantRow.focusSku?.();
      },
    );

    actionsTd.append(editBtn, deleteBtn, toggleBtn, addVariantBtn);
  }

  renderDataCells();
  renderActionsCell();

  tr.append(imgTd, titleTd, descTd, catTd, actionsTd);

  // Полезно для таблицы при удалении/перерендере списка
  tr.destroy = () => {
    resetImageEditorState();
    closeVariantsSubRow(true);
    closeAddVariantRow();
  };

  return tr;
}