export function formatPhoneForEdit(phone) {
    const cleaned = String(phone ?? '').trim();
    if (!cleaned) return '+38';
    if (cleaned.startsWith('+38')) return cleaned;
    if (cleaned.startsWith('38')) return `+${cleaned}`;
    if (cleaned.startsWith('0')) return `+38${cleaned}`;
    return `+38${cleaned}`;
}
