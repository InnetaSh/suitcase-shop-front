import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';
import { restoreAuthOnStart, isAdminUser } from '../state/authManager.js';
import { showToast } from '../utils/toast.js';
import { groupVariantsToModels } from '../utils/flattenVariantsToCards.js';
import { confirmAction } from '../utils/confirmAction.js';

import { getModelsFull } from '../api/productsService.js';
import { initCustomSelect } from '../state/selectManager.js';
import { filtersData } from '../data/filtersData.js';

import {
  createModelOnServer,
  updateModelOnServer,
  deleteModelOnServer,
  handleCreateVariant,
  handleUpdateVariant,
  handleDeleteVariant,
} from '../api/adminCatalogApi.js';
import { createActionButton } from '../ui/createActionButton.js';

import { createModelRow } from '../admin/adminModelRow.js';
import { createNewModelRow } from '../admin/adminNewModelRow.js';

let allModels = [];
let currentProducts = [];

let searchQuery = '';
let sortValue = 'default';

document.addEventListener('DOMContentLoaded', async () => {
  const allowed = await guardAdminAccess();
  if (!allowed) return;

  try {
    await loadLayout();
    initHeader();

    const raw = await getModelsFull();
    const items = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.models)
        ? raw.models
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
    allModels = groupVariantsToModels(items);
    currentProducts = [...allModels];

    console.log('Loaded models list:', currentProducts);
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
    if (!user || !isAdminUser(user)) {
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

  tbody.querySelectorAll('.admin-table__row--model').forEach((row) => row.destroy?.());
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

  const rows = models.map((model) =>
    createModelRow(model, {
      onUpdateModel: updateModelOnServer,
      onDeleteModel: handleDeleteModel,
      onCreateVariant: handleCreateVariant,
      onUpdateVariant: handleUpdateVariant,
      onDeleteVariant: handleDeleteVariant,
      onShowToast: showToast,
    })
  );
  tbody.append(...rows);
}

function addModelRow() {
  const tbody = document.getElementById('adminAddProductsTbody');
  if (!tbody) return;

  const existingRow = tbody.querySelector('[data-new-model-row="true"]');
  if (existingRow) {
    existingRow._cleanup?.();
    return;
  }

  const row = createNewModelRow({
    onCreateModel: createModelOnServer,
    onShowToast: showToast,
    onCreated: (createdModel) => {
      if (createdModel && typeof createdModel === 'object') {
        allModels.unshift(createdModel);
        applyFilters();
      }
    },
  });

  tbody.append(row);
  row.focusTitle?.();
}

async function handleDeleteModel(model, tr, { cleanupSubRows } = {}) {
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

    cleanupSubRows?.();
    tr?.destroy?.();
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

