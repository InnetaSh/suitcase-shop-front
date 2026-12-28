function bindInputTouched(input) {
    if (!input || input.dataset.touchBound === 'true') return;
    input.dataset.touchBound = 'true';
    const markTouched = () => {
        input.dataset.touched = 'true';
    };
    input.addEventListener('input', markTouched);
    input.addEventListener('change', markTouched);
}

export async function prefillCheckoutContacts({
    addressId = 'shipping-address',
    phoneId = 'phone',
    getCurrentUser,
    getAuthToken,
    fetchProfile,
    formatPhone,
} = {}) {
    const addressInput = document.getElementById(addressId);
    const phoneInput = document.getElementById(phoneId);
    if (!addressInput && !phoneInput) return;

    bindInputTouched(addressInput);
    bindInputTouched(phoneInput);

    let profile = getCurrentUser?.() ?? null;
    if (getAuthToken?.() && typeof fetchProfile === 'function') {
        try {
            const freshProfile = await fetchProfile();
            if (freshProfile) {
                profile = { ...(profile || {}), ...freshProfile };
            }
        } catch (error) {
            console.warn('Failed to fetch fresh profile for checkout prefill:', error);
        }
    }

    if (!profile) return;

    if (
        addressInput &&
        addressInput.dataset.touched !== 'true' &&
        !addressInput.value.trim() &&
        profile.shippingAddress
    ) {
        addressInput.value = String(profile.shippingAddress).trim();
    }

    if (
        phoneInput &&
        phoneInput.dataset.touched !== 'true' &&
        !phoneInput.value.trim() &&
        profile.phone
    ) {
        const rawPhone = String(profile.phone).trim();
        phoneInput.value = typeof formatPhone === 'function' ? formatPhone(rawPhone) : rawPhone;
    }
}