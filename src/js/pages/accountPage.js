import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';
import { restoreAuthOnStart, openLoginModal } from '../state/authManager.js';
import { createProfileSummaryCard } from '../ui/createProfileCard.js';
import { createMyOrderCard } from '../ui/createMyOrderCard.js';
import { initOrderCardEvents, initProfileCardEvents } from '../events/initOrderCardEvents.js';
import {
    getCurrentUserProfile,
    getMyOrders,
    updateUserProfile,
    updateOrderContact,
} from '../api/accountApi.js';
import { payOrder, cancelOrder } from '../api/orderApi.js';
import { showToast } from '../utils/toast.js';

const ACCOUNT_TAB_STORAGE_KEY = 'account_active_tab';
const ALLOWED_TABS = new Set(['profile', 'orders']);

function readSavedTab() {
    try {
        const saved = sessionStorage.getItem(ACCOUNT_TAB_STORAGE_KEY);
        return ALLOWED_TABS.has(saved) ? saved : 'profile';
    } catch {
        return 'profile';
    }
}

function saveActiveTab(tab) {
    if (!ALLOWED_TABS.has(tab)) return;
    try {
        sessionStorage.setItem(ACCOUNT_TAB_STORAGE_KEY, tab);
    } catch {
        // Ignore storage errors (private mode, quota exceeded, etc.)
    }
}

export function initAccountPage({
    root,
    user,
    orders,
    updateProfileOnServer = updateUserProfile,
    updateOrderContactOnServer = updateOrderContact,
}) {
    const state = {
        activeTab: readSavedTab(),
        selectedOrderId: orders?.[0]?.id != null ? String(orders[0].id) : null,
        user: { ...user },
        orders: Array.isArray(orders) ? [...orders] : [],
    };

    const summaryEl = root.querySelector('[data-profile-summary]');
    const editorEl = root.querySelector('[data-account-editor]');

    const renderSidebar = () => {
        root.querySelectorAll('[data-account-tab]').forEach((btn) => {
            btn.classList.toggle('btn__secondary--active', btn.dataset.accountTab === state.activeTab);
        });
    };

    const setActiveTab = (nextTab) => {
        if (!ALLOWED_TABS.has(nextTab)) return;
        state.activeTab = nextTab;
        saveActiveTab(nextTab);
        render();
    };

    initOrderCardEvents(root, {
        onSave: async ({ orderId, shippingAddress, phone }) => {
            const currentOrder = state.orders.find((o) => String(o.id) === String(orderId));
            if (!currentOrder) return;

            const payload = {};
            if (shippingAddress !== '' && shippingAddress !== (currentOrder.shippingAddress ?? '')) {
                payload.shippingAddress = shippingAddress;
            }
            if (phone !== '' && phone !== (currentOrder.phone ?? '')) {
                payload.phone = phone;
            }

            if (Object.keys(payload).length === 0) {
                showToast('No changes to save.', 'info');
                return {
                    shippingAddress: currentOrder.shippingAddress ?? '',
                    phone: currentOrder.phone ?? '',
                };
            }

            try {
                const updated = await updateOrderContactOnServer(orderId, payload);
                const mergedOrder = { ...currentOrder, ...(updated || {}), ...payload };
                state.orders = state.orders.map((o) =>
                    String(o.id) === String(orderId) ? mergedOrder : o
                );

                showToast('Order contact updated.', 'success');
                return {
                    shippingAddress: mergedOrder.shippingAddress ?? '',
                    phone: mergedOrder.phone ?? '',
                };
            } catch (err) {
                showToast(err?.message || 'Failed to update order.', 'error');
                throw err;
            }
        },
        onPay: async ({ orderId }) => {
            const currentOrder = state.orders.find((o) => String(o.id) === String(orderId));
            if (!currentOrder) return;

            try {
                const response = await payOrder(orderId);
                const updatedOrder = response?.data ?? response ?? {};
                const mergedOrder = {
                    ...currentOrder,
                    ...updatedOrder,
                    status: updatedOrder.status ?? 'PAID',
                };

                state.orders = state.orders.map((o) =>
                    String(o.id) === String(orderId) ? mergedOrder : o
                );
                render();

                showToast('Order payment processed.', 'success');
                return mergedOrder;
            } catch (err) {
                showToast(err?.message || 'Failed to process order payment.', 'error');
                throw err;
            }
        },
        onDelete: async ({ orderId }) => {
            const currentOrder = state.orders.find((o) => String(o.id) === String(orderId));
            if (!currentOrder) return;

            try {
                const response = await cancelOrder(orderId);
                const updatedOrder = response?.data ?? response ?? {};
                const mergedOrder = {
                    ...currentOrder,
                    ...updatedOrder,
                    status: updatedOrder.status ?? 'DELETED',
                };

                state.orders = state.orders.map((o) =>
                    String(o.id) === String(orderId) ? mergedOrder : o
                );
                render();

                showToast('Order canceled.', 'success');
                return mergedOrder;
            } catch (err) {
                showToast(err?.message || 'Failed to cancel order.', 'error');
                throw err;
            }
        },
    });

    initProfileCardEvents(root, {
        onSave: async ({ fullName, email, shippingAddress, phone }) => {
            const baseUser = state.user;
            const currentFullName = baseUser.fullName ?? baseUser.name ?? '';
            const payload = {};

            if (fullName !== '' && fullName !== currentFullName) {
                payload.fullName = fullName;
            }
            if (email !== '' && email !== (baseUser.email ?? '')) {
                payload.email = email;
            }
            if (shippingAddress !== '' && shippingAddress !== (baseUser.shippingAddress ?? '')) {
                payload.shippingAddress = shippingAddress;
            }
            if (phone !== '' && phone !== (baseUser.phone ?? '')) {
                payload.phone = phone;
            }

            if (Object.keys(payload).length === 0) {
                showToast('No changes to save.', 'info');
                return {
                    fullName: currentFullName,
                    email: baseUser.email ?? '',
                    shippingAddress: baseUser.shippingAddress ?? '',
                    phone: baseUser.phone ?? '',
                };
            }

            try {
                const updatedUser = await updateProfileOnServer(payload);
                const mergedUser = { ...state.user, ...(updatedUser || {}), ...payload };
                state.user = mergedUser;

                showToast('User contact updated.', 'success');
                return {
                    fullName: mergedUser.fullName ?? mergedUser.name ?? '',
                    email: mergedUser.email ?? '',
                    shippingAddress: mergedUser.shippingAddress ?? '',
                    phone: mergedUser.phone ?? '',
                };
            } catch (err) {
                showToast(err?.message || 'Failed to update profile.', 'error');
                throw err;
            }
        },
    });

    const renderEditor = () => {
        if (state.activeTab === 'profile') {
            summaryEl.innerHTML = 'Personal details';
            editorEl.innerHTML = createProfileSummaryCard(state.user, state.orders);
            return;
        }
        console.log("Current order:", state.orders);
        summaryEl.innerHTML = 'My orders';
        editorEl.innerHTML = state.orders.length
            ? state.orders
                .map((o) => createMyOrderCard(o, o.status === 'PENDING'))
                .join('')
            : '<p class="account-empty">No orders yet.</p>';
    };

    const render = () => {
        renderSidebar();
        renderEditor();
    };

    root.addEventListener('click', (event) => {
        const itemToggle = event.target.closest('[data-order-item-toggle]');
        if (itemToggle) {
            const detailsEl = root.querySelector(`#${CSS.escape(itemToggle.dataset.orderItemToggle)}`);
            if (!detailsEl) return;
            const willShow = detailsEl.classList.contains('visually-hidden');
            detailsEl.classList.toggle('visually-hidden', !willShow);
            itemToggle.setAttribute('aria-expanded', String(willShow));
            return;
        }

        const tabBtn = event.target.closest('[data-account-tab]');
        if (tabBtn) {
            setActiveTab(tabBtn.dataset.accountTab);
            return;
        }

        if (event.target.closest('[data-edit-profile]')) {
            setActiveTab('profile');
            return;
        }

        const orderTrigger = event.target.closest('[data-select-order], [data-edit-order]');
        if (orderTrigger) {
            state.selectedOrderId = String(
                orderTrigger.dataset.selectOrder || orderTrigger.dataset.editOrder
            );
            setActiveTab('orders');
        }
    });

    editorEl.addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.target;
        const submitBtn = form.querySelector('button[type="submit"]');
        if (!submitBtn) return;

        submitBtn.disabled = true;

        try {
            if (form.matches('[data-profile-form]')) {
                const payload = {
                    fullName: form.fullName.value.trim(),
                    email: form.email.value.trim(),
                };
                const updated = await updateProfileOnServer(payload);
                state.user = { ...state.user, ...(updated || {}), ...payload };
                render();
                showToast('Profile updated.', 'success');
            } else if (form.matches('[data-order-form]')) {
                const orderId = form.dataset.orderId;
                const payload = {
                    shippingAddress: form.shippingAddress.value.trim(),
                    phone: form.phone.value.trim(),
                };
                if (!payload.shippingAddress || !payload.phone) {
                    showToast('Shipping address and phone are required.', 'error');
                    return;
                }
                const updated = await updateOrderContactOnServer(orderId, payload);
                state.orders = state.orders.map((o) =>
                    String(o.id) === String(orderId) ? { ...o, ...(updated || {}), ...payload } : o
                );
                render();
                showToast('Order contact updated.', 'success');
            }
        } catch (err) {
            showToast(err?.message || 'Save failed.', 'error');
        } finally {
            submitBtn.disabled = false;
        }
    });

    render();
}

export async function mountAccountPage() {
    await loadLayout();
    initHeader();

    const root = document.querySelector('[data-account-page]');
    if (!root) return;

    const restoredUser = await restoreAuthOnStart();
    if (!restoredUser) {
        openLoginModal?.();
        return;
    }

    try {
        const [user, orders] = await Promise.all([
            getCurrentUserProfile().catch(() => restoredUser),
            getMyOrders(),
        ]);

        initAccountPage({
            root,
            user: user || restoredUser,
            orders,
            updateProfileOnServer: updateUserProfile,
            updateOrderContactOnServer: updateOrderContact,
        });
    } catch (err) {
        console.error('Failed to initialize account page:', err);
        showToast(err?.message || 'Failed to load account data.', 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('[data-account-page]')) {
        mountAccountPage();
    }
});