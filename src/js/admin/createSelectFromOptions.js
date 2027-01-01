
export function createSelectFromOptions(options, currentValue = '', placeholder = '') {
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