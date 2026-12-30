'use strict';
const get = (id) => document.getElementById(id);

const track = initAnalytics();
initTheme();
initNavigation();
initPreviews();
initContact();
initCartDemo();
initPollDemo();
initRepositories();

function initTheme() {
  const button = get('theme');
  const root = document.documentElement;
  const device = window.matchMedia('(prefers-color-scheme: dark)');
  const storageKey = 'mercy-theme';
  let preference;
  try {
    preference = localStorage.getItem(storageKey);
  } catch {
    // Storage may be blocked. The switch still works for this visit.
  }
  function render() {
    const dark = preference ? preference === 'dark' : device.matches;
    root.dataset.theme = dark ? 'dark' : 'light';
    button.textContent = dark ? '☀' : '☾';
    button.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
  }
  render();
  button.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    render();
    try {
      localStorage.setItem(storageKey, preference);
    } catch {
      // Keep the in-memory choice even if the browser refuses the write.
    }
  });
  device.addEventListener?.('change', render);
}

function initNavigation() {
  const links = [...get('links').querySelectorAll('a')];
  const progress = get('progress');
  const sections = links.map((link) => document.querySelector(link.hash));
  let current = -1;
  function highlightSection() {
    const range = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0})`;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const index = atEnd
      ? links.length - 1
      : sections.findLastIndex((section) => section.getBoundingClientRect().top <= 130);
    if (current === index) return;
    links[current]?.removeAttribute('aria-current');
    links[index]?.setAttribute('aria-current', 'location');
    current = index;
  }
  window.addEventListener('scroll', highlightSection, { passive: true });
  window.addEventListener('resize', highlightSection);
  document.addEventListener('toggle', highlightSection, true);
  if (window.ResizeObserver) new ResizeObserver(highlightSection).observe(document.body);
  highlightSection();

  function menu(open) {
    get('links').classList.toggle('open', open);
    get('menu').setAttribute('aria-expanded', String(open));
    get('menu').textContent = open ? 'Close' : 'Menu';
  }
  const compact = matchMedia('(max-width: 800px)');
  compact.addEventListener('change', () => menu(false));
  links.forEach((link) =>
    link.addEventListener('click', () => {
      if (!compact.matches) return;
      menu(false);
      const target = document.querySelector(link.hash);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }),
  );
  get('menu').onclick = () => {
    const open = !get('links').classList.contains('open');
    menu(open);
    if (open) get('links').querySelector('a').focus();
  };
  document.querySelector('nav').addEventListener('focusout', (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) menu(false);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#menu')) menu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && get('links').classList.contains('open')) {
      menu(false);
      get('menu').focus();
    }
  });
}

function initContact() {
  const address = 'bhadmusmercy@gmail.com';
  function bindCopy(id, value, label) {
    get(id).addEventListener('click', async () => {
      const status = get('copied');
      try {
        await navigator.clipboard.writeText(value);
        status.value = label + ' copied.';
      } catch {
        status.value = 'Select and copy ' + value;
        const range = document.createRange();
        range.selectNodeContents(status);
        range.setStart(status.firstChild, 'Select and copy '.length);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  }
  bindCopy('copy', address, 'Email address');
  bindCopy('copy-phone', '+2347043014738', 'WhatsApp number');
  const fields = ['name', 'email', 'message'].map(get);
  function validate(field) {
    const errors = {
      name: 'Enter your name.',
      email: 'Enter a valid email address.',
      message: 'Describe your project.',
    };
    const invalid = !field.value.trim() || !field.validity.valid;
    field.setAttribute('aria-invalid', String(invalid));
    get(field.id + 'Error').textContent = invalid ? errors[field.id] : '';
    return !invalid;
  }
  fields.forEach((field) => {
    field.onblur = () => validate(field);
    field.oninput = () => {
      if (field.getAttribute('aria-invalid') === 'true') validate(field);
    };
  });
  const form = get('brief');
  form.noValidate = true;
  const endpoint = form.dataset.endpoint;
  const send = form.querySelector('button[type=submit]');
  if (endpoint) {
    send.textContent = 'Send enquiry';
    get('feedback').textContent = 'Email enquiries are processed by Formspree.';
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    const errors = fields.filter((field) => !validate(field));
    if (errors.length) {
      errors[0].focus();
      get('feedback').textContent = 'Check the highlighted fields.';
      return;
    }
    const [name, email, message] = fields.map((field) => field.value.trim());
    const body = message + '\n\n' + name + '\n' + email;
    if (event.submitter?.value === 'whatsapp') {
      get('feedback').textContent = 'Review and send your message in WhatsApp.';
      track('whatsapp-draft');
      location.href = 'https://wa.me/2347043014738?text=' + encodeURIComponent(body);
      return;
    }
    if (endpoint) {
      if (send.disabled) return;
      track('enquiry-attempt');
      const data = new FormData(form);
      const controls = [...form.elements];
      controls.forEach((control) => (control.disabled = true));
      send.textContent = 'Sending…';
      get('feedback').textContent = '';
      try {
        const result = await fetch(endpoint, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(15000),
        });
        if (!result.ok || (await result.json()).ok === false) throw Error();
        track('enquiry-accepted');
        form.reset();
        get('feedback').textContent = 'Thank you. Your enquiry was submitted.';
      } catch {
        get('feedback').textContent =
          'Submission wasn’t confirmed. Your details are still here. Try WhatsApp or email me directly.';
      } finally {
        controls.forEach((control) => (control.disabled = false));
        send.textContent = 'Send enquiry';
      }
      return;
    }
    get('feedback').textContent =
      'Send the draft in your mail app. If it didn’t open, copy my address and email me directly.';
    location.href =
      'mailto:' +
      address +
      '?subject=' +
      encodeURIComponent('Project enquiry from ' + name) +
      '&body=' +
      encodeURIComponent(body);
  };
}

function initCartDemo() {
  let quantity = 0;
  function changeQuantity(step) {
    quantity += step;
    get('qty').value = quantity;
    get('less').disabled = quantity === 0;
    get('more').disabled = quantity === 99;
    get('total').textContent = 'Cart ₦' + (quantity * 45000).toLocaleString('en-US');
  }
  get('more').onclick = () => changeQuantity(1);
  get('less').onclick = () => changeQuantity(-1);
}

function initPollDemo() {
  const choices = document.querySelectorAll('[data-votes]');
  choices.forEach((choice) => {
    choice.setAttribute('aria-pressed', 'false');
    choice.dataset.label = choice.textContent;
    choice.onclick = () => {
      choices.forEach((item) => {
        const selected = item === choice;
        item.setAttribute('aria-pressed', String(selected));
        item.textContent =
          item.dataset.label + ' (' + (+item.dataset.votes + Number(selected)) + ')';
      });
      get('result').value = 'Your vote: ' + choice.dataset.label;
    };
  });
}

function initRepositories() {
  const section = get('repositories');
  const picker = section.querySelector('.project-picker');
  const buttons = picker.querySelectorAll('button');
  const loaded = new Set();

  // Use a snapshot of GitHub's source byte counts until fresh data arrives.
  const snapshots = {
    'ilesa-tech-store': { JavaScript: 96782, CSS: 1738, HTML: 540 },
    'bhadmusmercy-bot.github.io': { HTML: 19524, CSS: 11495, JavaScript: 8334 },
  };
  function renderLanguages(panel, languages) {
    const entries = Object.entries(languages);
    const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
    if (!total) return;
    const bar = document.createElement('div');
    bar.className = 'language-bar';
    bar.setAttribute('aria-hidden', 'true');
    const legend = document.createElement('ul');
    legend.setAttribute('aria-label', 'Share of source code by language');
    for (const [language, bytes] of entries) {
      const segment = document.createElement('span');
      segment.style.flexGrow = bytes;
      segment.dataset.language = language;
      bar.append(segment);
      const label = document.createElement('li');
      label.dataset.language = language;
      label.textContent = language + ' ' + ((100 * bytes) / total).toFixed(1) + '%';
      legend.append(label);
    }
    panel.querySelector('.languages').replaceChildren(bar, legend);
  }
  for (const panel of section.querySelectorAll('[data-repo]')) {
    renderLanguages(panel, snapshots[panel.dataset.repo]);
  }

  async function loadLanguages(panel) {
    const repo = panel.dataset.repo;
    if (loaded.has(repo)) return;
    loaded.add(repo);
    try {
      const response = await fetch(
        'https://api.github.com/repos/bhadmusmercy-bot/' + repo + '/languages',
        { signal: AbortSignal.timeout(8000) },
      );
      if (!response.ok) return;
      renderLanguages(panel, await response.json());
    } catch {
      // No network connection is required to browse the projects.
    }
  }

  function selectProject(selected) {
    for (const button of buttons) {
      const active = selected === button;
      button.setAttribute('aria-pressed', String(active));
      get(button.getAttribute('aria-controls')).hidden = !active;
    }
  }

  picker.hidden = false;
  selectProject(buttons[0]);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      selectProject(button);
      loadLanguages(get(button.getAttribute('aria-controls')));
    });
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        loadLanguages(section.querySelector('[data-repo]:not([hidden])'));
      },
      { rootMargin: '400px' },
    );
    observer.observe(section);
  } else loadLanguages(get('portfolio-code'));
}

function initPreviews() {
  const viewer = get('viewer');
  if (!viewer?.showModal) return;
  const controls = viewer.querySelectorAll('[data-screen]');
  const image = get('large-preview');
  let screens;
  function showScreen(index) {
    image.src = screens[index].src;
    image.alt = screens[index].alt;
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  controls.forEach((button, i) => button.addEventListener('click', () => showScreen(i)));
  get('close-preview').addEventListener('click', () => viewer.close());
  document.querySelectorAll('.preview').forEach((preview) => {
    const title = preview.closest('article').querySelector('h3').textContent.trim();
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'open-preview';
    trigger.textContent = 'View screenshots';
    trigger.setAttribute('aria-label', 'View screenshots of ' + title);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', () => {
      screens = preview.querySelectorAll('img');
      get('preview-title').textContent = title;
      showScreen(matchMedia('(max-width: 600px)').matches ? 1 : 0);
      viewer.showModal();
    });
    preview.after(trigger);
    const group = document.createElement('div');
    group.className = 'project-images';
    preview.before(group);
    group.append(preview, trigger);
  });
}

// Only fixed action names leave the page. Never include form fields or destination URLs.
function initAnalytics() {
  const code = document.querySelector('meta[name="goatcounter-code"]')?.content;
  if (
    !/^[a-z0-9][a-z0-9-]+$/.test(code || '') ||
    location.hostname !== 'bhadmusmercy-bot.github.io' ||
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === '1'
  )
    return () => {};
  function count(action) {
    const params = new URLSearchParams({
      p: action,
      e: action === '/' ? '0' : '1',
      rnd: String(Math.random()),
    });
    fetch('https://' + code + '.goatcounter.com/count?' + params, {
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {});
  }
  count('/');
  document.addEventListener('click', (event) => {
    const target = event.target.closest('a,button,summary');
    if (!target) return;
    const project = target.closest('[data-project]')?.dataset.project;
    if (project) count('project-' + project);
    else if (target.matches('a[download]')) count('cv-download-click');
    else if (target.matches('a[href*="Bhadmus-Mercy-CV"]')) count('cv-preview');
    else if (target.matches('a[href^="mailto:"]')) count('email-open');
    else if (target.matches('a[href^="https://wa.me/"]')) count('whatsapp-open');
    else if (target.id === 'copy-phone') count('phone-copy-click');
    else if (target.id === 'copy') count('email-copy-click');
  });
  return count;
}
