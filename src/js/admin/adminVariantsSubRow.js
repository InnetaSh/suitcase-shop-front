import { createVariantRow } from './adminVariantRow.js';

export function createVariantsSubRow(
  model,
  { onUpdateVariant, onDeleteVariant } = {}
) {
  const variants = Array.isArray(model.variants) ? model.variants : [];

  const tr = document.createElement('div');
  tr.className = 'admin-table__body';

  const td = document.createElement('div');
  td.className = 'admin-table__th';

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
    const th = document.createElement('div');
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