import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';

import { contactsData } from '../data/contactsData.js';
import {escapeHtml} from '../utils/escapeHtml.js';

document.addEventListener('DOMContentLoaded', initAboutPage);

async function initAboutPage() {
  try {
await loadLayout();
    initHeader();

    renderFeatures(contactsData, 'about-features-grid');
    initFeedbackForm();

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

  if (form) {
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
      const messageValue = messageInput.value;

      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

      if (!emailRegex.test(emailValue)) {
        alert('Email field must follow a valid RegEx format!');
        emailInput.focus();
        return;
      }

      try {
        const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json; charset=UTF-8',
          },
          body: JSON.stringify({
            name: nameValue,
            email: emailValue,
            topic: topicValue,
            message: messageValue
          })
        });

        if (response.ok) {
          const result = await response.json();
          console.log('Successfully sent:', result);
          alert('Feetback successfully submitted!');
          form.reset();
        } else {
          alert('Server error. Please try again later.');
        }
      } catch (error) {
        console.error('Network error:', error);
        alert('An error occurred while sending the request.');
      }
    });
  }
}
