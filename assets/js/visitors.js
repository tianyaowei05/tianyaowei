(() => {
  const statsHost = 'https://www.stats4u.net';
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const widget = document.querySelector('[data-visitor-widget]');

  async function loadRegionPoints() {
    try {
      const response = await fetch('./data/visitor-regions.json');
      return response.ok ? (await response.json()).points : null;
    } catch {
      return null;
    }
  }

  async function showVisitorLocations(countries, regions) {
    const markers = widget.querySelector('[data-visitor-markers]');
    const map = markers.ownerSVGElement;
    const points = regions.length ? await loadRegionPoints() : null;
    const mappedHits = new Map();

    if (points) {
      for (const { country_code: code, region, hits } of regions) {
        const position = points[`${code}-${region}`];
        if (!position || !Number.isSafeInteger(hits) || hits <= 0) continue;

        const [x, y] = position;
        const marker = document.createElementNS(svgNamespace, 'circle');
        marker.setAttribute('cx', x);
        marker.setAttribute('cy', y);
        marker.setAttribute('r', '1.8');
        markers.append(marker);
        mappedHits.set(code, (mappedHits.get(code) || 0) + hits);
      }
    }

    const mapFile = map.querySelector('.visitor-land').getAttribute('href').split('#')[0];
    for (const { country_code: code, hits } of countries) {
      // Keep a country marker for pageviews without a plottable region.
      if (!/^[A-Z]{2}$/.test(code) || !Number.isSafeInteger(hits) || hits <= (mappedHits.get(code) || 0)) continue;

      const marker = document.createElementNS(svgNamespace, 'use');
      marker.setAttribute('href', `${mapFile}#country-${code}`);
      markers.append(marker);
    }
    if (markers.childElementCount > 0) {
      const detail = mappedHits.size ? 'country and region' : 'country';
      map.setAttribute('aria-label', `World map of recent pageviews by ${detail}`);
    }
  }

  async function showVisitorStats(counterId) {
    const statsUrl = `${statsHost}/live/${counterId}/stats.json`;
    const response = await fetch(statsUrl, { credentials: 'omit' });
    if (!response.ok) return;

    const { totals, countries, regions } = await response.json();
    const count = totals?.all;
    if (Number.isSafeInteger(count) && count >= 0) {
      const label = count === 1 ? 'pageview' : 'pageviews';
      const display = widget.querySelector('[data-pageviews]');
      display.textContent = `${new Intl.NumberFormat(document.documentElement.lang).format(count)} total ${label}`;
      display.hidden = false;
    }

    await showVisitorLocations(
      Array.isArray(countries) ? countries : [],
      Array.isArray(regions) ? regions : [],
    );
  }

  async function startVisitorCounter() {
    const isHttps = location.protocol === 'https:';
    if (!widget && !isHttps) return;

    const response = await fetch('./data/visitors.json', { cache: 'no-cache' });
    if (!response.ok) return;

    const config = await response.json();
    if (widget) widget.hidden = config.showMap === false;
    if (!isHttps || config.enabled !== true || !/^\d{1,10}$/.test(config.counterId)) return;

    const site = new URL(config.siteUrl);
    if (site.origin !== location.origin || !location.pathname.startsWith(site.pathname)) return;

    const imageUrl = new URL(`/c/${config.counterId}-980.png`, statsHost);
    // Pass just the page path so query strings and section fragments stay local.
    imageUrl.searchParams.set('p', location.pathname);

    // Only this image records a pageview. Reading the totals and locations does not.
    const pixel = new Image(1, 1);
    if (widget && !widget.hidden) {
      pixel.addEventListener('load', () => {
        showVisitorStats(config.counterId).catch(() => {});
      }, { once: true });
    }
    pixel.src = imageUrl.href;
  }

  startVisitorCounter().catch(() => {});
})();
