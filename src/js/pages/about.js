import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';

import { aboutFeaturesData } from '../data/aboutFeaturesData.js';
import { teamData } from '../data/teamData.js';
import { escapeHtml } from '../utils/escapeHtml.js';

document.addEventListener('DOMContentLoaded', initAboutPage);

async function initAboutPage() {
    try {
        await loadLayout();
        initHeader();

        renderFeatures(aboutFeaturesData, 'about-features-grid');
        renderTeamCards(teamData, 'aboutTeam-section-grid');


    } catch (error) {
        console.error('Error loading about details:', error);
    }
}

function renderFeatures(data, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = data
        .map(item => {
            const imageUrl = escapeHtml(`../../${item.image}`);
            const title = escapeHtml(item.title);
            const text = escapeHtml(item.text);

            return `
                <div class="feature-card">
                  <div class="feature-card__icon-wrap">
                    <img class="feature-card__icon" src="${imageUrl}" alt="${title}">
                  </div>
                   <div class="feature-card__info">
                    <h3 class="feature-card__title">${title}</h3>
                    <p class="feature-card__text">${text}</p>
                  </div>
                </div>
            `;
        })
        .join('');
}

function renderTeamCards(data, containerId) {
    const container = document.getElementById(containerId);

    if (!container) return;

    container.innerHTML = data
        .map(item => {
            const imageUrl = escapeHtml(`../../${item.image}`);
            const name = escapeHtml(item.name);
            const altText = escapeHtml(item.title ?? item.name ?? '');
            const description = escapeHtml(item.description);

            return `
                <article class="team-card">
                    <img
                        src="${imageUrl}"
                        alt="${altText}"
                        class="team-card__bg"
                    >
                    <div class="team-card__content">
                        <h3 class="team-card__title">
                            ${name}
                        </h3>

                        <p class="team-card__subtitle">
                            ${description}
                        </p>
                    </div>
                </article>
            `;
        })
        .join('');
}