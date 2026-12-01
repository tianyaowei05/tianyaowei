(() => {
  const content = document.querySelector('#personal-content');
  const sectionTemplate = document.querySelector('#personal-section-template');
  const cardTemplate = document.querySelector('#pet-card-template');

  function renderPet(pet) {
    const name = pet?.name?.trim();
    const image = pet?.image;
    if (!name || !image?.src) return null;

    const card = cardTemplate.content.firstElementChild.cloneNode(true);
    const photo = card.querySelector('img');
    photo.alt = image.alt || `Photo of ${name}`;
    if (Number.isInteger(image.width) && image.width > 0 &&
        Number.isInteger(image.height) && image.height > 0) {
      photo.width = image.width;
      photo.height = image.height;
    }
    photo.src = image.src;

    card.querySelector('.pet-name').textContent = name;
    const bio = pet.bio?.trim();
    if (bio) {
      const detail = card.querySelector('.pet-bio');
      detail.textContent = bio;
      detail.hidden = false;
    }

    return card;
  }

  async function renderPersonalPage() {
    const response = await fetch('./data/personal.json', { cache: 'no-cache' });
    if (!response.ok) return;

    const { sections } = await response.json();
    if (!Array.isArray(sections)) return;

    for (const { title, pets } of sections) {
      if (!title || !Array.isArray(pets)) continue;
      const cards = pets.map(renderPet).filter(Boolean);
      if (!cards.length) continue;

      const section = sectionTemplate.content.firstElementChild.cloneNode(true);
      section.querySelector('h2').textContent = title;
      section.querySelector('.pet-grid').append(...cards);
      content.append(section);
    }
  }

  renderPersonalPage().catch(() => {});
})();
