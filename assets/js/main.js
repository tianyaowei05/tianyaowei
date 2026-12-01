const profileName = document.querySelector('#profile-name');
const publicationList = document.querySelector('#publication-list');
const publicationStatus = document.querySelector('#publications-status');
const publicationTemplate = document.querySelector('#publication-template');

async function loadJson(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

function textValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function textList(values) {
  return Array.isArray(values) ? values.map(textValue).filter(Boolean) : [];
}

function webUrl(value) {
  const href = textValue(value);
  if (!href) return '';

  try {
    const url = new URL(href, document.baseURI);
    return ['http:', 'https:'].includes(url.protocol) ? href : '';
  } catch {
    return '';
  }
}

function emailUrl(value) {
  const email = textValue(value);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '';
  return `mailto:${encodeURIComponent(email).replace('%40', '@')}`;
}

function createAboutParagraph(text) {
  const paragraph = document.createElement('p');
  let offset = 0;

  for (const match of text.matchAll(/\[([^\[\]\r\n]+)\]\((https?:\/\/[^\s()<>]+)\)/gi)) {
    const [markup, label, url] = match;
    const href = webUrl(url);
    if (!href) continue;

    paragraph.append(text.slice(offset, match.index));
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    paragraph.append(link);
    offset = match.index + markup.length;
  }

  paragraph.append(text.slice(offset));
  return paragraph;
}

function renderProfile(profile) {
  if (!profile || typeof profile !== 'object') return;

  const name = textValue(profile.name) || profileName.textContent;
  document.querySelectorAll('[data-person-name]').forEach((element) => {
    element.textContent = name;
  });

  for (const field of ['affiliation', 'location', 'bio']) {
    const value = textValue(profile[field]);
    const element = document.querySelector(`#profile-${field}`);
    element.textContent = value;
    (element.closest('li') || element).hidden = !value;
  }

  const about = textList(profile.about);
  if (about.length) {
    const paragraphs = about.map(createAboutParagraph);
    document.querySelector('#profile-about').replaceChildren(...paragraphs);
  }

  const initials = document.querySelector('#profile-initials');
  initials.textContent = name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase();
  const photoUrl = webUrl(profile.photo?.src);
  if (photoUrl) {
    const photo = document.querySelector('#profile-photo');
    photo.alt = textValue(profile.photo.alt) || `Portrait of ${name}`;
    photo.addEventListener('load', () => {
      photo.hidden = false;
      initials.hidden = true;
    }, { once: true });
    photo.src = photoUrl;
  }

  const links = profile.links || {};
  for (const row of document.querySelectorAll('[data-profile-link]')) {
    const key = row.dataset.profileLink;
    const href = key === 'email' ? emailUrl(links[key]) : webUrl(links[key]);
    const link = row.querySelector('a');
    if (href) link.href = href;
    else link.removeAttribute('href');
    row.hidden = !href;
  }
}

function renderAuthors(row, authors, ownerNames) {
  if (!authors.length) return;

  const line = row.querySelector('.publication-authors');
  authors.forEach((author, index) => {
    if (index) line.append(', ');
    if (ownerNames.has(author.normalize().toLowerCase())) {
      const strong = document.createElement('strong');
      strong.textContent = author;
      line.append(strong);
    } else {
      line.append(author);
    }
  });
  line.hidden = false;
}

function renderMetadata(row, venue, status, year) {
  const details = [venue, status].filter(Boolean);
  if (year) details.push(String(year));
  if (!details.length) return;

  const line = row.querySelector('.publication-meta');
  const citation = document.createElement('em');
  citation.textContent = details.join(' · ');
  line.append(citation);
  line.hidden = false;
}

function renderKeywords(row, keywords) {
  if (!keywords.length) return;

  const list = row.querySelector('.publication-keywords');
  for (const keyword of keywords) {
    const item = document.createElement('li');
    item.textContent = keyword;
    list.append(item);
  }
  list.hidden = false;
}

function renderResources(row, resources) {
  if (!Array.isArray(resources)) return;

  const list = row.querySelector('.publication-links');
  for (const resource of resources) {
    const label = textValue(resource?.label);
    const href = webUrl(resource?.url);
    if (!label || !href) continue;

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    item.append(link);
    list.append(item);
  }
  list.hidden = !list.childElementCount;
}

function renderFigure(row, thumbnail, title) {
  const href = webUrl(thumbnail?.src);
  if (!href) return;

  const figure = row.querySelector('.publication-figure');
  const image = document.createElement('img');
  image.alt = textValue(thumbnail.alt) || `Figure for ${title}`;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => image.remove(), { once: true });
  image.src = href;
  figure.append(image);
}

function renderPublication(entry, ownerNames) {
  const title = textValue(entry?.title);
  const isPlaceholder = entry?.placeholder === true;
  if (!title && !isPlaceholder) return null;

  const row = publicationTemplate.content.firstElementChild.cloneNode(true);
  const heading = row.querySelector('.publication-title');
  if (isPlaceholder) {
    heading.textContent = 'Publication placeholder';
    renderAuthors(row, ['Author list'], ownerNames);
    renderMetadata(row, 'Venue or manuscript status', '', 'Year');
    renderKeywords(row, ['Research keyword']);
    return row;
  }

  heading.textContent = title;
  renderAuthors(row, textList(entry.authors), ownerNames);
  renderMetadata(row, textValue(entry.venue), textValue(entry.status), Number.isInteger(entry.year) ? entry.year : null);
  renderKeywords(row, textList(entry.keywords));
  renderResources(row, entry.links);
  renderFigure(row, entry.thumbnail, title);
  return row;
}

async function renderSite() {
  const profileReady = loadJson('./data/profile.json').then((profile) => {
    renderProfile(profile);
    return profile;
  }).catch(() => {
    // The HTML keeps the baseline profile available when the data cannot load.
  });

  try {
    const [entries, profile] = await Promise.all([loadJson('./data/publications.json'), profileReady]);
    if (!Array.isArray(entries)) throw new Error('Expected a publication list');

    const names = [profileName.textContent, ...textList(profile?.authorAliases)];
    const ownerNames = new Set(names.map((name) => name.normalize().toLowerCase()));
    const rows = entries.map((entry) => renderPublication(entry, ownerNames)).filter(Boolean);
    publicationList.replaceChildren(...rows);
    publicationList.hidden = !rows.length;
    publicationStatus.hidden = Boolean(rows.length);
  } catch {
    publicationStatus.textContent = 'Publication information could not be loaded.';
  }
}

renderSite();
