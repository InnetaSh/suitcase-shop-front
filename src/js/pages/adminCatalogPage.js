import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';
import { restoreAuthOnStart } from '../state/authManager.js';
import { showToast } from '../utils/toast.js';
import { setFieldError } from '../utils/fieldError.js';
import { confirmAction } from '../utils/confirmAction.js';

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

let searchQuery = '';
let sortValue = 'default';

const PLACEHOLDER_IMAGE = '/assets/images/placeholder-suitcase.avif';

document.addEventListener('DOMContentLoaded', async () => {
  const allowed = await guardAdminAccess();
  if (!allowed) return;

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
    currentProducts = [...allModels];
    renderCatalogPage(currentProducts);

    initCustomSelect(
      'select-sorting',
      filtersData.sortingModels,
      'Choose sorting',
      (selectedValue) => {
        const selectEl = document.getElementById('select-sorting');
        sortValue = selectedValue || selectEl?.dataset?.value || selectEl?.value || 'default';
        applySorting();
      },
      true
    );

    const addModelButton = createActionButton(
      '+ Add Model',
      'btn btn__primary btn--height-xs',
      () => addModelRow()
    );
    const addBtn = document.getElementById('addModelBtn');
    addBtn?.append(addModelButton);

    initProductSearch();
  } catch (error) {
    console.error('Error loading catalog data or filters:', error);
    showToast('Failed to load catalog.', 'error');
  }
});

async function guardAdminAccess() {
  try {
    const user = await restoreAuthOnStart();
    const roles = Array.isArray(user?.roles)
      ? user.roles.map((r) => String(r).toUpperCase())
      : [String(user?.role || '').toUpperCase()];
    const isAdmin = Boolean(user) && roles.includes('ADMIN');

    if (!isAdmin) {
      window.location.replace('/index.html');
      return false;
    }

    return true;
  } catch (err) {
    console.error('Admin access check failed:', err);
    window.location.replace('/index.html');
    return false;
  }
}

function initProductSearch() {
  const searchInput = document.querySelector('.form__search-input');
  const searchBtn = document.querySelector('.form__search-btn');

  if (!searchInput || !searchBtn) return;

  function applySearch() {
    searchQuery = searchInput.value.trim();
    applyFilters();
  }

  searchBtn.addEventListener('click', applySearch);

  searchInput.addEventListener('input', () => {
    if (!searchInput.value.trim()) {
      searchQuery = '';
      applyFilters();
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
  const query = searchQuery.trim().toLowerCase();

  const filtered = query
    ? allModels.filter((product) => {
      const title = (product.title || product.name || '').toLowerCase();
      const brand = (product.brand || '').toLowerCase();
      const category = (product.category || '').toLowerCase();
      return (
        title.includes(query) ||
        brand.includes(query) ||
        category.includes(query)
      );
    })
    : [...allModels];

  currentProducts = sortModels(filtered, sortValue);
  renderCatalogPage(currentProducts);
}

function sortModels(list, mode) {
  const copy = [...list];
  switch (mode) {
    case 'title-asc':
      return copy.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    case 'title-desc':
      return copy.sort((a, b) => (b.title || '').localeCompare(a.title || ''));
    case 'brand-asc':
      return copy.sort((a, b) => (a.brand || '').localeCompare(b.brand || ''));
    case 'default':
    default:
      return copy;
  }
}

function renderCatalogPage(models = currentProducts) {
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

function validateModelFields(titleInput, brandInput, data) {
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

function createModelRow(model) {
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
        badge.className = 'admin-table__product-card__badge admin-table__product-card__badge--sale';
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
          mainImgEl.src = PLACEHOLDER_IMAGE;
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
      onUpdateVariant: handleUpdateVariant,
      onDeleteVariant: handleDeleteVariant,
    });

    const anchorRow = addVariantRow || tr;
    anchorRow.after(variantsRow);
    syncVariantsToggleButton();
    tr.classList.add('admin-row--expanded');
    return variantsRow;
  }

  function closeVariantsSubRow() {
    if (!variantsRow) return;

    if (variantsRow.hasDirtyVariants?.()) {
      showToast('Some variants have unsaved changes.', 'warning');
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
            const savedModel = await updateModelOnServer(model.id, updatedData);
            Object.assign(model, savedModel || updatedData);

            isEditing = false;
            resetImageEditorState();
            tr.classList.remove('admin-row--editing');
            renderDataCells();
            renderActionsCell();
          } catch (err) {
            console.error('Failed to save model:', err);
            showToast(err?.message || 'Error occurred while saving the model.', 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save';
          }
        }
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
        }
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
      }
    );

    const deleteBtn = createActionButton(
      'Delete Model',
      'btn btn__secondary btn--width-full btn--height-xs btn--delete',
      () => onDeleteModel(model, tr, variantsRow, addVariantRow)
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
            addVariantRow?.destroy?.();
            addVariantRow?.remove();
            addVariantRow = null;
          },
          onClose: () => {
            addVariantRow?.destroy?.();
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

  let mainImageFile = null;
  let previewUrl = null;
  let imageEditorInstance = null;

  function revokePreviewUrl() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  function cleanupRow(rowEl) {
    imageEditorInstance?.destroy?.();
    imageEditorInstance = null;
    revokePreviewUrl();
    mainImageFile = null;
    rowEl?.remove();
  }

  const existingRow = tbody.querySelector('[data-new-model-row="true"]');
  if (existingRow) {
    existingRow._cleanup?.();
    return;
  }

  const tr = document.createElement('div');
  tr.className = 'admin-table__row admin-table__row--model';
  tr.dataset.newModelRow = 'true';
  tr._cleanup = () => cleanupRow(tr);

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

  function renderImageCell() {
    imageEditorInstance?.destroy?.();
    imageEditorInstance = null;
    imgTd.replaceChildren();

    const imageEditor = createVariantImageEditor({
      initialSrc: '',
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

    titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'admin-input';
    titleInput.placeholder = 'Title';
    titleInput.value = '';
    titleInput.addEventListener('input', () => {
      if (titleInput.value.trim()) {
        setFieldError(titleInput, '');
      }
    });

    brandInput = document.createElement('input');
    brandInput.type = 'text';
    brandInput.className = 'admin-input';
    brandInput.placeholder = 'Brand';
    brandInput.value = '';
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
      'btn btn__primary btn--width-full btn--height-xs btn--primary',
      async () => {
        const newModelData = {
          title: titleInput.value.trim(),
          brand: brandInput.value.trim(),
          description: descInput.value.trim(),
          category: catInput.value.trim(),
          ...(mainImageFile ? { imageFile: mainImageFile } : {}),
        };

        if (!validateModelFields(titleInput, brandInput, newModelData)) {
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
          const createdModel = await createModelOnServer(newModelData);

          if (createdModel && typeof createdModel === 'object') {
            allModels.unshift(createdModel);
            applyFilters();
          }

          cleanupRow(tr);
        } catch (err) {
          console.error('Failed to create model:', err);
          showToast(err?.message || 'Error occurred while creating the model.', 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save';
        }
      }
    );

    const cancelBtn = createActionButton(
      'Cancel',
      'btn btn__secondary btn--width-full btn--height-xs btn--secondary',
      () => {
        cleanupRow(tr);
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
  if (tr?.dataset.isDeleting === 'true') return;
  if (tr) tr.dataset.isDeleting = 'true';

  const modelTitle = model.title || model.id;
  const confirmed = await confirmAction({
    title: 'Delete model',
    message: `Delete model "${modelTitle}" and all its variants?`,
    confirmText: 'Delete',
    cancelText: 'Cancel',
    danger: true,
  });

  if (!confirmed) {
    if (tr) delete tr.dataset.isDeleting;
    return;
  }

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
    currentProducts = currentProducts.filter(
      (item) => item !== model && String(item.id) !== String(model.id)
    );

    variantsRow?.galleryEditor?.destroy?.();
    variantsRow?.destroy?.();
    variantsRow?.remove();

    addVariantRow?.destroy?.();
    addVariantRow?.remove();
    tr?.remove();

    showToast('Model deleted.', 'success');

    if (allModels.length === 0) {
      renderCatalogPage(allModels);
    }
  } catch (err) {
    console.error('Failed to delete model:', err);
    showToast(err?.message || 'Error occurred while deleting the model.', 'error');
    if (tr) delete tr.dataset.isDeleting;
    if (deleteBtn) {
      deleteBtn.disabled = false;
      deleteBtn.textContent = 'Delete Model';
    }
  }
}