  /* ---------- Info, backup, developer ---------- */
  const BACKUP_APP = 'realbooru-enhancer';
  const INFO_TEXT = "An opinionated and, arguably, rather bloated userscript to enhance Realbooru's gooning experience.\n\nProudly vibecoded by crackfrog, Grok and Claude.";
  const SHORTCUTS = [
    [['Shift', 'Space'], 'Open the palette'],
    [['`'], 'Panic: hide everything, press again to return (P works too)'],
    [['←', '→'], 'Move over the grid, or browse in the viewer'],
    [['Enter'], 'Open the selected post'],
    [['F'], 'Favorite'],
    [['O'], 'Post info card'],
    [['Space', 'K'], 'Play or pause a video'],
    [['J', 'L'], 'Skip 15 s back or forward'],
    [['M'], 'Mute'],
    [['+', '−', '0'], 'Zoom in, out, reset'],
    [['H'], 'Hide or show the header'],
    [['S'], 'Hide or show the tag sidebar'],
    [['Shift', 'D'], 'Open or close the drawer'],
    [['Esc'], 'Back or close'],
  ];

  function exportData() {
    const data = {};
    GM_listValues().forEach((k) => { if (!k.startsWith('rb_sync_')) data[k] = GM_getValue(k); });
    const blob = new Blob([jstr({ app: BACKUP_APP, version: VERSION, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'realbooru-enhancer-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast('Saved ' + Object.keys(data).length + ' items to a file.', 'neutral');
  }

  function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      let obj = null;
      try { obj = jparse(await f.text()); } catch (e) { obj = null; }
      if (!obj || obj.app !== BACKUP_APP || !obj.data || typeof obj.data !== 'object') {
        showToast('That is not a Realbooru Enhancer backup.', 'error');
        return;
      }
      const keys = Object.keys(obj.data).filter((k) => k in defaults || (k.startsWith('rb_') && !k.startsWith('rb_sync_')));
      if (!keys.length) { showToast('The backup holds nothing to load.', 'error'); return; }
      if (!window.confirm('Load ' + keys.length + ' items from this backup? It replaces what is stored now, and the page reloads.')) return;
      backupSettings(true);
      keys.forEach((k) => {
        const v = obj.data[k];
        if (PREF_KEYS_LIVE.includes(k)) setPref(k, typeof v === 'string' ? v : jstr(v));
        else GM_setValue(k, v);
      });
      cloudTouch();
      location.reload();
    });
    input.click();
  }

