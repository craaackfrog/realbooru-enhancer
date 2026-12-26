  function tagChip(name, type) {
    const chip = el('button', 'rb-tag rb-tag-link rb-tag-' + type);
    chip.type = 'button';
    const star = el('span', 'rb-tag-star');
    star.appendChild(iconNode('star', 11));
    chip.append(document.createTextNode(name.replace(/_/g, ' ')), star);
    chip.dataset.tag = canonTag(name);
    setTip(chip, 'Search ' + name.replace(/_/g, ' '));
    chip.classList.toggle('is-starred', isStarTag(name));
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.rb-tag-star')) { e.preventDefault(); toggleStarTag(name); return; }
      closeViewer();
      loadQueryInPalette(name);
    });
    // Touch has no hover: press and hold widens the chip.
    let timer = 0;
    chip.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      timer = setTimeout(() => chip.classList.add('show'), 450);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => chip.addEventListener(ev, () => clearTimeout(timer)));
    return chip;
  }

  function renderTagGroups(host, tags) {
    host.replaceChildren();
    TAG_GROUPS.forEach(([type, label]) => {
      const list = tags.filter((t) => t.type === type)
        .sort((x, y) => x.name.localeCompare(y.name));
      if (!list.length) return;
      const sec = el('section', 'rb-card-group');
      const h = el('h4', 'rb-card-group-title rb-tag-' + type);
      h.append(el('span', null, label), el('span', 'rb-card-count', String(list.length)));
      const row = el('div', 'rb-tags');
      list.forEach((t) => row.appendChild(tagChip(t.name, type)));
      sec.append(h, row);
      host.appendChild(sec);
    });
  }

  function renderComments(host, comments) {
    host.replaceChildren();
    const h = el('h4', 'rb-card-group-title');
    h.append(el('span', null, 'Comments'), el('span', 'rb-card-count', String(comments.length)));
    host.appendChild(h);
    if (!comments.length) {
      host.appendChild(el('div', 'rb-card-empty', 'No comments yet.'));
      return;
    }
    comments.forEach((c) => {
      const box = el('article', 'rb-comment');
      const top = el('div', 'rb-comment-top');
      top.append(el('span', 'rb-comment-author', c.author),
        el('span', 'rb-comment-meta', [c.date, c.score !== '' ? '★ ' + c.score : ''].filter(Boolean).join(' · ')));
      box.append(top, el('div', 'rb-comment-text', c.text));
      host.appendChild(box);
    });
  }

  // Card skeleton shared by the viewer (O) and the post page. onClose null = no close button.
  function cardShell(card, id, subText, onClose) {
    card.replaceChildren();
    const head = el('header', 'rb-card-head');
    const title = el('a', 'rb-card-title', 'Post #' + id);
    title.href = postPageUrl(id);
    const sub = el('div', 'rb-card-sub', subText);
    head.append(title, sub);
    if (onClose) {
      const x = el('button', 'rb-icon-btn rb-card-x');
      x.type = 'button';
      x.setAttribute('aria-label', 'Close details');
      x.innerHTML = icon('x', 16);
      x.addEventListener('click', onClose);
      head.appendChild(x);
    }
    const tagsHost = el('div', 'rb-card-tags');
    const comHost = el('div', 'rb-card-comments');
    const body = el('div', 'rb-card-body');
    body.append(tagsHost, comHost);
    card.append(head, body);
    return { sub, tagsHost, comHost, title };
  }

  function fillCard(sh, d) {
    if (d.title) sh.title.textContent = d.title;
    if (d.by) {
      const name = d.profile ? Object.assign(el('a', 'rb-card-user', d.by), { href: d.profile }) : d.by;
      sh.sub.replaceChildren(name, ' · ' + [d.date, d.score !== '' ? '★ ' + d.score : ''].filter(Boolean).join(' · '));
    }
    if (d.tags.length) renderTagGroups(sh.tagsHost, d.tags);
    renderComments(sh.comHost, d.comments);
  }

  function renderInfo() {
    const it = VIEW.items[VIEW.index];
    if (!it) { VIEW.info.replaceChildren(); return; }
    const sh = cardShell(VIEW.info, it.id, (it.video ? 'Video' : 'Image') + (isFav(it.id) ? ' · favorited' : ''), toggleInfo);
    sh.tagsHost.appendChild(el('div', 'rb-card-empty', 'Loading tags…'));
    sh.comHost.appendChild(el('div', 'rb-card-empty', 'Loading comments…'));
    const why = feedWhyCard(it.id);
    if (why) sh.tagsHost.before(why);
    if (!it.id) return;
    const id = it.id;
    const stale = () => { const cur = VIEW.items[VIEW.index]; return !cur || cur.id !== id; };
    fetchPostDetails(id).then((d) => { if (!stale()) fillCard(sh, d); })
      .catch(() => {
        if (stale()) return;
        sh.tagsHost.replaceChildren(el('div', 'rb-card-empty', 'Could not load tags.'));
        sh.comHost.replaceChildren(el('div', 'rb-card-empty', 'Could not load comments.'));
      });
  }

