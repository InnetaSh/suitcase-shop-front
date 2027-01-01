import { createActionButton } from '../ui/createActionButton.js';

import { formatPrice } from '../utils/formatPriceForEdit.js';
import { showToast } from '../utils/toast.js';

import { createVariantImageEditor } from '../admin/createVariantImageEditor.js';
import { createVariantGalleryEditor } from '../admin/variantGalleryEditor.js';
import { createSelectFromOptions } from '../admin/createSelectFromOptions.js';

import { filtersData } from '../data/filtersData.js';

export function createVariantRow(
  variant,
  model,
  { onUpdateVariant, onDeleteVariant } = {}
) {
  const row = document.createElement('div');
  row.dataset.variantId = variant.id ?? '';
  row.className = 'admin-table__row admin-table__row--variants admin-row--expanded';

  let isEditing = false;
  let initialStock = Number(variant.stock?.inStock ?? variant.inStock ?? 0);
  let mainImageFile = null;
  let previewUrl = null;

  const skuTd = document.createElement('div');
  const mainImage = document.createElement('div');
  const colorTd = document.createElement('div');
  const sizeTd = document.createElement('div');
  const priceTd = document.createElement('div');
  const stockTd = document.createElement('div');
  const reservedTd = document.createElement('div');
  const saleTd = document.createElement('div');
  const actionsTd = document.createElement('div');

  skuTd.className = 'admin-table__th';
  mainImage.className = 'admin-table__th';
  colorTd.className = 'admin-table__th';
  sizeTd.className = 'admin-table__th';
  priceTd.className = 'admin-table__th';
  stockTd.className = 'admin-table__th';
  reservedTd.className = 'admin-table__th';
  saleTd.className = 'admin-table__th';
  actionsTd.className = 'admin-table__th admin-table__actions';

  let colorInput = null;
  let sizeInput = null;
  let priceInput = null;
  let stockInput = null;
  let saleCheckbox = null;

  const getPrice = () => Number(variant.price ?? 0);
  const getInStock = () => Number(variant.stock?.inStock ?? variant.inStock ?? 0);
  const getReserved = () => Number(variant.stock?.reserved ?? variant.reserved ?? 0);

  const getStockInputValue = () =>
    stockInput ? Math.max(0, Number(stockInput.value) || 0) : getInStock();

  const hasUnsavedChanges = () =>
    Boolean(isEditing && stockInput && getStockInputValue() !== initialStock);

  const syncStockDirtyMark = () => {
    const dirty = hasUnsavedChanges();
    row.classList.toggle('is-dirty', dirty);
    stockInput?.classList.toggle('is-dirty', dirty);
  };

  function cleanupPreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    mainImageFile = null;
  }

  row.hasUnsavedChanges = hasUnsavedChanges;

  row.focusFirstUnsaved = () => {
    if (hasUnsavedChanges() && stockInput) {
      stockInput.focus();
    }
  };

  row.resetUnsavedChanges = () => {
    if (stockInput) {
      stockInput.value = String(initialStock);
    }
    row.classList.remove('is-dirty');
    stockInput?.classList.remove('is-dirty');
  };

  function renderCells() {
    skuTd.replaceChildren();
    mainImage.replaceChildren();
    colorTd.replaceChildren();
    sizeTd.replaceChildren();
    priceTd.replaceChildren();
    stockTd.replaceChildren();
    reservedTd.replaceChildren();
    saleTd.replaceChildren();

    const inStock = getInStock();
    const reserved = getReserved();

    skuTd.textContent = variant.sku ?? '';

    if (!isEditing) {
      if (variant.mainImage) {
        const img = document.createElement('img');
        img.src = variant.mainImage;
        img.alt = variant.sku ? `Variant ${variant.sku}` : 'Main image';
        img.className = 'variant-main-image';
        mainImage.append(img);
      } else {
        mainImage.textContent = '—';
      }

      colorTd.textContent = variant.color ?? '';
      sizeTd.textContent = variant.size ?? '';
      priceTd.textContent = variant.price != null ? String(variant.price) : '0';
      stockTd.textContent = String(inStock);
      reservedTd.textContent = String(reserved);
      saleTd.textContent = variant.salesStatus ? 'Yes' : 'No';
      return;
    }

    const imageEditor = createVariantImageEditor({
      initialSrc: variant.mainImage || '',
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

    mainImage.append(imageEditor.wrapper);

    colorInput = createSelectFromOptions(
      filtersData.color,
      variant.color ?? '',
      'Select color'
    );
    colorTd.append(colorInput);

    sizeInput = createSelectFromOptions(
      filtersData.size,
      variant.size ?? '',
      'Select size'
    );
    sizeTd.append(sizeInput);

    priceInput = document.createElement('input');
    priceInput.type = 'number';
    priceInput.min = '0';
    priceInput.step = '0.01';
    priceInput.className = 'admin-input admin-input--sm';

    const rawPrice = variant.price ?? 0;
    const formattedPrice =
      typeof formatPrice === 'function' ? formatPrice(rawPrice) : rawPrice;
    const numericPrice = Number(String(formattedPrice).replace(',', '.').replace(/[^\d.]/g, ''));

    priceInput.value = Number.isFinite(numericPrice) ? String(numericPrice) : String(Number(rawPrice) || 0);
    priceTd.append(priceInput);

    stockInput = document.createElement('input');
    stockInput.type = 'number';
    stockInput.min = '0';
    stockInput.step = '1';
    stockInput.className = 'admin-input admin-input--sm';
    stockInput.value = String(inStock);
    stockInput.addEventListener('input', syncStockDirtyMark);
    stockTd.append(stockInput);

    reservedTd.textContent = String(reserved);

    saleCheckbox = document.createElement('input');
    saleCheckbox.type = 'checkbox';
    saleCheckbox.checked = Boolean(variant.salesStatus);
    saleTd.append(saleCheckbox);
  }

  function closeGallerySubRowIfOpen() {
    const nextRow = row.nextElementSibling;
    if (nextRow?.classList.contains('variant-gallery-row')) {
      nextRow._galleryEditor?.destroy?.();
      nextRow.remove();
    }
  }

  function renderActions() {
    actionsTd.replaceChildren();

    if (isEditing) {
      const saveBtn = createActionButton('Save', 'btn btn__primary btn--width-full btn--height-xs', async () => {
        const nextStock = getStockInputValue();

        const rawPriceInput = String(priceInput?.value ?? '').trim().replace(',', '.');
        const parsedPrice = Number(rawPriceInput);
        const nextPrice = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : getPrice();

        const updatedPayload = {
          color: colorInput.value.trim(),
          size: sizeInput.value.trim(),
          price: nextPrice,
          inStock: nextStock,
          salesStatus: Boolean(saleCheckbox.checked),
          ...(mainImageFile ? { imageFile: mainImageFile } : {}),
        };

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
          const saved =
            typeof onUpdateVariant === 'function'
              ? await onUpdateVariant(model, variant, updatedPayload)
              : null;

          const finalStock = saved?.stock?.inStock ?? saved?.inStock ?? nextStock;
          const nextMainImage = saved?.mainImage ?? variant.mainImage;

          Object.assign(variant, saved || updatedPayload, {
            sku: saved?.sku ?? variant.sku,
            mainImage: nextMainImage,
            stock: variant.stock
              ? { ...variant.stock, inStock: finalStock }
              : variant.stock,
          });

          if (!variant.stock) {
            variant.inStock = finalStock;
          }

          cleanupPreview();
          initialStock = finalStock;
          isEditing = false;
          row.classList.remove('is-editing', 'is-dirty');
          renderCells();
          renderActions();
        } catch (err) {
          console.error('Failed to update variant:', err);
          showToast(err?.message || 'Error occurred while saving the variant', 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save';
        }
      });

      const cancelBtn = createActionButton('Cancel', 'btn btn__secondary btn--width-full btn--height-xs', () => {
        cleanupPreview();
        row.resetUnsavedChanges();
        isEditing = false;
        row.classList.remove('is-editing');
        renderCells();
        renderActions();
      });

      actionsTd.append(saveBtn, cancelBtn);
      return;
    }

    const editBtn = createActionButton('Edit', 'btn btn__secondary btn--width-full btn--height-xs btn--delete', () => {
      initialStock = getInStock();
      isEditing = true;
      row.classList.add('is-editing');
      renderCells();
      renderActions();
      colorInput?.focus();
    });

    const galleryBtn = createActionButton('Open gallery', 'btn btn__secondary btn--width-full btn--height-xs btn--delete', () => {
      const nextRow = row.nextElementSibling;
      if (nextRow?.classList.contains('variant-gallery-row')) {
        nextRow._galleryEditor?.destroy?.();
        nextRow.remove();

        galleryBtn.textContent = 'Open gallery';
        galleryBtn.className = 'btn btn__secondary btn--width-full btn--height-xs';
        return;
      }

      galleryBtn.textContent = 'Close Gallery';
      galleryBtn.className = 'btn btn__primary btn--width-full btn--height-xs btn--text-sm';

      const galleryRow = document.createElement('div');
      galleryRow.className = 'variant-gallery-row';

      const galleryTd = document.createElement('div');
      galleryTd.className = 'admin-table__gallery';

      const editor = createVariantGalleryEditor(model, variant);
      galleryRow._galleryEditor = editor;

      galleryTd.append(editor);
      galleryRow.append(galleryTd);
      row.after(galleryRow);
    });

    const deleteBtn = createActionButton('Delete', 'btn btn__secondary btn--width-full btn--height-xs btn--delete', async () => {
      const confirmed = window.confirm(
        `Delete variant ${variant.sku || variant.id}?`
      );
      if (!confirmed) return;

      deleteBtn.disabled = true;
      deleteBtn.textContent = 'Deleting...';

      try {
        if (typeof onDeleteVariant === 'function') {
          await onDeleteVariant(model, variant);
        }

        if (Array.isArray(model.variants)) {
          model.variants = model.variants.filter(
            (item) => item !== variant && item.id !== variant.id
          );
        }

        cleanupPreview();
        closeGallerySubRowIfOpen();
        row.remove();
      } catch (err) {
        console.error('Failed to delete variant:', err);
        showToast(err?.message || 'Error occurred while deleting the variant', 'error');
        deleteBtn.disabled = false;
        deleteBtn.textContent = 'Delete';
      }
    });

    actionsTd.append(editBtn, galleryBtn, deleteBtn);
  }

  renderCells();
  renderActions();

  row.append(
    skuTd,
    mainImage,
    colorTd,
    sizeTd,
    priceTd,
    stockTd,
    reservedTd,
    saleTd,
    actionsTd
  );

  return row;
}