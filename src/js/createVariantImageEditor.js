export function createVariantImageEditor({
  initialSrc = '',
  onFileChange,
  onPreviewUrlChange,
} = {}) {
  const wrapper = document.createElement('div');
  wrapper.className = 'variant-main-image-editor';

  const previewImg = document.createElement('img');
  previewImg.className = 'variant-main-image variant-main-image--preview';
  previewImg.src = initialSrc || '';
  previewImg.alt = 'Preview';
  previewImg.style.display = initialSrc ? '' : 'none';

  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.className = 'admin-input admin-input--sm';

  let localPreviewUrl = null;

  input.addEventListener('change', () => {
    const file = input.files?.[0] || null;

    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      localPreviewUrl = null;
    }

    if (file) {
      localPreviewUrl = URL.createObjectURL(file);
      previewImg.src = localPreviewUrl;
      previewImg.style.display = '';
    } else {
      previewImg.src = initialSrc || '';
      previewImg.style.display = initialSrc ? '' : 'none';
    }

    onFileChange?.(file);
    onPreviewUrlChange?.(localPreviewUrl);
  });

  wrapper.append(previewImg, input);

  return { wrapper, input, previewImg };
}