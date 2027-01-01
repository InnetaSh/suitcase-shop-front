import { requestJson } from './httpClient.js';

export async function createOrder(newOrderData) {
  return requestJson(
    '/orders',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrderData),
    },
    { auth: true }
  );
}

export async function fetchMyOrders() {
  return requestJson('/orders/my', {}, { auth: true });
}

export async function fetchOrderById(orderId) {
  return requestJson(`/orders/${orderId}`, {}, { auth: true });
}

export async function updateOrder(orderId, updateData) {
  return requestJson(
    `/orders/${orderId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData),
    },
    { auth: true }
  );
}

export async function payOrder(orderId) {
  return requestJson(
    `/orders/${orderId}/pay`,
    {
      method: 'PATCH',
    },
    { auth: true }
  );
}

export async function cancelOrder(orderId) {
  return requestJson(`/orders/${orderId}/cancel`, { method: 'PATCH' }, { auth: true });
}