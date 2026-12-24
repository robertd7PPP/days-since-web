// The walkthroughs share a small set of controls. Their text and images live in HTML.
(() => {
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const dialog = find('dialog');
  const title = find('#viewerTitle');
  const tools = find('.tools');
  const stage = find('.stage');
  const current = {};
  const groups = {};

  for (const element of all('[data-panel], [data-select]')) {
    const key = element.dataset.panel || element.dataset.select;
    const group = groups[key] ||= { elements: [], count: 0 };
    group.elements.push(element);
    group.count = Math.max(group.count, Number(element.dataset.index) + 1);
    current[key] = 0;
  }

  function select(key, index) {
    current[key] = index;
    for (const element of groups[key].elements) {
      const active = Number(element.dataset.index) === index;
      if (element.dataset.select) element.setAttribute('aria-pressed', String(active));
      else element.hidden = !active;
    }
    if (key === 'water') select('widget', index === 0 ? 0 : 1);
    if (key === 'record') find('#memories').dataset.scene = index;
    if (key === 'focus') {
      const screen = find('.widgetPhone button');
      screen.dataset.show = index;
      screen.setAttribute('aria-label', index ? 'Enlarge Home overview' : 'Enlarge single counters');
    }
  }

  function reveal(key, next) {
    const mobile = find('.site').clientWidth <= 820;
    const top = find('nav').getBoundingClientRect().bottom;
    const target = {
      water: '.plantArt', record: '#memoryChoices', birthday: '#birthdayScreen'
    }[key];
    if (!target) return;
    const el = find(target);
    if (mobile && (el.getBoundingClientRect().top < top || (key === 'water' && next))) {
      el.scrollIntoView({ block: 'start' });
    }
  }

  function followFragment() {
    const key = location.hash;
    if (key === '#import') {
      select('birthday', 0);
      find('#import').scrollIntoView();
    }
    if (key === '#memories') select('record', 0);
    if (key === '#history' || key === '#smart') select('water', 0);
  }

  if (find('#hero')) {
    window.addEventListener('hashchange', followFragment);
    followFragment();
  }

  function clearStage() {
    const video = stage.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    stage.replaceChildren();
    tools.replaceChildren();
    stage.scrollTop = stage.scrollLeft = 0;
  }

  function open(label) {
    clearStage();
    title.textContent = label;
    if (!dialog.open) dialog.showModal();
  }

  dialog.addEventListener('close', clearStage);
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target === stage || e.target.closest('#close, .freeDetail')) dialog.close();
  });

  function tool(label, action, active) {
    const button = document.createElement('button');
    button.textContent = label;
    if (active !== undefined) button.setAttribute('aria-pressed', String(active));
    button.addEventListener('click', action);
    tools.append(button);
    return button;
  }

  function zoomControl(element) {
    const button = tool('Zoom in', () => {
      const large = element.classList.toggle('large');
      button.textContent = large ? 'Zoom out' : 'Zoom in';
      if (!large) stage.scrollLeft = stage.scrollTop = 0;
    });
    element.addEventListener('click', () => button.click());
  }

  const tablets = new Set(['events', 'reminders', 'gift', 'house', 'sheets', 'haircut', 'note', 'birthday', 'overdue', 'history']);

  function screen(name, caption, wide = false) {
    const tablet = wide && tablets.has(name);
    open(caption);
    if (tablets.has(name)) {
      tool('iPhone', () => screen(name, caption), !tablet);
      tool('iPad', () => screen(name, caption, true), tablet);
    }
    if (name === 'events' || name === 'reminders') {
      if (name === 'events') tool('Reminders →', () => screen('reminders', 'Beach holiday', tablet));
      else tool('← Events', () => screen('events', 'Called Mum', tablet));
    }
    const image = new Image();
    image.alt = caption;
    image.src = '/media/full/' + name + (tablet ? '-ipad' : '') + '.webp';
    stage.append(image);
    zoomControl(image);
  }

  function enlarge(container) {
    const heading = container.querySelector('.selection:not([hidden]) .exampleHead span');
    const visible = [...container.querySelectorAll('.crop')].filter(item => !item.closest('[hidden]'));
    open(heading?.textContent || visible[0].querySelector('img').alt);
    const card = document.createElement('div');
    card.className = 'detailCard';
    for (const item of visible) {
      const copy = item.cloneNode(true);
      copy.removeAttribute('data-zoom');
      copy.setAttribute('aria-label', 'Toggle zoom');
      card.append(copy);
    }
    stage.append(card);
    zoomControl(card);
  }

  function openExample(id) {
    const target = {
      plantScreen: ['overdue', 'history', null][current.water],
      birthdayScreen: ['birthday', 'alert', 'gift', 'birthday'][current.birthday],
      memories: ['sheets', 'haircut', 'house'][current.record],
      callRow: current.date ? 'event-dates' : 'events'
    }[id];
    const container = document.getElementById(id);
    if (!target) return enlarge(container);
    const caption = {
      birthdayScreen: 'Dad’s birthday', callRow: 'Called Mum',
      plantScreen: current.water ? 'Reset history' : 'Watered the plants',
      memories: ['Reset to an earlier date', 'Haircut history', 'Moved house'][current.record]
    }[id];
    screen(target, caption);
  }

  function fromTemplate(id, caption) {
    open(caption);
    stage.append(document.getElementById(id).content.cloneNode(true));
  }

  // Fetch only the requested edition. Keep the current moment when switching devices.
  function film(edition) {
    const previous = stage.querySelector('video');
    const time = previous?.currentTime || 0;
    const playing = !previous || !previous.paused;
    open('Watch Time Since');
    for (const [key, label] of Object.entries({iphone: 'iPhone', ipad: 'iPad', duo: 'iPhone Duo'})) {
      tool(label, () => film(key), key === edition);
    }
    const video = document.createElement('video');
    video.playsInline = video.muted = video.controls = true;
    video.poster = '/media/' + edition + '.webp';
    video.src = '/media/' + edition + '.mp4';
    video.addEventListener('loadedmetadata', () => {
      if (time) video.currentTime = Math.min(time, video.duration - 0.1);
    }, {once: true});
    stage.append(video);
    const link = document.createElement('a');
    link.textContent = 'Open film ↗';
    link.href = video.src;
    link.target = '_blank';
    link.rel = 'noopener';
    tools.append(link);
    if (playing) video.play().catch(() => {}); // Native controls remain available.
  }

  document.addEventListener('click', event => {
    const b = event.target.closest('button, a');
    if (!b) return;
    const d = b.dataset;
    if (d.select || d.next) {
      const key = d.select || d.next;
      const index = d.next ? (current[key] + 1) % groups[key].count : Number(d.index);
      select(key, index);
      reveal(key, !!d.next);
    } else if (d.get !== undefined) {
      if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      fromTemplate('getApp', 'Get Time Since');
    } else if (d.film !== undefined) {
      event.preventDefault();
      const ratio = innerWidth / innerHeight;
      film(ratio > 1.85 ? 'duo' : ratio >= 1 ? 'ipad' : 'iphone');
    } else if (d.calendar !== undefined) {
      fromTemplate('calendar', 'Import from Calendar');
    } else if (d.widget !== undefined) {
      fromTemplate('widget' + current.focus, current.focus ? 'Events Overview · Home' : 'Two single counters');
      tool('Full screen', () => screen('widgets', 'Home Screen widgets'));
    } else if (d.open) {
      openExample(d.open);
    } else if (d.enlarge) {
      enlarge(document.getElementById(d.enlarge));
    } else if (b.matches('.crop') && b.closest('#catExamples, #widgetExample')) {
      enlarge(b.closest('#catExamples, #widgetExample'));
    } else if (d.zoom) {
      screen(d.zoom, b.getAttribute('aria-label')?.replace('Enlarge ', '') || 'Beach holiday',
        d.wide !== undefined && innerWidth > 820);
    } else if (b.matches('#plantScreen .crop')) {
      openExample('plantScreen');
    } else if (d.resetSheets !== undefined || b.getAttribute('href') === '#import') {
      followFragmentOnClick(b);
    }
  });

  function followFragmentOnClick(link) {
    select(link.hash === '#import' ? 'birthday' : 'record', 0);
  }
})();
