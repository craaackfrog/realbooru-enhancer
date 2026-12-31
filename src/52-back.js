  /* ==========================================================================
   * browser back (1.62.0): the back gesture, key or button closes what is open before it leaves the page.
   * Each open layer (viewer, its info sheet, palette, palette mode, settings page) has one history entry.
   * The entry is added on the tap that opens the layer: Chrome skips entries added without one.
   * ======================================================================== */
  const BACK = { n: 0, popping: false, timer: 0, leaving: false };

  const infoSheetOpen = () => MOBILE && VIEW.open && VIEW.backdrop.classList.contains('rb-info-open');

  function backDepth() {
    let n = VIEW.open ? 1 : 0;
    if (infoSheetOpen()) n++;
    if (PAL.open || (VIEW.open && VIEW.returnToPalette)) n += 1 + palDepth();
    return n;
  }

  function backStep() {
    if (infoSheetOpen()) toggleInfo();
    else if (VIEW.open) leaveViewer();
    else if (palDepth()) palBack();
    else closePalette();
  }

  // Call after a layer opens or closes.
  function syncBack() {
    if (BACK.popping) return;
    const want = backDepth();
    while (BACK.n < want) {
      // The page behind stays where it is when an entry goes away.
      if (!BACK.n) history.scrollRestoration = 'manual';
      BACK.n++;
      history.pushState({ rbBack: BACK.n }, '');
      history.scrollRestoration = 'auto';
    }
    clearTimeout(BACK.timer);
    // Later, so one layer can replace another, and so it never cancels a link that closes a layer.
    if (BACK.n > want) BACK.timer = setTimeout(dropBack, 60);
  }

  function dropBack() {
    const extra = BACK.n - backDepth();
    if (extra <= 0 || BACK.leaving || BACK.popping) return;
    BACK.popping = true;
    history.go(-extra);
  }

  function setupBack() {
    window.addEventListener('beforeunload', () => { BACK.leaving = true; setTimeout(() => { BACK.leaving = false; }, 3000); });
    window.addEventListener('pageshow', () => { BACK.leaving = false; syncBack(); });
    window.addEventListener('popstate', (e) => {
      BACK.n = (e.state && e.state.rbBack) || 0;
      if (BACK.popping) BACK.popping = false;
      else for (let i = backDepth(); i > BACK.n; i--) backStep();
      syncBack();
      if (!BACK.n) setTimeout(() => { if (!BACK.n) history.scrollRestoration = 'auto'; }, 100);
    });
    // A reload keeps the entries but closes the layers.
    BACK.n = (history.state && history.state.rbBack) || 0;
    syncBack();
  }

