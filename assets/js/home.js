/* Progressive enhancements. Every feature has a native fallback, and each block is independent. */
document.documentElement.classList.add('js');

/* Experience: place every track on one time axis that ends now. */
(() => {
  const tracks = Array.from(document.querySelectorAll('.track'));
  const scale = document.querySelector('.tracks-scale');
  if (!tracks.length || !scale) return;
  const month = (text) => { const [year, m] = text.split('-').map(Number); return year * 12 + m - 1; };
  const today = new Date();
  const now = today.getFullYear() * 12 + today.getMonth() + 1;
  const first = Math.min(...tracks.map((track) => month(track.dataset.from)));
  const at = (value) => (value - first) / (now - first);
  tracks.forEach((track) => {
    const clip = track.querySelector('.clip');
    clip.style.setProperty('--a', at(month(track.dataset.from)).toFixed(4));
    clip.style.setProperty('--b', at(track.dataset.to ? month(track.dataset.to) : now).toFixed(4));
  });
  const add = (value, text, isNow) => {
    const line = document.createElement('i');
    const label = document.createElement('b');
    [line, label].forEach((element) => { element.style.setProperty('--at', at(value).toFixed(4)); if (isNow) element.className = 'is-now'; });
    label.textContent = text;
    scale.append(line, label);
  };
  for (let year = Math.ceil(first / 12); year * 12 < now - 3; year += 1) add(year * 12, String(year));
  add(now, 'Now', true);
  // A clip too short for its dates shows them beside it.
  const fit = () => tracks.forEach((track) => {
    const clip = track.querySelector('.clip');
    clip.classList.remove('is-outside', 'is-early');
    const label = clip.firstElementChild;
    if (label.scrollWidth + 28 > clip.clientWidth) {
      clip.classList.add('is-outside');
      if (parseFloat(clip.style.getPropertyValue('--a')) < 0.3) clip.classList.add('is-early');
    }
  });
  fit();
  window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();

/* Publication filters */
(() => {
  const filters = document.querySelector('.publication-filters');
  const publications = Array.from(document.querySelectorAll('.publication'));
  const status = document.getElementById('publication-status');
  if (!filters || !publications.length || !status) return;
  filters.hidden = false;
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-filter]');
    if (!button || !filters.contains(button)) return;
    const category = button.dataset.filter;
    let visibleCount = 0;
    publications.forEach((publication) => {
      publication.hidden = category !== 'all' && publication.dataset.category !== category;
      if (!publication.hidden) visibleCount += 1;
    });
    filters.querySelectorAll('button').forEach((filter) => {
      filter.setAttribute('aria-pressed', String(filter === button));
    });
    status.textContent = `${visibleCount} publications shown: ${category === 'all' ? 'all publications' : category === 'conference' ? 'conference papers' : 'preprints'}.`;
  });
})();

/* Dialog for figures and demo videos. Without it, the links open the files themselves. */
(() => {
  const dialog = document.querySelector('.figure-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const canvas = dialog.querySelector('.figure-dialog-canvas');
  const image = document.getElementById('figure-dialog-image');
  const video = document.getElementById('figure-dialog-video');
  const title = document.getElementById('figure-dialog-title');
  const caption = document.getElementById('figure-dialog-caption');
  const source = document.getElementById('figure-dialog-source');
  const original = document.getElementById('figure-dialog-original');
  let opener = null;

  document.querySelectorAll('.figure-preview, .card-picture.is-video').forEach((link) => {
    link.addEventListener('click', (event) => {
      // Preserve the browser's new-tab and download shortcuts.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      opener = link;
      const isVideo = link.classList.contains('is-video');
      title.textContent = link.dataset.title;
      caption.textContent = isVideo ? link.dataset.caption : `${link.dataset.caption}. ${link.dataset.sourceNote}.`;
      source.href = link.dataset.source;
      source.firstElementChild.textContent = isVideo ? 'Project page' : 'View the source';
      canvas.classList.toggle('is-video', isVideo);
      image.hidden = isVideo;
      video.hidden = !isVideo;
      original.hidden = isVideo;
      if (isVideo) {
        video.poster = link.href.replace('.mp4', '-poster.jpg');
        video.src = link.href;
      } else {
        image.src = link.href;
        image.alt = link.querySelector('img').alt;
        original.href = link.href;
      }
      dialog.showModal();
      document.body.classList.add('figure-is-open');
      if (isVideo) video.play().catch(() => {});
    });
  });

  dialog.querySelector('.figure-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('figure-is-open');
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (opener) opener.focus({ preventScroll: true });
  });
})();

/* Theme toggle: the saved choice wins over the system setting. */
(() => {
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (error) {}
  });
})();

/* Top bar: the name steps in once the large one has left the screen; the section in view is marked. */
(() => {
  const brand = document.querySelector('.brand');
  const name = document.getElementById('name');
  if (brand && name && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => brand.classList.toggle('is-quiet', entries[entries.length - 1].isIntersecting)).observe(name);
  }
  const links = Array.from(document.querySelectorAll('.section-nav a[href^="#"]'));
  if (!links.length) return;
  const sections = links.map((link) => document.getElementById(link.getAttribute('href').slice(1)));
  const update = () => {
    const line = window.innerHeight * 0.35;
    let current = -1;
    sections.forEach((section, index) => { if (section && section.getBoundingClientRect().top <= line) current = index; });
    links.forEach((link, index) => link.classList.toggle('is-active', index === current));
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
