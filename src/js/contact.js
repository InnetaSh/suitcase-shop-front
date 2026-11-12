import { contactsData } from '../assets/contactsData.js';

document.addEventListener('DOMContentLoaded', initAboutPage);

async function initAboutPage() {
    try {
        renderFeatures(contactsData, 'about-features-grid');
   
    } catch (error) {
        console.error('Error loading about details:', error);
    }
}

function renderFeatures(data, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = data
        .map(item => {
            const imageUrl = `../../${item.image}`;

            return `
                <div class="feature-card">
                  <div class="feature-card__icon-wrap">
                    <img class="feature-card__icon" src="${imageUrl}" alt="${item.title}">
                  </div>
                  <div class="feature-card__info">
                    <h3 class="feature-card__title">${item.title}</h3>
                    <div class="feature-card__text">
                  </div>
                    ${item.lines.map(line => `<p>${line}</p>`).join('')}
                  </div>
                </div>
            `;
        })
        .join('');
}
