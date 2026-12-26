  /* ==========================================================================
   * mobile: swipe in the viewer, tap on thumbs (no tap-left/right zones)
   * ======================================================================== */
  function bindViewerSwipe(stage) {
    if (!stage || stage.dataset.rbSwipe) return;
    stage.dataset.rbSwipe = '1';
    let x0 = 0, y0 = 0, t0 = 0, tracking = false;
    const threshold = 56;
    stage.addEventListener('touchstart', (e) => {
      if (!VIEW.open || e.touches.length !== 1) return;
      if (VIEW.zoom.s > 1.001) return; // zoomed in: the finger pans, it does not page
      // Leave video controls, buttons and the info card alone.
      if (e.target.closest('.rb-vp-bar, .rb-btn-stack, .rb-card, button, input, a')) return;
      const t = e.touches[0];
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); tracking = true;
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (!tracking || !VIEW.open) { tracking = false; return; }
      tracking = false;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      if (Date.now() - t0 > 700) return;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) stepViewer(dx < 0 ? 1 : -1);
      else if (dy > threshold) closeViewer();
    }, { passive: true });
  }

  // A short tap on a thumb opens the viewer. Android long-press menus (Sideraven, Chrome) are blocked.
  function mobileThumbTap(container) {
    if (!container || container.dataset.rbTap) return;
    container.dataset.rbTap = '1';
    const killMenu = (e) => { e.preventDefault(); e.stopPropagation(); };
    container.addEventListener('contextmenu', killMenu, true);
    const img = container.querySelector('img');
    if (img) {
      img.setAttribute('draggable', 'false');
      img.addEventListener('contextmenu', killMenu, true);
    }
    const link = container.querySelector('a');
    if (link) link.addEventListener('contextmenu', killMenu, true);

    let sx = 0, sy = 0, t0 = 0, moved = false, opened = false;
    const open = (e) => {
      if (moved || opened || VIEW.open) return;
      opened = true;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      }
      openViewerFrom(container);
      setTimeout(() => { opened = false; }, 400);
    };
    container.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      sx = e.clientX; sy = e.clientY; t0 = Date.now(); moved = false; opened = false;
    }, { passive: true });
    container.addEventListener('pointermove', (e) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 14) moved = true;
    }, { passive: true });
    // Fast path: fire on lift, before the browser decides this is a long-press.
    container.addEventListener('pointerup', (e) => {
      if (moved || Date.now() - t0 > 420) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest && e.target.closest('.rb-vmute, .rb-why')) return;
      open(e);
    }, true);
    container.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('.rb-vmute, .rb-why')) return;
      if (VIEW.open) { e.preventDefault(); e.stopPropagation(); return; }
      if (moved) return;
      open(e);
    }, true);
  }

  /* ==========================================================================
   * toast
   * ======================================================================== */
  // kind: 'pink' (default), 'neutral', 'error'
  function showToast(message, kind, opts) {
    if (!message) return;
    if (kind === 'error') sfx('error');
    document.querySelectorAll('.rb-toast').forEach((t) => t.remove());
    const toast = el('div', 'rb-toast rb-root' +
      (kind === 'neutral' ? ' rb-toast-neutral' : kind === 'error' ? ' rb-toast-error' : ''));
    toast.appendChild(iconNode(kind === 'error' ? 'x' : kind === 'neutral' ? 'check' : 'heart', 16));
    toast.appendChild(el('span', null, message));
    if (opts && typeof opts.undo === 'function') {
      const ub = el('button', 'rb-toast-undo', 'Undo');
      ub.type = 'button';
      ub.addEventListener('click', (e) => { e.stopPropagation(); clearTimeout(tm); out(); opts.undo(); });
      toast.appendChild(ub);
    }
    const bar = el('span', 'rb-toast-bar');
    bar.style.animationDuration = settings.devToastMs + 'ms';
    toast.appendChild(bar);
    toast.setAttribute('popover', 'manual');
    document.body.appendChild(toast);
    // Popover puts the toast in the browser's top layer, above any z-index on the page.
    if (typeof toast.showPopover === 'function') {
      try { toast.showPopover(); } catch (e) { /* older browser: z-index fallback */ }
    }
    requestAnimationFrame(() => toast.classList.add('show'));
    // Hovering a toast pauses its countdown.
    let left = settings.devToastMs, started = 0, tm = 0;
    const out = () => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); };
    const arm = () => { started = Date.now(); tm = setTimeout(out, Math.max(300, left)); };
    toast.addEventListener('pointerenter', () => { clearTimeout(tm); left -= Date.now() - started; });
    toast.addEventListener('pointerleave', arm);
    arm();
  }

  /* ==========================================================================
   * tooltip: replaces the browser's own title= tooltips
   * ======================================================================== */
  const TIP = { node: null, text: null, host: null, timer: 0 };

  // The label also names controls that have no visible text of their own.
  function setTip(node, text) {
    node.setAttribute('data-rb-tip', text);
    node.setAttribute('aria-label', text);
  }
  function hideTip() {
    clearTimeout(TIP.timer);
    TIP.host = null;
    if (!TIP.node) return;
    TIP.node.classList.remove('show');
    if (TIP.node.hidePopover) { try { TIP.node.hidePopover(); } catch (e) { /* already closed */ } }
  }
  function showTip(host) {
    if (!host.isConnected) return;
    if (!TIP.node) {
      TIP.node = el('div', 'rb-tip rb-root');
      TIP.node.setAttribute('popover', 'manual');
      TIP.node.setAttribute('aria-hidden', 'true');
      TIP.text = document.createTextNode('');
      TIP.node.appendChild(TIP.text);
      document.body.appendChild(TIP.node);
    }
    const n = TIP.node;
    TIP.text.data = host.getAttribute('data-rb-tip');
    // The top layer keeps it above the viewer, also when a video is full screen.
    if (n.showPopover) { try { n.showPopover(); } catch (e) { /* older browser: z-index fallback */ } }
    const r = host.getBoundingClientRect();
    const x = r.left + r.width / 2 - n.offsetWidth / 2;
    const above = r.top - n.offsetHeight - 8;
    n.style.left = Math.max(8, Math.min(x, document.documentElement.clientWidth - n.offsetWidth - 8)) + 'px';
    n.style.top = (above >= 8 ? above : r.bottom + 8) + 'px';
    n.classList.add('show');
  }
  function bindTips() {
    if (MOBILE) return;
    const aim = (e) => {
      const host = e.target.closest && e.target.closest('[data-rb-tip]');
      if (host === TIP.host) return;
      hideTip();
      if (!host) return;
      TIP.host = host;
      TIP.timer = setTimeout(() => showTip(host), 400);
    };
    document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') aim(e); }, true);
    document.documentElement.addEventListener('pointerleave', hideTip);
    document.addEventListener('focusin', (e) => { if (e.target.matches('[data-rb-tip]:focus-visible')) aim(e); }, true);
    document.addEventListener('focusout', hideTip, true);
    ['pointerdown', 'keydown', 'wheel'].forEach((t) => window.addEventListener(t, hideTip, { capture: true, passive: true }));
  }

  function consume(e) {
    e.preventDefault();
    e.stopPropagation();
  }

