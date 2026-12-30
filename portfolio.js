'use strict';
const get = (id) => document.getElementById(id);

initTheme();
initNavigation();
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
  function menu(open) {
    get('links').classList.toggle('open', open);
    get('menu').setAttribute('aria-expanded', String(open));
    get('menu').textContent = open ? 'Close' : 'Menu';
  }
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
  get('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(address);
      get('copied').value = 'Email address copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('.email'));
      range.setEnd(document.querySelector('.email').firstChild, address.length);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      get('copied').value = 'Use Copy on the selected email address.';
    }
  };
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
      location.href = 'https://wa.me/2347043014738?text=' + encodeURIComponent(body);
      return;
    }
    if (endpoint) {
      if (send.disabled) return;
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
  // Keep the static links if GitHub is offline or rate-limited.
  async function showProjects() {
    const user = 'bhadmusmercy-bot';
    const selected = ['ilesa-tech-store', 'bhadmusmercy-bot.github.io', 'Bhadmus-Mercy'];
    try {
      const response = await fetch('https://api.github.com/users/' + user + '/repos?per_page=100', {
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return;
      const repos = await response.json();
      const rows = selected
        .map((name) => repos.find((repo) => repo.name === name && !repo.private))
        .filter(Boolean)
        .map((repo) => {
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = 'https://github.com/' + user + '/' + encodeURIComponent(repo.name);
          link.textContent = repo.name + ' ↗';
          const info = document.createElement('span');
          const date = new Date(repo.pushed_at).toLocaleDateString('en-GB', {
            dateStyle: 'medium',
          });
          info.textContent = (repo.language ? repo.language + ' / ' : '') + 'Last push ' + date;
          item.append(link, info);
          return item;
        });
      if (rows.length) get('repos').replaceChildren(...rows);
    } catch {
      /* Static links stay available. */
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          showProjects();
        }
      },
      { rootMargin: '600px' },
    );
    observer.observe(get('repos'));
  } else showProjects();
}
