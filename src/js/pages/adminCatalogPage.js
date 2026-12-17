import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';

import { getModelsFull } from '../api/productsService.js';
import {
  createModelOnServer,
  updateModelOnServer,
  deleteModelOnServer,
  handleCreateVariant,
  handleUpdateVariant,
  handleDeleteVariant,
} from '../api/adminCatalogApi.js';
import {
  createActionButton,
  createAddVariantOnlyRow,
  createVariantsSubRow,
} from '../admin/adminVariantsTable.js';
import { initCustomSelect } from '../state/selectManager.js';
import { filtersData } from '../data/filtersData.js';
import { createVariantImageEditor } from '../admin/createVariantImageEditor.js';

let allModels = [];
let currentProducts = [];
let mainImageFile = null;
let previewUrl = null;

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadLayout();
    initHeader();

    const raw = await getModelsFull();
    allModels = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.models)
        ? raw.models
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
    renderCatalogPage(allModels);
    currentProducts = [...allModels];
    initCustomSelect('select-sorting', filtersData.sortingModels, 'Choose sorting', () => {
      applySorting();
    }, true);

    const addModelButton = createActionButton(
      '+ Add Model',
      'btn btn__primary  btn--height-xs',
      () => {
        const addVariantRow = addModelRow();
        return addVariantRow;
      }
    );
    const addBtn = document.getElementById("addModelBtn");
    addBtn.append(addModelButton);


    initProductSearch();

  } catch (error) {
    console.error('Error loading catalog data or filters:', error);
  }
});

function initProductSearch() {
  const searchInput = document.querySelector('.form__search-input');
  const searchBtn = document.querySelector('.form__search-btn');

  if (!searchInput || !searchBtn) return;

  function applySearch() {
    const searchValue = searchInput.value.trim().toLowerCase();

    if (!searchValue) {
      renderCatalogPage(allModels);
      return;
    }

    const foundProducts = allModels.filter((product) => {
      const title = (product.title || product.name || '').toLowerCase();
      const brand = (product.brand || '').toLowerCase();
      const category = (product.category || '').toLowerCase();

      return (
        title.includes(searchValue) ||
        brand.includes(searchValue) ||
        category.includes(searchValue)
      );
    });

    renderCatalogPage(foundProducts);
  }

  searchBtn.addEventListener('click', applySearch);

  searchInput.addEventListener('input', () => {
    if (!searchInput.value.trim()) {
      renderCatalogPage(allModels);
    }
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      applySearch();
    }
  });
}

function applySorting() {
  applyFilters();
}

function applyFilters() {
  const sortValue = document.getElementById('select-sorting')
    ?.closest('.form__sorting')
    ?.querySelector('.form__sorting-value')
    ?.dataset.value || '';

  applySortingToCurrentProducts(sortValue);
}

function applySortingToCurrentProducts(sortValue) {
  switch (sortValue) {
    case 'title-asc':
      currentProducts.sort((a, b) =>
        (a.title || '').localeCompare(b.title || '')
      );
      break;
    case 'title-desc':
      currentProducts.sort((a, b) =>
        (b.title || '').localeCompare(a.title || '')
      );
      break;
    case 'brand-asc':
      currentProducts.sort((a, b) =>
        (a.brand || '').localeCompare(b.brand || '')
      );
      break;
    case 'default':
    default:
      currentProducts = [...allModels];
      break;
  }

  renderCatalogPage(currentProducts);
}

function renderCatalogPage(models = allModels) {
  const tbody = document.getElementById('adminProductsTbody');
  if (!tbody) return;

  tbody.replaceChildren();

  if (!Array.isArray(models) || models.length === 0) {
    const tr = document.createElement('div');
    tr.className = 'admin-table__row admin-row--empty';

    const td = document.createElement('div');
    td.className = 'admin-table__th';
    td.textContent = 'Models not found';

    tr.append(td);
    tbody.append(tr);
    return;
  }

  const rows = models.map((model) => createModelRow(model));
  tbody.append(...rows);
}

function createModelRow(model) {
  const tr = document.createElement('div');
  tr.className = 'admin-table__row admin-table__row--model';
  tr.dataset.id = model.id ?? '';

  let isEditing = false;
  let variantsRow = null;
  let addVariantRow = null;
  let toggleBtn = null;

  const imgTd = document.createElement('td');
  imgTd.className = 'admin-table__th';

  const titleTd = document.createElement('td');
  titleTd.className = 'admin-table__th';

  const descTd = document.createElement('td');
  descTd.className = 'admin-table__th admin-table__muted';

  const catTd = document.createElement('td');
  catTd.className = 'admin-table__th';

  const actionsTd = document.createElement('td');
  actionsTd.className = 'admin-table__th admin-table__actions';

  let titleInput = null;
  let brandInput = null;
  let descInput = null;
  let catInput = null;
  let imageInput = null;

  function renderImageCell() {
    imgTd.replaceChildren();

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
      badge.className = 'admin-table__product-card__badge admin-table__product-card__badge--sale';
      badge.textContent = 'Sale';
      imgBox.append(badge);
    }

    if (imageUrl) {
      const img = document.createElement('img');
      img.src = imageUrl;
      img.alt = model.title || '';
      img.className = 'admin-table__product-card__image';
      imgBox.append(img);
    }

    imgTd.append(imgBox);

    if (isEditing) {
      imgTd.replaceChildren();
      const imageEditor = createVariantImageEditor({
        initialSrc: model.mainImage || '',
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

      imageInput = imageEditor.input;
      imgTd.append(imageEditor.wrapper);

    }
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

    brandInput = document.createElement('input');
    brandInput.type = 'text';
    brandInput.className = 'admin-input';
    brandInput.placeholder = 'Brand';
    brandInput.value = model.brand || '';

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

  function openVariantsSubRow() {
    if (variantsRow) return variantsRow;

    variantsRow = createVariantsSubRow(model, {
      onUpdateVariant: handleUpdateVariant,
      onDeleteVariant: handleDeleteVariant,
    });

    const anchorRow = addVariantRow || tr;
    anchorRow.after(variantsRow);
    if (toggleBtn) toggleBtn.textContent = 'Close Variants';
    if (toggleBtn) toggleBtn.classList = 'btn  btn__primary btn--width-full btn--height-xs btn--text-sm';
    tr.classList.add('admin-row--expanded');
    return variantsRow;
  }

  function closeVariantsSubRow() {
    if (!variantsRow) return;

    if (variantsRow.hasDirtyVariants?.()) {
      alert('Some variants have unsaved changes.');
      variantsRow.focusFirstDirtyVariant?.();
      return;
    }

    variantsRow.remove();
    variantsRow = null;
    if (toggleBtn) toggleBtn.textContent = 'Show Variants';
    if (toggleBtn) toggleBtn.classList = 'btn  btn__secondary btn--width-full btn--height-xs';
    tr.classList.remove('admin-row--expanded');
  }

  function renderActionsCell() {
    actionsTd.replaceChildren();

    if (isEditing) {
      const saveBtn = createActionButton('Save', 'btn  btn__primary btn--width-full btn--height-xs btn--primary', async () => {
        const updatedData = {
          title: titleInput.value.trim(),
          brand: brandInput.value.trim(),
          description: descInput.value.trim(),
          category: catInput.value.trim(),
          ...(mainImageFile ? { imageFile: mainImageFile } : {}),
        };

        if (!updatedData.title) {
          alert('Model title cannot be empty');
          titleInput.focus();
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
          console.log('Products updatedData:', updatedData);
          const savedModel = await updateModelOnServer(model.id, updatedData);

          Object.assign(model, savedModel || updatedData);

          isEditing = false;
          tr.classList.remove('admin-row--editing');
          renderDataCells();
          renderActionsCell();
        } catch (err) {
          console.error('Failed to save model:', err);
          alert('Error occurred while saving the model');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save';
        }
      });

      const cancelBtn = createActionButton('Cancel', 'btn  btn__secondary btn--width-full btn--height-xs btn--secondary', () => {
        isEditing = false;
        tr.classList.remove('admin-row--editing');
        renderDataCells();
        renderActionsCell();
      });

      actionsTd.append(saveBtn, cancelBtn);
      return;
    }

    const editBtn = createActionButton('Edit Model', 'btn btn__secondary btn--width-full btn--height-xs btn--edit', () => {
      isEditing = true;
      tr.classList.add('admin-row--editing');
      renderDataCells();
      renderActionsCell();
      titleInput?.focus();
    });

    const deleteBtn = createActionButton('Delete Model', 'btn btn__secondary btn--width-full btn--height-xs btn--delete', () =>
      onDeleteModel(model, tr, variantsRow, addVariantRow)
    );

    toggleBtn = createActionButton(
      variantsRow ? 'Close Variants' : '+ Show Variants',
      'btn btn__secondary btn--width-full btn--height-xs btn--mini-accent',
      () => {
        if (variantsRow) {
          closeVariantsSubRow();
        } else {
          openVariantsSubRow();
        }
      }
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
          onCreateVariant: handleCreateVariant,
          onCreated: (createdVariant) => {
            if (!Array.isArray(model.variants)) {
              model.variants = [];
            }
            model.variants.push(createdVariant);
            addVariantRow?.remove();
            addVariantRow = null;
          },
          onClose: () => {
            addVariantRow?.remove();
            addVariantRow = null;
          },
        });

        tr.after(addVariantRow);
        addVariantRow.focusSku?.();
      }
    );

    actionsTd.append(editBtn, deleteBtn, toggleBtn, addVariantBtn);
  }

  renderDataCells();
  renderActionsCell();

  tr.append(imgTd, titleTd, descTd, catTd, actionsTd);
  return tr;
}


function addModelRow() {
  const tbody = document.getElementById('adminAddProductsTbody');
  if (!tbody) return;

  const existingRow = tbody.querySelector('[data-new-model-row="true"]');
  if (existingRow) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    mainImageFile = null;
    existingRow.remove();
    return;
  }

  const tr = document.createElement('div');
  tr.className = 'admin-table__row admin-table__row--model';
  tr.dataset.newModelRow = 'true';

  const imgTd = document.createElement('td');
  imgTd.className = 'admin-table__th';

  const titleTd = document.createElement('td');
  titleTd.className = 'admin-table__th';

  const descTd = document.createElement('td');
  descTd.className = 'admin-table__th admin-table__muted';

  const catTd = document.createElement('td');
  catTd.className = 'admin-table__th';

  const actionsTd = document.createElement('td');
  actionsTd.className = 'admin-table__th admin-table__actions';

  let titleInput = null;
  let brandInput = null;
  let descInput = null;
  let catInput = null;
  let imageInput = null;

  function cleanupRow() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    mainImageFile = null;
    tr.remove();
  }

  function renderImageCell() {
    imgTd.replaceChildren();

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

    imageInput = imageEditor.input;
    imgTd.append(imageEditor.wrapper);
  }

  function renderDataCells() {
    renderImageCell();
    titleTd.replaceChildren();
    descTd.replaceChildren();
    catTd.replaceChildren();

    titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'admin-input';
    titleInput.placeholder = 'Title';
    titleInput.value = '';

    brandInput = document.createElement('input');
    brandInput.type = 'text';
    brandInput.className = 'admin-input';
    brandInput.placeholder = 'Brand';
    brandInput.value = '';

    titleTd.append(titleInput, brandInput);

    descInput = document.createElement('textarea');
    descInput.className = 'admin-input admin-textarea';
    descInput.rows = 8;
    descInput.placeholder = 'Description';
    descInput.value = '';
    descTd.append(descInput);

    catInput = document.createElement('input');
    catInput.type = 'text';
    catInput.className = 'admin-input';
    catInput.placeholder = 'Category';
    catInput.value = '';
    catTd.append(catInput);
  }


  function renderActionsCell() {
    actionsTd.replaceChildren();

    const saveBtn = createActionButton(
      'Save',
      'btn  btn__primary btn--width-full btn--height-xs btn--primary',
      async () => {
        const newModelData = {
          title: titleInput.value.trim(),
          brand: brandInput.value.trim(),
          description: descInput.value.trim(),
          category: catInput.value.trim(),
          ...(mainImageFile ? { imageFile: mainImageFile } : {}),
        };

        if (!newModelData.title) {
          alert('Model title cannot be empty');
          titleInput.focus();
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
          console.log('New model data:', newModelData);
          const createdModel = await createModelOnServer(newModelData);

          if (createdModel && typeof createdModel === 'object') {
            allModels.unshift(createdModel);
            renderCatalogPage(allModels);
          }

          cleanupRow();
        } catch (err) {
          console.error('Failed to create model:', err);
          alert(err?.message || 'Error occurred while creating the model');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save';
        }
      });

    const cancelBtn = createActionButton(
      'Cancel',
      'btn btn__secondary btn--width-full btn--height-xs btn--secondary',
      () => {
        cleanupRow();
      }
    );

    actionsTd.append(saveBtn, cancelBtn);

  }

  renderDataCells();
  renderActionsCell();

  tr.append(imgTd, titleTd, descTd, catTd, actionsTd);
  tbody.append(tr);
  titleInput?.focus();
}


async function onDeleteModel(model, tr, variantsRow, addVariantRow) {
  const modelTitle = model.title || model.id;
  const confirmed = window.confirm(
    `Delete model "${modelTitle}" and all its variants?`
  );
  if (!confirmed) return;

  const deleteBtn = tr?.querySelector('.btn--delete');
  if (deleteBtn) {
    deleteBtn.disabled = true;
    deleteBtn.textContent = 'Deleting...';
  }

  try {
    await deleteModelOnServer(model.id);

    allModels = allModels.filter(
      (item) => item !== model && String(item.id) !== String(model.id)
    );

    variantsRow?.remove();
    addVariantRow?.remove();
    tr?.remove();

    if (allModels.length === 0) {
      renderCatalogPage(allModels);
    }
  } catch (err) {
    console.error('Failed to delete model:', err);
    alert('Error occurred while deleting the model');
    if (deleteBtn) {
      deleteBtn.disabled = false;
      deleteBtn.textContent = 'Delete Model';
    }
  }
}
