import { createActionButton } from '../ui/createActionButton.js';
import { updateVariantGalleryOnServer } from '../api/adminCatalogApi.js';
import {showToast} from '../utils/toast.js';

function buildInitialEntries(variant) {
  const urls = Array.isArray(variant?.gallery) ? variant.gallery : [];
  return urls.map((url, idx) => ({
    id: `existing-${variant.id ?? 'v'}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'existing',
    url,
  }));
}

function moveEntry(entries, fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= entries.length ||
    toIndex >= entries.length ||
    fromIndex === toIndex
  ) {
    return entries;
  }

  const copy = [...entries];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function createVariantGalleryEditor(model, variant, { onGalleryUpdated } = {}) {
  let entries = buildInitialEntries(variant);
  let draggedIndex = null;

  const container = document.createElement('div');
  container.className = 'variant-gallery-editor';

  const header = document.createElement('div');
  header.className = 'variant-gallery-editor__header';

  const title = document.createElement('span');
  title.className = 'variant-gallery-editor__title';
  title.textContent = 'Edit gallery (drag and drop cards to change the order):';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.multiple = true;
  fileInput.hidden = true;


const btnContainer = document.createElement('div');
  btnContainer.className = 'admin-table__actions';
  const addFilesBtn = createActionButton('+ Add Photos', 'btn btn__secondary btn--width-sm btn--height-xs', () => {
    fileInput.click();
  });

  const saveGalleryBtn = createActionButton(
    'Save Gallery',
    'btn btn__secondary btn--width-sm btn--height-xs',
    async () => {
      saveGalleryBtn.disabled = true;
      saveGalleryBtn.textContent = 'Saving...';

      try {
        const result = await updateVariantGalleryOnServer(model.id, variant.id, entries);

        const nextUrls = Array.isArray(result?.gallery)
          ? result.gallery
          : entries.map((e) => (e.kind === 'existing' ? e.url : e.previewUrl)).filter(Boolean);

        entries.forEach((item) => {
          if (item.kind === 'new' && item.previewUrl) {
            URL.revokeObjectURL(item.previewUrl);
          }
        });

        variant.gallery = nextUrls;
        entries = buildInitialEntries(variant);
        onGalleryUpdated?.(variant.gallery);
        renderCards();
      } catch (err) {
        console.error('Failed to update gallery:', err);
        showToast(err?.message || 'Error occurred while saving the gallery.', 'error');
      } finally {
        saveGalleryBtn.disabled = false;
        saveGalleryBtn.textContent = 'Save Gallery';
      }
    }
  );

  btnContainer.append(addFilesBtn, saveGalleryBtn);

  fileInput.addEventListener('change', () => {
    const selectedFiles = Array.from(fileInput.files || []);
    if (selectedFiles.length === 0) return;

    const newItems = selectedFiles.map((file) => ({
      id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'new',
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    entries = [...entries, ...newItems];
    fileInput.value = '';
    renderCards();
  });

  header.append(title);

  const list = document.createElement('div');
  list.className = 'variant-gallery-editor__list';

  function renderCards() {
    list.replaceChildren();

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'variant-gallery-editor__empty';
      empty.textContent = 'Photos not found';
      list.append(empty);
      return;
    }

    entries.forEach((entry, index) => {
      const card = document.createElement('div');
      card.className = 'variant-gallery-card';
      card.draggable = true;
      card.dataset.id = entry.id;

      card.addEventListener('dragstart', (event) => {
        draggedIndex = index;
        card.classList.add('is-dragging');
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', String(index));
        }
      });

      card.addEventListener('dragover', (event) => {
        event.preventDefault();
        if (event.dataTransfer) {
          event.dataTransfer.dropEffect = 'move';
        }
        card.classList.add('is-drag-over');
      });

      card.addEventListener('dragleave', () => {
        card.classList.remove('is-drag-over');
      });

      card.addEventListener('drop', (event) => {
        event.preventDefault();
        card.classList.remove('is-drag-over');

        const sourceIndex =
          draggedIndex != null
            ? draggedIndex
            : Number(event.dataTransfer?.getData('text/plain'));

        if (!Number.isNaN(sourceIndex) && sourceIndex !== index) {
          entries = moveEntry(entries, sourceIndex, index);
          renderCards();
        }
        draggedIndex = null;
      });

      card.addEventListener('dragend', () => {
        draggedIndex = null;
        card.classList.remove('is-dragging');
        list.querySelectorAll('.is-drag-over').forEach((el) => {
          el.classList.remove('is-drag-over');
        });
      });

      const img = document.createElement('img');
      img.className = 'variant-gallery-card__img';
      img.src = entry.kind === 'existing' ? entry.url : entry.previewUrl;
      img.alt = entry.kind === 'existing' ? 'Variant Photo' : entry.file.name;

      const badge = document.createElement('span');
      badge.className = 'variant-gallery-card__badge';
      badge.textContent = `#${index + 1}${entry.kind === 'new' ? ' · new' : ''}`;

      const removeBtn = createActionButton('×', 'variant-gallery-card__remove', () => {
        if (entry.kind === 'new' && entry.previewUrl) {
          URL.revokeObjectURL(entry.previewUrl);
        }
        entries = entries.filter((item) => item.id !== entry.id);
        renderCards();
      });

      card.append(img, badge, removeBtn);
      list.append(card);
    });
  }

  renderCards();
  container.append(header, list, btnContainer, fileInput);

  container.destroy = () => {
    entries.forEach((item) => {
      if (item.kind === 'new' && item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    });
  };

  return container;
}