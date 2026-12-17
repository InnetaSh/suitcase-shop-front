async function injectPartial(url, selector) {
    const target = document.querySelector(selector);
    if (!target) return;

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to load ${url}: ${response.status}`);
    }

    target.innerHTML = await response.text();
}

export async function loadLayout({
    headerUrl = '/partials/header.html',
    footerUrl = '/partials/footer.html',
    headerSelector = '#site-header',
    footerSelector = '#site-footer',
} = {}) {
    await Promise.all([
        injectPartial(headerUrl, headerSelector),
        injectPartial(footerUrl, footerSelector),
    ]);
}