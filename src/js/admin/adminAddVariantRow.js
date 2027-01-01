import { createVariantImageEditor } from './createVariantImageEditor.js';
import { createSelectFromOptions } from './createSelectFromOptions.js';
import { filtersData } from '../data/filtersData.js';
import { createActionButton } from '../ui/createActionButton.js';
import { showToast } from '../utils/toast.js';

export function createAddVariantOnlyRow(
  model,
  { onCreateVariant, onCreated, onClose } = {}
) {
  const tr = document.createElement('div');

  const tableHead = document.createElement('div');
  tableHead.className = 'admin-table__row admin-table__row--variants-add admin-row--expanded';

  const headers = ['Main Image', 'Color', 'Size', 'Price', 'Stock', 'Reserved', 'Sale', 'Actions'];

  headers.forEach((label) => {
    const th = document.createElement('div');
    th.textContent = label;
    th.className = 'admin-table__th';
    tableHead.append(th);
  });
  tr.append(tableHead);

  const tableBody = document.createElement('div');
  tableBody.className = 'admin-table__row admin-table__row--variants-add admin-row--expanded';

  const mainImage = document.createElement('div');
  const colorTd = document.createElement('div');
  const sizeTd = document.createElement('div');
  const priceTd = document.createElement('div');
  const stockTd = document.createElement('div');
  const reservedTd = document.createElement('div');
  const saleTd = document.createElement('div');
  const actionsTd = document.createElement('div');

  mainImage.className = 'admin-table__th';
  colorTd.className = 'admin-table__th';
  sizeTd.className = 'admin-table__th';
  priceTd.className = 'admin-table__th';
  stockTd.className = 'admin-table__th';
  reservedTd.className = 'admin-table__th';
  saleTd.className = 'admin-table__th';
  actionsTd.className = 'admin-table__th admin-table__actions';

  let mainImageInput = null;
  let mainImageFile = null;
  let previewUrl = null;

  const imageEditor = createVariantImageEditor({
    initialSrc: '',
    onFileChange: (file) => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
      mainImageFile = file;
    },
    onPreviewUrlChange: (url) => {
      previewUrl = url;
    },
  });

  mainImageInput = imageEditor.input;
  mainImage.append(imageEditor.wrapper);

  const colorSelect = createSelectFromOptions(
    filtersData.color,
    filtersData.color[0] || '',
    'Select color'
  );
  colorTd.append(colorSelect);

  const sizeSelect = createSelectFromOptions(
    filtersData.size,
    filtersData.size[0] || '',
    'Select size'
  );
  sizeTd.append(sizeSelect);

  const priceInput = document.createElement('input');
  priceInput.type = 'number';
  priceInput.min = '0';
  priceInput.step = '0.01';
  priceInput.className = 'admin-input admin-input--sm';
  priceInput.value = '0';
  priceTd.append(priceInput);

  const stockInput = document.createElement('input');
  stockInput.type = 'number';
  stockInput.min = '0';
  stockInput.step = '1';
  stockInput.className = 'admin-input admin-input--sm';
  stockInput.value = '0';
  stockTd.append(stockInput);

  reservedTd.textContent = '0';

  const saleCheckbox = document.createElement('input');
  saleCheckbox.type = 'checkbox';
  saleTd.append(saleCheckbox);

  const saveBtn = createActionButton('Save', 'btn btn__primary btn--width-full btn--height-xs', async () => {
    const payload = {
      modelId: model.id,
      color: colorSelect.value.trim(),
      size: sizeSelect.value.trim(),
      price: Math.max(0, Number(priceInput.value) || 0),
      inStock: Math.max(0, Number(stockInput.value) || 0),
      salesStatus: Boolean(saleCheckbox.checked),
      ...(mainImageFile ? { imageFile: mainImageFile } : {}),
    };

    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    try {
      const created =
        typeof onCreateVariant === 'function'
          ? await onCreateVariant(model, payload)
          : null;

      const newVariant =
        created && typeof created === 'object'
          ? {
            ...payload,
            ...created,
            stock: created.stock ?? {
              inStock: created.inStock ?? payload.inStock,
              reserved: created.reserved ?? 0,
            },
          }
          : {
            id: `temp-${Date.now()}`,
            ...payload,
            stock: { inStock: payload.inStock, reserved: 0 },
          };

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }

      onCreated?.(newVariant);
    } catch (err) {
      console.error('Failed to create variant:', err);
      showToast(err?.message || 'Failed to create variant', 'error');
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save';
    }
  });

  const cancelBtn = createActionButton('Cancel', 'btn btn__secondary btn--width-full btn--height-xs', () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    onClose?.();
  });

  actionsTd.append(saveBtn, cancelBtn);

  tableBody.append(
    mainImage,
    colorTd,
    sizeTd,
    priceTd,
    stockTd,
    reservedTd,
    saleTd,
    actionsTd
  );
  tr.append(tableBody);

  tr.focusSku = () => mainImageInput?.focus?.();
  return tr;
}
