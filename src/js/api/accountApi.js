import { authFetch } from '../state/authManager.js';

async function parseResponse(response) {
    const text = await response.text();
    let payload = null;

    if (text) {
        try {
            payload = JSON.parse(text);
        } catch {
            payload = null;
        }
    }

    if (!response.ok) {
        const message =
            payload?.message ||
            payload?.error ||
            `Request failed with status ${response.status}`;
        const error = new Error(message);
        error.status = response.status;
        error.payload = payload;
        throw error;
    }

    return payload;
}

export async function getCurrentUserProfile() {
    const response = await authFetch('/auth/me', { method: 'GET' });
    const json = await parseResponse(response);
    return json?.data?.user ?? json?.user ?? json;
}

export async function updateUserProfile(payload) {
    const response = await authFetch('/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const json = await parseResponse(response);
    return json?.data?.user ?? json?.user ?? json;
}

export async function getMyOrders() {
    const response = await authFetch('/orders/my', { method: 'GET' });
    const json = await parseResponse(response);
    const data = json?.data ?? json;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.orders)) return data.orders;
    return [];
}

export async function updateOrderContact(orderId, payload) {
    const encodedId = encodeURIComponent(String(orderId));
    const response = await authFetch(`/orders/${encodedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            shippingAddress: payload.shippingAddress,
            phone: payload.phone,
        }),
    });
    const json = await parseResponse(response);
    console.log("update:", json?.data);
    return json?.data?.order ?? json?.data ?? json?.order ?? json;
}