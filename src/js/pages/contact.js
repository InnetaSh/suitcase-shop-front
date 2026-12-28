import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';

import { contactsData } from '../data/contactsData.js';
import { escapeHtml } from '../utils/escapeHtml.js';

import { showToast } from '../utils/toast.js';

document.addEventListener('DOMContentLoaded', initContactPage);

const IS_DEMO_MODE = true;

async function initContactPage() {
  try {
    await loadLayout();
    initHeader();

    renderFeatures(contactsData, 'about-features-grid');
    initFeedbackForm();

  } catch (error) {
    console.error('Error loading contact details:', error);
    showToast('Failed to load page details.', 'error');
  }
}

function renderFeatures(data, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = data
    .map(item => {
      const imageUrl = escapeHtml(item.image);
      const title = escapeHtml(item.title);
      const linesHtml = (item.lines || [])
        .map(line => `<p>${escapeHtml(line)}</p>`)
        .join('');

      return `
        <div class="feature-card">
          <div class="feature-card__icon-wrap">
            <img class="feature-card__icon" src="${imageUrl}" alt="${title}">
          </div>
          <div class="feature-card__info">
            <h3 class="feature-card__title">${title}</h3>
            <div class="feature-card__text">
              ${linesHtml}
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}



function initFeedbackForm() {
  const form = document.querySelector('.feedback-form');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nameInput = form.querySelector('#name');
    const emailInput = form.querySelector('#email');
    const topicInput = form.querySelector('#topic');
    const messageInput = form.querySelector('#message');

    if (!nameInput || !emailInput || !topicInput || !messageInput) return;

    const nameValue = nameInput.value.trim();
    const emailValue = emailInput.value.trim();
    const topicValue = topicInput.value.trim();
    const messageValue = messageInput.value.trim();

    if (!nameValue || !topicValue || !messageValue) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(emailValue)) {
      showToast('Please enter a valid email address.', 'error');
      emailInput.focus();
      return;
    }

    if (IS_DEMO_MODE) {
      showToast('Demo mode: form validated, message was not sent.', 'info');
      form.reset();
    }
  });
}
