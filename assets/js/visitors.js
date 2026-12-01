(() => {
  const statsHost = 'https://www.stats4u.net';
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const widget = document.querySelector('[data-visitor-widget]');

  async function showVisitorStats(counterId) {
    const statsUrl = `${statsHost}/live/${counterId}/stats.json`;
    const response = await fetch(statsUrl, { credentials: 'omit' });
    if (!response.ok) return;

    const { totals, countries } = await response.json();
    const count = totals?.all;
    if (Number.isSafeInteger(count) && count >= 0) {
      const label = count === 1 ? 'pageview' : 'pageviews';
      const display = widget.querySelector('[data-pageviews]');
      display.textContent = `${new Intl.NumberFormat(document.documentElement.lang).format(count)} total ${label}`;
      display.hidden = false;
    }

    if (!Array.isArray(countries)) return;

    const markers = widget.querySelector('[data-visitor-markers]');
    const map = markers.ownerSVGElement;
    const mapFile = map.querySelector('.visitor-land').getAttribute('href').split('#')[0];
    for (const { country_code: code, hits } of countries) {
      if (!/^[A-Z]{2}$/.test(code) || !Number.isSafeInteger(hits) || hits <= 0) continue;

      const marker = document.createElementNS(svgNamespace, 'use');
      marker.setAttribute('href', `${mapFile}#country-${code}`);
      markers.append(marker);
    }
    if (markers.childElementCount > 0) {
      map.setAttribute('aria-label', 'World map of recent pageviews by country');
    }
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

    // Only this image records a pageview. Reading the totals and countries does not.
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
