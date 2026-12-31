  // Post page: the same card replaces the ad column. The page itself already holds the data.
  // Favorites page: the site lists favorites as bare <span class="thumb"> cells, so give them a grid.
  function isFavoritesPage() {
    const p = new URLSearchParams(location.search);
    return p.get('page') === 'favorites' && p.get('s') === 'view';
  }

  // More digs: any favorite with a matching tag puts one line of the group in the draw.
  const FAV_DIGS = [
    [/^(drinking_cum|gokkun|cum_in_nose|cum_out_of_nose|throatpie|throatpie_invitation|no_gag_reflex|gangbang_creampie)$/,
      'Your favorite fantasy ends with cum dripping from both nostrils.',
      'You get harder imagining a throat that never gags once.',
      'Overflowing loads rank higher than plot in your private ranking.'],
    [/^(fleshlight|fleshlight_insertion|horsecock_dildo)$/,
      'Your fleshlight has logged more hours than any real relationship.',
      'Horse cock size lives rent-free in your head every night.',
      'You fantasize about toys that could rearrange your insides.'],
    [/^(top_heavy|stretch_marks|mature_female|pregnant|lactation)$/,
      'Stretch marks and heavy tits outrank smooth skin in your head.',
      'You get off harder to milk than most people do to faces.',
      'Pregnant curves trigger more bookmarks than any other body type.'],
    [/^(maga_hat|israeli|jewish|muslim)$/,
      'Your kink folder mixes MAGA hats with religious symbols freely.',
      'Faith and flags somehow both make the fantasy cut for you.',
      'You star the oddest political and religious combinations without blinking.'],
  ];

  // Sassy one-liner from tag counts. Prefers scanned full tags (rb_fav_tags),
  // falls back to thumbnail titles. Fetish digs + contrast; no raw tag injection.
  function favSassyLine(items) {
    const n = items.length || 1;
    const map = favTagMap();
    // Per-post tag sets so each favorite counts once per fetish, not once per tag hit.
    const postTags = items.map((r) => {
      const id = String(r.id || '');
      let tags = (map[id] && map[id].length) ? map[id] : tagList(r.tags || '');
      // Normalize: lowercase snake already from tagList / scan.
      return tags.map((t) => String(t).toLowerCase());
    });
    // If the list has almost no tags (unsynced / unscanned page), mine the whole scan map.
    const tagHits = postTags.reduce((s, t) => s + t.length, 0);
    if (tagHits < Math.max(10, n) && map && typeof map === 'object') {
      Object.keys(map).forEach((id) => {
        const full = map[id];
        if (full && full.length) postTags.push(full.map((t) => String(t).toLowerCase()));
      });
    }
    const postsN = postTags.length || n;
    const postsWith = (re) => postTags.filter((tags) => tags.some((t) => re.test(t))).length;
    const has = (re, min) => postsWith(re) >= (min == null ? 1 : min);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const pct = (c) => Math.max(1, Math.round((c / postsN) * 100));

    const lines = [];
    const add = (...arr) => { arr.forEach((s) => { if (s) lines.push(s); }); };
    const one = (...arr) => { const a = arr.filter(Boolean); if (a.length) lines.push(pick(a)); };

    // --- fetish digs (unique posts; approved mean copy) ---
    const bbcN = postsWith(/^(bbc|owned_by_bbc)$|dark-skinned_male|black_male|^interracial$/);
    if (bbcN >= 1) {
      one(
        bbcN >= 15
          ? 'BBC shows up constantly. This isn’t a preference, it’s a religion.'
          : null,
        bbcN >= 6
          ? 'Love black dick, huh? The pile doesn’t lie.'
          : 'Interracial tags keep stacking. We noticed.',
        'This many BBC tags isn’t research. You want that dick in your mouth.',
        'Black cock shrine. You’re not browsing — you’re auditioning.',
        'Interracial folder this deep means one thing: you fantasize about being used.',
        'You didn’t favorite these for the plot. You want to choke on it.',
        'Your brain treats dark skin like a required filter setting.',
        'Half your fantasies start with the same melanin preference.',
        'You scroll past pale cock the way most people skip ads.',
        bbcN >= 8 ? (pct(bbcN) + '% of this shrine is black cock.') : null
      );
    }
    const dickN = postsWith(/huge_penis|big_penis|massive_penis|gigantic_penis|huge_cock|big_dick|big_cock/);
    if (dickN >= 2) {
      one(
        'Obsessed with huge dicks. Classic gooner tell.',
        'Cock size tags on repeat. Measuring yourself against a screen again?',
        'You’re not a critic. You’re a size queen with a right hand.',
        dickN >= 10
          ? 'Oversized dick tags everywhere. Compensating for something?'
          : 'Big dick posts on repeat. Subtlety died here.'
      );
    }
    const pregN = postsWith(/pregnant|pregnancy|impregnation|belly_bulge/);
    if (pregN >= 1) {
      one(
        'Pregnant porn in the stack. Breeding kink with no one to breed you.',
        'Knocked-up women and an empty bed.',
        'You get off on full bellies. Don’t hide behind “aesthetics.”',
        pregN >= 4
          ? 'Pregnant women. Multiple. How depraved do you need this to get?'
          : 'Into pregnant women? How depraved…'
      );
    }
    const knotN = postsWith(/horse_dildo|knotted|knotted_dildo|canine_dildo|animal_dildo|bad_dragon|(^|_)knot(_|$)/);
    if (knotN >= 1) {
      one(
        postsWith(/horse_dildo|bad_dragon|animal_dildo/) >= 1
          ? 'Horse cock tags. That’s not edgy — that’s a cry for help.'
          : 'Knotted toys in favorites. Human cock isn’t enough for you.',
        'Bad dragon in the pile. Your standards left the species.',
        'Knotted toys in the favorites. That’s a choice.',
        'Horse cock / bad dragon in the stash. Naughty doesn’t cover it.'
      );
    }
    const femN = postsWith(/femboy|(^|_)trap(_|$)|crossdress|girly|sissy/);
    if (femN >= 1) {
      one(
        'Femboys saved like a shopping list. We know what you’d do.',
        'Trap folder growing. Straight is doing a lot of work in your bio.',
        'You don’t “appreciate androgyny.” You want to fuck men in skirts.',
        femN >= 4
          ? 'Femboys all over the list. The “it’s just a phase” defense expired.'
          : 'Femboys in the collection. Bold of you.'
      );
    }
    const transN = postsWith(/transgender|trans_female|^trans$|1trans|shemale|dickgirl/);
    if (transN >= 1) {
      one(
        'Trans tags stacked. Curiosity expired a long time ago.',
        'You keep coming back to dickgirl posts.',
        'This isn’t allyship. It’s a fetish folder with better PR.',
        transN >= 5
          ? 'Trans tags keep piling up.'
          : 'Trans favorites in the mix. Not exactly subtle.'
      );
    }
    if (has(/ahegao|rolling_eyes|mind_break|eyes_rolling_back/, 1)) {
      one(
        'Ahegao count is not subtle. Neither are you.',
        'Eyes rolled back in half the stack. You want them broken. Cute.'
      );
    }
    const assN = postsWith(/pawg|huge_ass|fat_ass|big_ass|dumptruck|phat_ass|whooty|thick_ass|large_ass/);
    if (assN >= 3) {
      one(
        'Ass archive this large is a diagnosis.',
        'You’re not an “ass man.” You’re a face-down loser with a type.',
        'Hundreds of cheeks and still no one who knows your name.',
        assN >= 15
          ? 'Ass man. Obsessively. The algorithm already knows.'
          : 'Ass man. We can tell.'
      );
    }
    if (has(/milf|mature_female|stepmom/, 2)) {
      one(
        'MILFs. Predictable. Still valid.',
        'Mommy tags in the pile. Therapy would be cheaper. You chose this.'
      );
    }
    if (has(/onlyfans|fansly|onlyfans_model/, 3)) {
      one(
        'Paying with attention you’ll never convert into access.',
        'OnlyFans tags everywhere. Subscribing in your head, broke in real life.',
        'Model shrine. She’ll never know you exist. Keep scrolling.',
        'OnlyFans tags everywhere. Supporting the economy, I see.'
      );
    }
    if (has(/hairy_pussy|pubic_hair|(^|_)bush(_|$)|hairy_anus/, 2)) {
      one(
        'Hairy pussy on purpose. You’re not refined — you’re feral.',
        'Bush favorites. Natural, sure.',
        'Hairy pussy keeps showing up. Natural selection, or a type?'
      );
    }
    if (has(/hijab|hijabi/, 1)) {
      one(
        'Hijab in the porn folder. Forbidden is doing all the work for you.',
        'You don’t care about the culture. You care about the contrast.',
        'Hijab tags in the pile. Specific is an understatement.'
      );
    }
    if (has(/glory_hole|gloryhole/, 1)) {
      one(
        'Glory hole content. Anonymous mouth, zero standards. Fits.',
        'You favorited the fantasy of being a hole with no face.',
        'Glory hole content. Anonymous and desperate — fits.'
      );
    }
    if (has(/dildo|sex_toy|fleshlight|onahole/, 3) && knotN < 1) {
      one(
        'Toy tags stacked. Training for something that isn’t coming.',
        'Fleshlights and dildos saved. Practice partner: yourself. Always.',
        'Toys all over the favorites. Hands weren’t enough?'
      );
    }
    if (has(/webm|video|mp4/, 8)) {
      one(
        'Hours of video favorited. That’s not a hobby — that’s a second job you don’t get paid for.',
        'Mostly video. Commitment to the bit.'
      );
    }

    FAV_DIGS.forEach(([re, ...digs]) => { if (has(re)) one(...digs); });

    // --- contrast ---
    const soft = postsWith(/non-nude|sfw|clothed|cute|selfie/);
    const hard = postsWith(/bbc|ahegao|pregnant|knotted|femboy|glory_hole|mind_break|impregnation/);
    if (soft >= 3 && hard >= 3) {
      one(
        'Cute selfies next to extreme tags. The nice guy act is paper-thin.',
        'Wholesome and filthy in one pile. We see which one wins.',
        'Half of this is soft. The other half isn’t. Cute dual life.'
      );
    }
    const soloN = postsWith(/^solo$|solo_female|female_only/);
    const groupN = postsWith(/threesome|2girls|2boys|gangbang|mmf|ffm/);
    if (soloN >= 8 && groupN >= 2) {
      lines.push('Solo shrine with group tags mixed in. Can’t pick a lane.');
    }
    const bwcN = postsWith(/^bwc$/);
    if (bbcN >= 3 && bwcN >= 3) {
      lines.push('BBC and BWC both stocked. Equal-opportunity gooner.');
    }

    // Count fallbacks only when no dig matched — never dilute fetish lines.
    if (!lines.length) {
      one(
        postsN >= 200 ? 'Hundreds of favorites. The algorithm is tired of your cum-brain.' : null,
        postsN >= 200 ? 'Hundreds deep. The pile has a gravity well.' : null,
        postsN >= 100 ? 'Triple digits. Respect the addiction.' : null,
        postsN >= 40 ? 'Solid pile. Not even pretending anymore.' : null,
        'A modest little shrine. For now.'
      );
    }

    const habits = patternLines();
    if (habits.length && (!lines.length || Math.random() < 0.4)) return pick(habits);
    return pick(lines);
  }

  // Sticky search + type chips for the favorites page. Filters tiles by tag text, client-side.
  function buildFavBar(grid, total) {
    const bar = el('div', 'rb-fav-bar');
    const q = el('input', 'rb-fav-q');
    q.type = 'search'; q.placeholder = 'Search ' + total + ' favorites by tag\u2026';
    q.setAttribute('aria-label', 'Search favorites'); q.autocomplete = 'off';
    const n = el('span', 'rb-fav-n');
    const chips = el('div', 'rb-fav-chips');
    let kind = 'all';
    const btns = [['all', 'All'], ['video', 'Videos'], ['gif', 'GIFs']].map(([k, t]) => {
      const b = el('button', 'rb-fav-chip' + (k === 'all' ? ' on' : ''), t);
      b.type = 'button';
      b.onclick = () => { kind = k; btns.forEach((x) => x.classList.toggle('on', x === b)); apply(); place(); };
      return b;
    });
    chips.append(...btns);
    const slide = el('span', 'rb-fav-slide');
    const place = () => {
      const on = btns.find((x) => x.classList.contains('on'));
      if (!on || !on.offsetWidth) return;
      slide.style.width = on.offsetWidth + 'px';
      slide.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    };
    if (!moOff()) {
      chips.prepend(slide);
      chips.classList.add('rb-sl');
      requestAnimationFrame(() => { slide.style.transition = 'none'; place(); void slide.offsetWidth; slide.style.transition = ''; });
    }
    bar.append(iconNode('search', 22), q, n, el('span', 'rb-fav-kbd', '/'), chips);
    function apply() {
      const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0, all = 0;
      grid.querySelectorAll(':scope > span.thumb').forEach((s) => {
        const t = readThumb(s);
        const hay = String(t.tags || '').toLowerCase();
        const ok = terms.every((w) => hay.includes(w)) &&
          (kind === 'all' || (kind === 'video' ? t.video : t.gif));
        s.classList.toggle('rb-fav-dim', !ok);
        s.inert = !ok;
        all++;
        if (ok) shown++;
      });
      if (cursorEl && cursorEl.classList.contains('rb-fav-dim')) setCursor(null);
      n.textContent = (terms.length || kind !== 'all') ? shown + ' of ' + all : '';
    }
    q.addEventListener('input', apply);
    q.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { q.value = ''; q.blur(); apply(); }
    });
    let raf = 0;
    new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(apply); })
      .observe(grid, { childList: true });
    document.addEventListener('keydown', (e) => {
      const t = e.target;
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !document.body.contains(q)) return;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      e.preventDefault(); q.focus();
    });
    requestAnimationFrame(apply);
    return bar;
  }

