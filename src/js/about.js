import { aboutFeaturesData } from '../assets/aboutFeaturesData.js';
import { teamData } from '../assets/teamData.js';


document.addEventListener('DOMContentLoaded', initAboutPage);

async function initAboutPage() {
    try {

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
            const imageUrl = `../../${item.image}`;

            return `
                <div class="feature-card">
                  <div class="feature-card__icon-wrap">
                    <img class="feature-card__icon" src="${imageUrl}" alt="${item.title}">
                  </div>
                   <div class="feature-card__info">
                    <h3 class="feature-card__title">${item.title}</h3>
                    <p class="feature-card__text">${item.text}</p>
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
            const imageUrl = `../../${item.image}`;

            return `
                <article class="team-card">
                    <img
                        src="${imageUrl}"
                        alt="${item.title}"
                        class="team-card__bg"
                    >
                    <div class="team-card__content">
                        <h3 class="team-card__title">
                            ${item.name}
                        </h3>

                        <p class="team-card__subtitle">
                            ${item.description}
                        </p>
                    </div>
                </article>
            `;
        })
        .join('');
}