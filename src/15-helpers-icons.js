  /* ==========================================================================
   * URLs and thumbnail helpers
   * ======================================================================== */
  function postPageUrl(id) {
    return location.origin + '/index.php?page=post&s=view&id=' + encodeURIComponent(id);
  }

  // Spaces separate tags, like the site's search box. The URL joins them with '+'.
  function queryTokens(q) {
    return String(q || '').trim().split(/\s+/).filter(Boolean);
  }

  function tagSearchUrl(tags) {
    return '/index.php?page=post&s=list&tags=' + queryTokens(tags).map(encodeURIComponent).join('+');
  }

  function getPostIdFromAlt(img) {
    const m = (img.getAttribute('alt') || '').match(/Image:\s*(\d+)/i);
    return m ? m[1] : null;
  }

  // Video thumbnails: blue border on the site, or tags webm/mp4/video.
  function mediaTags(img) {
    return String(img && (img.dataset.rbTags ?? img.getAttribute('title') ?? '') || '').toLowerCase();
  }
  function isVideoThumb(img) {
    // The browser rewrites #0000ff to rgb(0, 0, 255) once script touches img.style.
    if (/#0000ff|rgb\(0,\s*0,\s*255\)/i.test((img && img.getAttribute('style')) || '')) return true;
    const t = mediaTags(img);
    return /(^|[\s,_])(webm|mp4|video)([\s,_]|$)/.test(t) && !/(^|[\s,_])gif([\s,_]|$)/.test(t);
  }
  function isGifThumb(img) {
    const t = mediaTags(img);
    return /(^|[\s,_])(gif|animated_gif)([\s,_]|$)/.test(t) ||
      (/(^|[\s,_])animated([\s,_]|$)/.test(t) && !/(^|[\s,_])(webm|mp4|video)([\s,_]|$)/.test(t));
  }

  // Reads one grid cell: col.thumb / span.thumb (favorites use a[id=pNNN]).
  function readThumb(container) {
    const a = container.querySelector('a[href*="page=post"], a[id^="p"]') || container.querySelector('a');
    const img = container.querySelector('img');
    const href = (a && a.getAttribute('href')) || '';
    const m1 = href.match(/[?&]id=(\d+)/);
    const m2 = (container.id || '').match(/^s(\d+)$/);
    const m3 = a && (a.id || '').match(/^p(\d+)$/);
    let id = null;
    if (m1) id = m1[1];
    else if (m2) id = m2[1];
    else if (m3) id = m3[1];
    else if (img) id = getPostIdFromAlt(img);
    const tags = img ? (img.dataset.rbTags ?? img.getAttribute('title') ?? '') : '';
    return {
      el: container,
      id,
      thumb: img ? img.getAttribute('src') : null,
      tags,
      video: !!img && isVideoThumb(img),
      gif: !!img && isGifThumb(img),
    };
  }

  /* ==========================================================================
   * full-size resolution: ask the post page for the real file URL.
   * Replaces the old thumbnail -> .jpeg/.mp4 guessing, which broke PNG, WebP and WebM.
   * ======================================================================== */
  const fullCache = new Map();

  function parsePostPage(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    let src = null;

    const main = doc.querySelector('#image');
    if (main && main.tagName === 'IMG') src = main.getAttribute('src');

    if (!src) {
      const v = doc.querySelector('video');
      if (v) {
        const s = v.querySelector('source');
        src = v.getAttribute('src') || (s && s.getAttribute('src')) || null;
      }
    }

    if (!src) {
      const orig = [...doc.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Original');
      src = orig ? orig.getAttribute('href') : null;
    }

    if (!src) throw new Error('No full-size URL on post page');
    const url = new URL(src, location.origin).href;
    return { url, kind: /\.(mp4|webm)(\?|#|$)/i.test(url) ? 'video' : 'image' };
  }

  function resolveFull(id) {
    const key = String(id);
    if (!fullCache.has(key)) {
      const p = new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: 'GET',
          url: postPageUrl(key),
          timeout: 15000,
          onload: (r) => {
            try { resolve(parsePostPage(r.responseText)); } catch (e) { reject(e); }
          },
          onerror: () => reject(new Error('network error')),
          ontimeout: () => reject(new Error('timed out')),
        });
      }).catch((err) => {
        fullCache.delete(key); // allow a retry later
        throw err;
      });
      fullCache.set(key, p);
    }
    return fullCache.get(key);
  }

  /* ==========================================================================
   * icons (Lucide style, inline SVG, currentColor)
   * ======================================================================== */
  function icon(name, size) {
    size = size || 18;
    const paths = {
      x: '<path d="M18 6 6 18"/> <path d="m6 6 12 12"/>',
      star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
      heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
      search: '<circle cx="11" cy="11" r="8"/> <path d="m21 21-4.3-4.3"/>',
      cmd: '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
      tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/> <circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
      settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/> <circle cx="12" cy="12" r="3"/>',
      shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/> <path d="m18 2 4 4-4 4"/> <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/> <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/> <path d="m18 14 4 4-4 4"/>',
      image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/> <circle cx="9" cy="9" r="2"/> <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
      chevron: '<path d="m9 18 6-6-6-6"/>',
      back: '<path d="m15 18-6-6 6-6"/>',
      trash: '<path d="M3 6h18"/> <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/> <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/> <line x1="10" x2="10" y1="11" y2="17"/> <line x1="14" x2="14" y1="11" y2="17"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      play: '<polygon points="6 3 20 12 6 21 6 3"/>',
      info: '<circle cx="12" cy="12" r="10"/> <path d="M12 16v-4"/> <path d="M12 8h.01"/>',
      terminal: '<polyline points="4 17 10 11 4 5"/> <line x1="12" x2="20" y1="19" y2="19"/>',
      starOff: '<path d="M8.34 8.34 2 9.27l5 4.87L5.82 21 12 17.77 18.18 21l-.59-3.43"/> <path d="M18.42 12.76 22 9.27l-6.91-1L12 2l-1.78 3.6"/> <path d="m2 2 20 20"/>',
      pause: '<rect x="14" y="3" width="5" height="18" rx="1"/> <rect x="5" y="3" width="5" height="18" rx="1"/>',
      back15: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/> <path d="M3 3v5h5"/>',
      fwd15: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/> <path d="M21 3v5h-5"/>',
      maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/>',
      mute: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/> <line x1="22" x2="16" y1="9" y2="15"/> <line x1="16" x2="22" y1="9" y2="15"/>',
      volume: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/> <path d="M16 9a5 5 0 0 1 0 6"/> <path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
      menu: '<line x1="4" x2="20" y1="12" y2="12"/> <line x1="4" x2="20" y1="6" y2="6"/> <line x1="4" x2="20" y1="18" y2="18"/>',
      plus: '<path d="M5 12h14"/> <path d="M12 5v14"/>',
      minus: '<path d="M5 12h14"/>',
      user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/> <circle cx="12" cy="7" r="4"/>',
      pools: '<rect width="7" height="7" x="3" y="3" rx="1"/> <rect width="7" height="7" x="14" y="3" rx="1"/> <rect width="7" height="7" x="14" y="14" rx="1"/> <rect width="7" height="7" x="3" y="14" rx="1"/>',
      edit: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/> <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>',
      copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
      upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
      file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
      panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>',
      wand: '<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/>',
      erase: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
      constellation: '<circle cx="5" cy="17" r="2.5"/><circle cx="12" cy="6" r="2.5"/><circle cx="19" cy="15" r="2.5"/><path d="m6.4 14.9 4.2-6.8"/><path d="m13.6 7.9 3.8 5.2"/>',
      compass: '<circle cx="12" cy="12" r="10"/><path d="m16 8-2 6-6 2 2-6z"/>',
      pin: '<path d="M12 17v5"/><path d="M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.1-1.7l-1.8-.9a2 2 0 0 1-1.1-1.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
      refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
      palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
      type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
      keyboard: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01"/><path d="M10 8h.01"/><path d="M14 8h.01"/><path d="M18 8h.01"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/><path d="M7 16h10"/>',
      bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
      gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
      droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
      comment: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  }

  function iconNode(name, size, cls) {
    const t = document.createElement('template');
    t.innerHTML = icon(name, size);
    const node = t.content.firstElementChild;
    if (cls) node.setAttribute('class', cls);
    return node;
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }


