import { authFetch, getAuthToken } from '../state/authManager.js';
import { invalidateCatalogCache } from './productsService.js';

const API_URL = 'http://localhost:5000/api/suitcases';

async function handleResponse(response) {
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      result?.message || result?.error || `HTTP error ${response.status}`;
    throw new Error(message);
  }

  return result?.data ?? result;
}

function getAuthHeaders(extraHeaders = {}) {
  const token = getAuthToken();

  return {
    ...extraHeaders,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function buildRequestPayload(data) {
  const hasFile = data.imageFile instanceof File || data.file instanceof File;

  if (!hasFile) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    };
  }

  const formData = new FormData();
  const file = data.imageFile || data.file;
  formData.append('image', file);

  for (const [key, value] of Object.entries(data)) {
    if (key === 'imageFile' || key === 'file' || value === undefined) continue;

    if (value === null) {
      formData.append(key, '');
    } else if (Array.isArray(value) || typeof value === 'object') {
      formData.append(key, JSON.stringify(value));
    } else {
      formData.append(key, String(value));
    }
  }

  return {
    headers: {},
    body: formData,
  };
}

export async function createModelOnServer(newModelData) {
  const { headers, body } = buildRequestPayload({
    variants: [],
    ...newModelData,
  });

  const response = await authFetch(API_URL, {
    method: 'POST',
    credentials: 'include',
    headers: getAuthHeaders(headers),
    body,
  });

  const data = await handleResponse(response);
  invalidateCatalogCache();
  return data;
}

export async function updateModelOnServer(modelId, updatedData) {
  const { headers, body } = buildRequestPayload(updatedData);

  const response = await authFetch(`${API_URL}/${modelId}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: getAuthHeaders(headers),
    body,
  });

  const data = await handleResponse(response);
  invalidateCatalogCache();
  return data;
}

export async function deleteModelOnServer(modelId) {
  const response = await authFetch(`${API_URL}/${modelId}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: getAuthHeaders(),
  });

  const data = await handleResponse(response);
  invalidateCatalogCache();
  return data;
}

export async function handleCreateVariant(model, payload) {
  const { headers, body } = buildRequestPayload(payload);

  const response = await authFetch(`${API_URL}/${model.id}/variants`, {
    method: 'POST',
    credentials: 'include',
    headers: getAuthHeaders(headers),
    body,
  });

  const data = await handleResponse(response);
invalidateCatalogCache();
return data;
}

export async function handleUpdateVariant(model, variant, updatedPayload) {
  const { headers, body } = buildRequestPayload(updatedPayload);

  const response = await authFetch(
    `${API_URL}/${model.id}/variants/${variant.id}`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: getAuthHeaders(headers),
      body,
    }
  );

  const data = await handleResponse(response);
invalidateCatalogCache();
return data;
}

export async function handleDeleteVariant(model, variant) {
  const response = await authFetch(
    `${API_URL}/${model.id}/variants/${variant.id}`,
    {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders(),
    }
  );

 const data = await handleResponse(response);
invalidateCatalogCache();
return data;
}

export async function updateVariantGalleryOnServer(modelId, variantId, entries) {
  const formData = new FormData();
  const galleryPlan = [];
  let fileIndex = 0;

  for (const entry of entries) {
    if (entry.kind === 'existing') {
      galleryPlan.push({ type: 'url', value: entry.url });
    } else if (entry.kind === 'new' && entry.file) {
      formData.append('files', entry.file);
      galleryPlan.push({ type: 'file', index: fileIndex });
      fileIndex += 1;
    }
  }

  formData.append('galleryPlan', JSON.stringify(galleryPlan));

  const response = await authFetch(
    `${API_URL}/${modelId}/variants/${variantId}/gallery`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: formData,
    }
  );

  const data = await handleResponse(response);
invalidateCatalogCache();
return data;
}