import { authFetch } from '../state/authManager.js';

const API_URL = 'http://localhost:5000/api/orders';

export async function createOrder(newOrderData) {
  const response = await authFetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(newOrderData),
  });

  return await handleResponse(response);
}

export async function fetchMyOrders() {
  const response = await authFetch(`${API_URL}/my`);
  return await handleResponse(response);
}

export async function fetchOrderById(orderId) {
  const response = await authFetch(`${API_URL}/${orderId}`);
  return await handleResponse(response);
}

export async function updateOrder(orderId, updateData) {
  const response = await authFetch(`${API_URL}/${orderId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updateData),
  });

  return await handleResponse(response);
}

export async function cancelOrder(orderId) {
  const response = await authFetch(`${API_URL}/${orderId}/cancel`, {
    method: 'PATCH',
  });

  return await handleResponse(response);
}

async function handleResponse(response) {
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      result?.message || result?.error || `HTTP error ${response.status}`;
    throw new Error(message);
  }

  return result?.data ?? result;
}