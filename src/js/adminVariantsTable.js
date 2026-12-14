import { createVariantGalleryEditor } from './variantGalleryEditor.js';
import { filtersData } from './data/filtersData.js';
import {createVariantImageEditor} from './createVariantImageEditor.js'

export function createActionButton(text, className, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = text;
  btn.addEventListener('click', onClick);
  return btn;
}

function createSelectFromOptions(options, currentValue = '', placeholder = '') {
  const select = document.createElement('select');
  select.className = 'admin-select admin-select--sm admin-input admin-input--sm';

  const normalizedCurrent = String(currentValue ?? '').trim();
  const list = [...options];

  if (
    normalizedCurrent &&
    !list.some((item) => String(item).toLowerCase() === normalizedCurrent.toLowerCase())
  ) {
    list.unshift(normalizedCurrent);
  }

  if (placeholder) {
    const emptyOption = document.createElement('option');
    emptyOption.value = '';
    emptyOption.textContent = placeholder;
    emptyOption.disabled = true;
    emptyOption.selected = !normalizedCurrent;
    select.append(emptyOption);
  }

  list.forEach((item) => {
    const option = document.createElement('option');
    option.value = item;
    option.textContent = item;
    if (
      normalizedCurrent &&
      String(item).toLowerCase() === String(normalizedCurrent).toLowerCase()
    ) {
      option.selected = true;
    }
    select.append(option);
  });

  return select;
}

export function createAddVariantOnlyRow(
  model,
  colSpan,
  { onCreateVariant, onCreated, onClose } = {}
) {
  const tr = document.createElement('tr');
  // tr.className = 'admin-table__row admin-table__row--model';

  // const td = document.createElement('td');
  // td.className = 'admin-table__cell admin-table__variants-cell';
  // td.colSpan = colSpan;

  // const table = document.createElement('table');
  // table.className = 'variants-table';

  const tableHead = document.createElement('div');
  tableHead.className = 'admin-table__row admin-table__row--variants admin-row--expanded';

  const headers = ['SKU', 'Main Image', 'Color', 'Size', 'Price', 'Stock', 'Reserved', 'Sale', 'Actions'];

  headers.forEach((label) => {
    const th = document.createElement('th');
    th.textContent = label;
    th.className = 'admin-table__th';
    tableHead.append(th);
  });
  tr.append(tableHead);

  // thead.append(headerRow);
  // table.append(thead);

  const tbody = document.createElement('tbody');
  const formRow = document.createElement('tr');
  formRow.className = 'admin-row--new-variant is-editing';

  const skuTd = document.createElement('td');
  const mainImage = document.createElement('td');
  const colorTd = document.createElement('td');
  const sizeTd = document.createElement('td');
  const priceTd = document.createElement('td');
  const stockTd = document.createElement('td');
  const reservedTd = document.createElement('td');
  const saleTd = document.createElement('td');
  const actionsTd = document.createElement('td');

  skuTd.className = 'admin-table__th';
  mainImage.className = 'admin-table__th';
  colorTd.className = 'admin-table__th';
  sizeTd.className = 'admin-table__th';
  priceTd.className = 'admin-table__th';
  stockTd.className = 'admin-table__th';
  reservedTd.className = 'admin-table__th';
  saleTd.className = 'admin-table__th';
  actionsTd.className = 'admin-table__th admin-table__th admin-table__actions';

  const skuInput = document.createElement('input');
  skuInput.type = 'text';
  skuInput.className = 'admin-input admin-input--sm';
  skuInput.placeholder = 'SKU';
  skuTd.append(skuInput);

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
  priceInput.placeholder = '0';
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

  const saveBtn = createActionButton('Save', 'btn btn__secondary btn--width-full btn--height-xs', async () => {
    const payload = {
      modelId: model.id,
      //   sku: skuInput.value.trim(),
      color: colorSelect.value.trim(),
      size: sizeSelect.value.trim(),
      price: Math.max(0, Number(priceInput.value) || 0),
      inStock: Math.max(0, Number(stockInput.value) || 0),
      salesStatus: Boolean(saleCheckbox.checked),
    };

    // if (!payload.sku) {
    //   alert('Укажите SKU');
    //   skuInput.focus();
    //   return;
    // }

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

      onCreated?.(newVariant);
    } catch (err) {
      console.error('Failed to create variant:', err);
      alert('Failed to create variant');
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save';
    }
  });

  const cancelBtn = createActionButton('Cancel', 'btn btn--secondary btn--sm', () => {
    onClose?.();
  });

  actionsTd.append(saveBtn, cancelBtn);

  tr.append(
    skuTd,
    colorTd,
    sizeTd,
    priceTd,
    stockTd,
    reservedTd,
    saleTd,
    actionsTd
  );

  // tbody.append(formRow);
  // // table.append(tbody);
  // // td.append(table);
  // // tr.append(td);

  // tr.focusSku = () => skuInput.focus();
  return tr;
}

export function createVariantsSubRow(
  model,
  colSpan,
  { onUpdateVariant, onDeleteVariant } = {}
) {
  const variants = Array.isArray(model.variants) ? model.variants : [];

  const tr = document.createElement('tr');
  tr.className = 'admin-table__body';

  const td = document.createElement('td');
  td.className = 'admin-table__th';
  td.colSpan = colSpan;

  if (variants.length === 0) {
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'admin-variants__empty';
    emptyMsg.textContent = 'This model has no variants yet.';
    td.append(emptyMsg);
    tr.append(td);
    return tr;
  }

  const tableHead = document.createElement('div');
  tableHead.className = 'admin-table__row admin-table__row--variants admin-row--expanded';

  const headers = ['SKU', 'Main Image', 'Color', 'Size', 'Price', 'Stock', 'Reserved', 'Sale', 'Actions'];

  headers.forEach((label) => {
    const th = document.createElement('th');
    th.textContent = label;
    th.className = 'admin-table__th';
    tableHead.append(th);
  });
  tr.append(tableHead);


  const variantRows = [];

  variants.forEach((variant) => {
    const variantRow = createVariantRow(variant, model, {
      onUpdateVariant,
      onDeleteVariant,
    });

    variantRows.push(variantRow);
    tr.append(variantRow);
  });


  tr.hasDirtyVariants = () =>
    variantRows.some((row) => row.hasUnsavedChanges?.());

  tr.focusFirstDirtyVariant = () => {
    const dirtyRow = variantRows.find((row) => row.hasUnsavedChanges?.());
    dirtyRow?.focusFirstUnsaved?.();
  };

  tr.discardDirtyVariants = () => {
    variantRows.forEach((row) => row.resetUnsavedChanges?.());
  };

  return tr;
}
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

  const skuTd = document.createElement('td');
  const mainImage = document.createElement('td');
  const colorTd = document.createElement('td');
  const sizeTd = document.createElement('td');
  const priceTd = document.createElement('td');
  const stockTd = document.createElement('td');
  const reservedTd = document.createElement('td');
  const saleTd = document.createElement('td');
  const actionsTd = document.createElement('td');
  skuTd.className = 'admin-table__th';
  mainImage.className = 'admin-table__th';
  colorTd.className = 'admin-table__th';
  sizeTd.className = 'admin-table__th';
  priceTd.className = 'admin-table__th';
  stockTd.className = 'admin-table__th';
  reservedTd.className = 'admin-table__th';
  saleTd.className = 'admin-table__th';
  actionsTd.className = 'admin-table__th admin-table__th admin-table__actions';

  let mainImageInput = null;
  let colorInput = null;
  let sizeInput = null;
  let priceInput = null;
  let stockInput = null;
  let saleCheckbox = null;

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
    mainImageInput = null;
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

    mainImageInput = imageEditor.input;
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
    priceInput.value = variant.price != null ? String(variant.price) : '0';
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

  // function createVariantImageEditor({
  //   initialSrc = '',
  //   onFileChange,
  //   onPreviewUrlChange,
  // } = {}) {
  //   const wrapper = document.createElement('div');
  //   wrapper.className = 'variant-main-image-editor';

  //   const previewImg = document.createElement('img');
  //   previewImg.className = 'variant-main-image variant-main-image--preview';
  //   previewImg.src = initialSrc || '';
  //   previewImg.alt = 'Preview';
  //   previewImg.style.display = initialSrc ? '' : 'none';

  //   const input = document.createElement('input');
  //   input.type = 'file';
  //   input.accept = 'image/*';
  //   input.className = 'admin-input admin-input--sm';

  //   let localPreviewUrl = null;

  //   input.addEventListener('change', () => {
  //     const file = input.files?.[0] || null;

  //     if (localPreviewUrl) {
  //       URL.revokeObjectURL(localPreviewUrl);
  //       localPreviewUrl = null;
  //     }

  //     if (file) {
  //       localPreviewUrl = URL.createObjectURL(file);
  //       previewImg.src = localPreviewUrl;
  //       previewImg.style.display = '';
  //     } else {
  //       previewImg.src = initialSrc || '';
  //       previewImg.style.display = initialSrc ? '' : 'none';
  //     }

  //     onFileChange?.(file);
  //     onPreviewUrlChange?.(localPreviewUrl);
  //   });

  //   wrapper.append(previewImg, input);

  //   return { wrapper, input, previewImg };
  // }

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
        const updatedPayload = {
          color: colorInput.value.trim(),
          size: sizeInput.value.trim(),
          price: Math.max(0, Number(priceInput.value) || 0),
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

          Object.assign(variant, saved || updatedPayload, {
            sku: saved?.sku ?? variant.sku,
            mainImage: saved?.mainImage ?? (previewUrl ? variant.mainImage : variant.mainImage),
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
          alert('Error occurred while saving the variant');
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
        galleryBtn.classList = 'btn  btn__secondary btn--width-full btn--height-xs';
        return;
      }

      galleryBtn.textContent = 'Close Gallery';
      galleryBtn.classList = 'btn  btn__primary btn--width-full btn--height-xs btn--text-sm';

      const galleryRow = document.createElement('tr');
      galleryRow.className = 'variant-gallery-row';

      const galleryTd = document.createElement('td');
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
        alert('Error occurred while deleting the variant');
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