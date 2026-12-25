// ==UserScript==
// @name         Realbooru Enhancer
// @namespace    http://tampermonkey.net/
// @version      1.59.0
// @description  A personal feed on the home page, full-size viewer, keyboard navigation, favorites, shake-to-preview, infinite scroll, an upload drawer (Shift+D), a command palette (Shift+Space) and a touch-friendly mobile mode for Realbooru
// @author       crackfrog
// @updateURL    https://raw.githubusercontent.com/craaackfrog/realbooru-enhancer/main/dist/realbooru-enhancer.user.js
// @downloadURL  https://raw.githubusercontent.com/craaackfrog/realbooru-enhancer/main/dist/realbooru-enhancer.user.js
// @match        https://realbooru.com/*
// @match        https://www.realbooru.com/*
// @connect      realbooru.com
// @connect      www.realbooru.com
// @connect      workers.dev
// @icon         https://www.google.com/s2/favicons?sz=64&domain=realbooru.com
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_xmlhttpRequest
// @run-at       document-end
// ==/UserScript==

(function () {
  'use strict';

  if (window.__rbEnhancerLoaded) return;
  window.__rbEnhancerLoaded = true;

  const VERSION = '1.59.0';

  // Mobile mode (1.51.0): touch layout, swipe viewer, tap-to-open thumbs. No palette, drawer or floating buttons.
  // Auto-detects phones and tablets. Force it with ?rbmobile=1 (on) or ?rbmobile=0 (off) once; the choice is remembered.
  const MOBILE = (() => {
    try {
      const q = new URLSearchParams(location.search).get('rbmobile');
      if (q === '1' || q === '0') localStorage.setItem('rbe:mobile', q);
      const forced = localStorage.getItem('rbe:mobile');
      if (forced === '1') return true;
      if (forced === '0') return false;
    } catch (e) { /* storage blocked: fall through to detection */ }
    try {
      if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) return true;
      return window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches;
    } catch (e) { return false; }
  })();

  // Realbooru pages load Prototype.js. It adds Array.prototype.toJSON, which makes JSON.stringify([...]) return a
  // quoted string, and it replaces Array.from. These helpers keep storage and loops correct on those pages.
  function jstr(v, replacer, space) {
    const ta = Array.prototype.toJSON;
    try {
      if (ta) delete Array.prototype.toJSON;
      return JSON.stringify(v, replacer, space);
    } finally { if (ta) Array.prototype.toJSON = ta; }
  }
  // Also repairs a value that an earlier build saved double-encoded (a JSON string that holds JSON).
  function jparse(text) {
    const r = JSON.parse(text);
    if (typeof r === 'string' && /^\s*[\[{]/.test(r)) { try { return JSON.parse(r); } catch (e) { return r; } }
    return r;
  }
  function mapN(n, fn) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(fn(i));
    return out;
  }

