import { renderOrderContact } from '../ui/renderOrderContact.js';
import { renderProfileContact } from '../ui/createProfileCard.js';

import { confirmAction } from '../utils/confirmAction.js';

const boundRoots = new WeakSet();
const boundProfileRoots = new WeakSet();

export function initOrderCardEvents(root = document, { onSave, onPay, onDelete } = {}) {
    if (boundRoots.has(root)) {
        return () => { };
    }

    const controller = new AbortController();
    boundRoots.add(root);

    root.addEventListener(
        'click',
        async (event) => {
            const card = event.target.closest('.my-order-card');
            if (!card || !root.contains(card)) return;

            const orderId = card.dataset.orderId;
            const showBtn = card.querySelector('[data-order-show-btns]');
            const editBtn = card.querySelector('[data-order-edit]');
            const payBtn = card.querySelector('[data-order-pay]');
            const editActions = card.querySelector('[data-order-edit-actions]');
            const actionsBtnContainer = card.querySelector('[data-order-btn-container]');

            const switchContact = (editing, address, phone) => {
                const contactEl = card.querySelector('[data-order-contact]');
                if (contactEl) {
                    contactEl.outerHTML = renderOrderContact(orderId, address, phone, editing);
                }
            };

            if (event.target.closest('[data-order-show-btns]')) {
                const container = card.querySelector(`[data-order-btn-container="${orderId}"]`);
                if (container) {
                    container.classList.toggle('visually-hidden');
                }
                return;
            }

            if (event.target.closest('[data-order-edit]')) {
                const address = card.dataset.shippingAddress ?? '';
                const phone = card.dataset.phone ?? '';
                card.classList.add('is-editing');
                showBtn?.classList.add('visually-hidden');
                payBtn?.classList.add('visually-hidden');
                actionsBtnContainer?.classList.add('visually-hidden');
                editActions?.classList.remove('visually-hidden');
                switchContact(true, address, phone);
                return;
            }

            if (event.target.closest('[data-order-cancel]')) {
                const address = card.dataset.shippingAddress ?? '';
                const phone = card.dataset.phone ?? '';
                card.classList.remove('is-editing');
                editActions?.classList.add('visually-hidden');
                showBtn?.classList.remove('visually-hidden');
                payBtn?.classList.remove('visually-hidden');
                switchContact(false, address, phone);
                return;
            }

            if (event.target.closest('[data-order-save]')) {
                const addressInput = card.querySelector('[data-order-address-input]');
                const phoneInput = card.querySelector('[data-order-phone-input]');
                const nextAddress = addressInput
                    ? addressInput.value.trim()
                    : (card.dataset.shippingAddress ?? '');
                const nextPhone = phoneInput
                    ? phoneInput.value.trim()
                    : (card.dataset.phone ?? '');

                const saveBtn = card.querySelector('[data-order-save]');
                const cancelBtn = card.querySelector('[data-order-cancel]');
                if (saveBtn) saveBtn.disabled = true;
                if (cancelBtn) cancelBtn.disabled = true;

                try {
                    const saved = onSave
                        ? await onSave({
                            orderId,
                            shippingAddress: nextAddress,
                            phone: nextPhone,
                            card,
                        })
                        : { shippingAddress: nextAddress, phone: nextPhone };

                    const finalAddress = saved?.shippingAddress ?? nextAddress;
                    const finalPhone = saved?.phone ?? nextPhone;

                    card.dataset.shippingAddress = finalAddress;
                    card.dataset.phone = finalPhone;
                    card.classList.remove('is-editing');
                    editActions?.classList.add('visually-hidden');
                    editBtn?.classList.remove('visually-hidden');
                    payBtn?.classList.remove('visually-hidden');
                    switchContact(false, finalAddress, finalPhone);

                    card.dispatchEvent(
                        new CustomEvent('order:save', {
                            bubbles: true,
                            detail: {
                                orderId,
                                shippingAddress: finalAddress,
                                phone: finalPhone,
                            },
                        })
                    );
                } finally {
                    if (saveBtn) saveBtn.disabled = false;
                    if (cancelBtn) cancelBtn.disabled = false;
                }
            }

            if (event.target.closest('[data-order-pay]')) {
                const payButton = card.querySelector('[data-order-pay]');

                if (payBtn) payBtn.disabled = true;

                try {
                    const paid = onPay ? await onPay({ orderId, card }) : null;
                    const nextStatus = paid?.status ?? 'PAID';
                    const nextAddress = paid?.shippingAddress ?? card.dataset.shippingAddress ?? '';
                    const nextPhone = paid?.phone ?? card.dataset.phone ?? '';

                    card.dataset.status = nextStatus;
                    card.dataset.shippingAddress = nextAddress;
                    card.dataset.phone = nextPhone;

                    if (nextStatus === 'PAID') {
                        payButton?.classList.add('visually-hidden');
                        editBtn?.classList.add('visually-hidden');
                    }

                    card.dispatchEvent(
                        new CustomEvent('order:paid', {
                            bubbles: true,
                            detail: {
                                orderId,
                                status: nextStatus,
                            },
                        })
                    );
                } finally {
                    if (payButton && card.dataset.status !== 'PAID') {
                        payButton.disabled = false;
                    }
                }
                return;
            }
            if (event.target.closest('[data-order-delete]')) {
                const deleteButton = card.querySelector('[data-order-delete]');
                console.log('Delete button clicked for orderId:', orderId);

                if (deleteButton) deleteButton.disabled = true;

                try {
                    const confirmed = await confirmAction({
                        title: 'Delete Order',
                        message: `Are you sure you want to delete order #${orderId}?`,
                        confirmText: 'Delete',
                        cancelText: 'Cancel',
                        danger: false,
                    });

                    if (confirmed) {
                        const deleted = onDelete ? await onDelete({ orderId, card }) : null;
                        const nextStatus = deleted?.status ?? 'DELETED';
                        card.dispatchEvent(
                            new CustomEvent('order:deleted', {
                                bubbles: true,
                                detail: {
                                    orderId,
                                    status: nextStatus,
                                },
                            })
                        );
                    }
                    const container = card.querySelector(`[data-order-btn-container="${orderId}"]`);
                    if (container) {
                        container.classList.toggle('visually-hidden');
                    }
                } finally {
                    if (deleteButton && card.dataset.status !== 'DELETED') {
                        deleteButton.disabled = false;
                    }
                }
                return;
            }
        },
        { signal: controller.signal }
    );

    root.addEventListener(
        'input',
        (event) => {
            const phoneInput = event.target.closest('[data-order-phone-input]');
            if (!phoneInput || !root.contains(phoneInput)) return;

            if (!phoneInput.value.startsWith('+38')) {
                const digits = phoneInput.value.replace(/\D/g, '').replace(/^38/, '');
                phoneInput.value = `+38${digits}`;
            }
        },
        { signal: controller.signal }
    );

    return () => {
        controller.abort();
        boundRoots.delete(root);
    };
}


export function initProfileCardEvents(root = document, { onSave } = {}) {
    if (boundProfileRoots.has(root)) {
        return () => { };
    }

    const controller = new AbortController();
    boundProfileRoots.add(root);

    root.addEventListener(
        'click',
        async (event) => {
            const card = event.target.closest('.my-profile-card');
            if (!card || !root.contains(card)) return;

            const userId = card.dataset.userId ?? '';
            const editBtn = card.querySelector('[data-profile-edit]');
            const payBtn = card.querySelector('[data-profile-pay]');
            const saveBtn = card.querySelector('[data-profile-save]');
            const cancelBtn = card.querySelector('[data-profile-cancel]');
            const editActions = card.querySelector('[data-profile-edit-actions]');

            const getProfileFromDataset = () => ({
                id: userId,
                fullName: card.dataset.fullName ?? '',
                email: card.dataset.email ?? '',
                shippingAddress: card.dataset.shippingAddress ?? '',
                phone: card.dataset.phone ?? '',
            });

            const switchContact = (editing, profile) => {
                const contactEl = card.querySelector('[data-profile-contact]');
                if (contactEl) {
                    contactEl.outerHTML = renderProfileContact({ id: userId, ...profile }, [], editing);
                }
            };

            if (event.target.closest('[data-profile-edit]')) {
                const current = getProfileFromDataset();
                card.classList.add('is-editing');
                editBtn?.classList.add('visually-hidden');
                editActions?.classList.remove('visually-hidden');
                switchContact(true, current);
                return;
            }

            if (event.target.closest('[data-profile-cancel]')) {
                const current = getProfileFromDataset();
                card.classList.remove('is-editing');
                editActions?.classList.add('visually-hidden');
                editBtn?.classList.remove('visually-hidden');
                payBtn?.classList.remove('visually-hidden');
                switchContact(false, current);
                return;
            }

            if (event.target.closest('[data-profile-save]')) {
                const current = getProfileFromDataset();

                const nameInput = card.querySelector('[data-profile-name-input]');
                const emailInput = card.querySelector('[data-profile-email-input]');
                const addressInput = card.querySelector('[data-profile-address-input]');
                const phoneInput = card.querySelector('[data-profile-phone-input]');

                const nextFullName = nameInput ? nameInput.value.trim() : current.fullName;
                const nextEmail = emailInput ? emailInput.value.trim() : current.email;
                const nextShippingAddress = addressInput
                    ? addressInput.value.trim()
                    : current.shippingAddress;
                const nextPhone = phoneInput ? phoneInput.value.trim() : current.phone;

                if (saveBtn) saveBtn.disabled = true;
                if (cancelBtn) cancelBtn.disabled = true;

                try {
                    const saved = onSave
                        ? await onSave({
                            userId,
                            fullName: nextFullName,
                            email: nextEmail,
                            shippingAddress: nextShippingAddress,
                            phone: nextPhone,
                            card,
                        })
                        : {
                            fullName: nextFullName,
                            email: nextEmail,
                            shippingAddress: nextShippingAddress,
                            phone: nextPhone,
                        };

                    const finalFullName = saved?.fullName ?? saved?.name ?? nextFullName;
                    const finalEmail = saved?.email ?? nextEmail;
                    const finalShippingAddress = saved?.shippingAddress ?? nextShippingAddress;
                    const finalPhone = saved?.phone ?? nextPhone;

                    card.dataset.fullName = finalFullName;
                    card.dataset.email = finalEmail;
                    card.dataset.shippingAddress = finalShippingAddress;
                    card.dataset.phone = finalPhone;

                    card.classList.remove('is-editing');
                    editActions?.classList.add('visually-hidden');
                    editBtn?.classList.remove('visually-hidden');
                    payBtn?.classList.remove('visually-hidden');

                    switchContact(false, {
                        fullName: finalFullName,
                        email: finalEmail,
                        shippingAddress: finalShippingAddress,
                        phone: finalPhone,
                    });

                    card.dispatchEvent(
                        new CustomEvent('profile:save', {
                            bubbles: true,
                            detail: {
                                userId,
                                fullName: finalFullName,
                                email: finalEmail,
                                shippingAddress: finalShippingAddress,
                                phone: finalPhone,
                            },
                        })
                    );
                } finally {
                    if (saveBtn) saveBtn.disabled = false;
                    if (cancelBtn) cancelBtn.disabled = false;
                }
            }
        },
        { signal: controller.signal }
    );

    root.addEventListener(
        'input',
        (event) => {
            const phoneInput = event.target.closest('[data-profile-phone-input]');
            if (!phoneInput || !root.contains(phoneInput)) return;

            if (!phoneInput.value.startsWith('+38')) {
                const digits = phoneInput.value.replace(/\D/g, '').replace(/^38/, '');
                phoneInput.value = `+38${digits}`;
            }
        },
        { signal: controller.signal }
    );

    return () => {
        controller.abort();
        boundProfileRoots.delete(root);
    };
}