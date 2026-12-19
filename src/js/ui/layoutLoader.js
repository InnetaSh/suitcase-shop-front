import headerTemplate from '../../partials/header.html?raw';
import footerTemplate from '../../partials/footer.html?raw';

export async function loadLayout({
    headerSelector = '#site-header',
    footerSelector = '#site-footer',
} = {}) {
    const headerTarget = document.querySelector(headerSelector);
    const footerTarget = document.querySelector(footerSelector);

    if (headerTarget) headerTarget.innerHTML = headerTemplate;
    if (footerTarget) footerTarget.innerHTML = footerTemplate;
}