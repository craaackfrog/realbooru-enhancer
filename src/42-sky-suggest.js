  /* ==========================================================================
   * Sky suggestions (1.64.0): groups of tags that share favorites more often than chance, and names for them.
   * Everything is computed here, from the favorites list. Nothing is sent anywhere.
   * ======================================================================== */

  // Tags that say little about taste: counts of people, basic body and hair words, framing, file and site words.
  const SUG_GENERIC = new RegExp('^(?:' + [
    '\\d+\\+?(?:girl|boy|female|male|futa)s?.*', '(?:multiple|two|three)_.*', '(?:fe)?male(?:s|_only|_focus|_solo)?', 'solo.*', 'wom[ae]n', 'girls?', 'm[ae]n', 'boys?', 'couple', 'duo', 'group',
    'straight', 'hetero(?:sexual)?', 'sex', 'nsfw', 'porn(?:star)?', 'nude.*', 'naked.*', '.*_nude', 'topless.*', 'bottomless.*', 'nudity', 'undressed', 'exposed_.*', 'uncensored', 'erotic', 'sexy', 'hot', 'human', 'real(?:istic)?(?:_person)?',
    '(?:[a-z-]+_)*(?:breasts?|boobs?|tits?|ass|butt|buttocks|hair|eyes|skin|skinned(?:_(?:fe)?male)?|nipples?|areolae?|pussy|penis|testicles|balls|anus|labia|clitoris|thighs?|hips|legs?|feet|foot|toes|hands?|fingers?|nails|lips|face|ears?|nose|mouth|teeth|tongue|neck|shoulders?|arms?|armpits?|back|belly|stomach|navel|midriff|waist|body|figure|cleavage|knees|collarbone|eyebrows|eyelashes)',
    // "tan-skinned_woman", "plump_female": a look plus the word for a person. Acts and roles stay.
    '(?:[a-z_-]*(?:skinned|haired|dressed|clothed|breasted|bodied)|chubby|plump|curvy|white|black|asian|light|dark|pale|tan|caucasian|latina?|tattooed|nude|naked|clothed|busty|petite|slim|thick|pregnant|partially_clothed|japanese|korean|chinese)_(?:.*_)?(?:fe)?(?:male|man|woman|girl|boy)s?', '.*_only', '\\d*trans', 'trap', 'faceless.*', 'fem', 'femme', 'women?_.*',
    'vagina', 'vulva', 'pussy_slit', 'smug', 'labia.*', 'clitor.*', 'asshole', 'butthole', 'tummy', 'plump', 'hangers', 'underboob', 'sideboob', 'cellulite', 'acne', 'glands_of.*', 'belly_rolls', 'moles?', 'freckles', 'veins?', 'fingernails', 'toenails', 'eyelashes', 'intraracial', 'clothes', 'clothing', 'clothed', 'partially_.*', 'fully_.*', '(?:av|jav|porn)_.*', 'close_up', 'above', 'below', 'top', 'bottom', 'backside', 'foot_up', 'front', 'behind', 'side', 'laying.*', 'presenting.*', 'posing', 'pose', '.*_forward', 'accessories', 'jewelry', 'leg_up', 'legs_.*', 'arms_.*', 'moan.*', 'eye_contact', 'happy', 'laugh.*', 'talking',
    'blondes?', 'brunettes?', 'redheads?', 'gingers?', 'bust[ye].*', 'curvy.*', 'curvaceous', 'voluptuous', 'thick.*', 'chubby', 'slim.*', 'skinny', 'petite', 'feminine', 'hourglass.*', 'shaved', 'vaginal.*', 'penetration', 'erect.*', 'erection', 'genitals', 'mammal',
    'looking_.*', 'facing_.*', '.*_view', '.*_focus', 'view_.*', '.*_shot', 'close-?up', 'standing', 'sitting', 'lying.*', 'on_.*', 'from_.*', 'pov', 'smil(?:e|ing)', 'open_.*', 'closed_.*', 'indoors?', 'outdoors?', 'inside', 'outside', 'bed(?:room)?', 'room', 'wall', 'floor', 'white', 'black', 'vertical(?:_video)?', 'portrait',
    '.*video.*', '.*audio.*', 'webm', 'mp4', 'gif', 'animated.*', 'sound.*', 'loop.*', '.*res(?:olution)?', 'hd', '\\d+k?', '\\d+p', 'photo.*', 'image', 'tagme', 'source.*', 'text', 'english.*', 'watermark.*', 'logo', 'signature', 'username', 'url', 'twitter', 'x\\.com', 'onlyfans.*', 'instagram', 'tiktok', 'reddit', 'patreon', 'pornhub', 'manyvids', 'amateur', 'professional', 'model', 'female_model', 'censored', '.*_filter',
  ].join('|') + ')$');
  // Never suggested, whatever the counts say.
  const SUG_NEVER = /(?:^|_)(?:loli|shota|child|children|kid|kids|underage|toddler|teen|teens|teenager|young|younger|minor|schoolgirl)(?:_|$)/;

  const SUG_KEY = 'rb_sky_sug'; // { tags: blocked tags, groups: dismissed groups }
  function sugOff() {
    try {
      const v = jparse(GM_getValue(SUG_KEY, '{}'));
      const list = (x) => (Array.isArray(x) ? x.filter((s) => typeof s === 'string') : []);
      return { tags: list(v && v.tags), groups: list(v && v.groups) };
    } catch (e) { return { tags: [], groups: [] }; }
  }
  function sugSkip(kind, value) {
    const off = sugOff();
    off[kind] = [...new Set([...off[kind], value])].slice(-200);
    GM_setValue(SUG_KEY, jstr(off));
    SKY.sug = null;
  }

  // The groups worth suggesting now, best first: [{ tags, n }], where n counts favorites that carry two or more of the tags.
  function skySuggestions() {
    const N = FAVS.items.length;
    if (N < 20) return [];
    const off = sugOff(), blocked = new Set(off.tags), dismissed = off.groups.map((g) => g.split('|')), types = tagTypes();
    const linked = new Set(starLinks().flatMap((k) => k.split('|'))), stars = new Set(starTags());
    const useful = (t) => !linked.has(t) && !blocked.has(t) && !TASTE_SKIP.has(t) && /[a-z]{3}/.test(t) && !SUG_GENERIC.test(t) && !SUG_NEVER.test(t) && (!types[t] || types[t] === 'general');
    const has = new Map(); // tag -> the favorites that carry it
    FAVS.items.forEach((r, i) => new Set(favTagList(r)).forEach((t) => {
      if (!has.has(t)) has.set(t, new Set());
      has.get(t).add(i);
    }));
    const tags = [...has.keys()].filter((t) => { const n = has.get(t).size; return n >= 3 && n <= N * 0.12 && useful(t); })
      .sort((a, b) => has.get(b).size - has.get(a).size).slice(0, 500);
    const both = (a, b) => { let n = 0; const B = has.get(b); has.get(a).forEach((i) => { if (B.has(i)) n++; }); return n; };
    const words = new Map(tags.map((t) => [t, t.split(/[_-]/).filter((x) => x.length > 2).map((x) => x.replace(/(?:ing|s)$/, ''))]));
    const alike = (a, b) => words.get(a).some((x) => words.get(b).includes(x)); // two spellings of one idea
    const bond = new Map();
    const get = (a, b) => bond.get(a < b ? a + '|' + b : b + '|' + a) || 0;
    const pairs = [];
    for (let i = 0; i < tags.length; i++) {
      for (let j = i + 1; j < tags.length; j++) {
        const a = tags[i], b = tags[j], n = both(a, b);
        if (n < 3 || alike(a, b)) continue;
        // How far above chance they meet, from 0 to 1 (normalized pointwise mutual information).
        const s = Math.log((n * N) / (has.get(a).size * has.get(b).size)) / -Math.log(n / N);
        if (s < 0.35) continue;
        const v = s * Math.min(1, Math.log1p(n) / Math.log(9));
        bond.set(a < b ? a + '|' + b : b + '|' + a, v);
        pairs.push([a, b, v]);
      }
    }
    pairs.sort((p, q) => q[2] - p[2] || (p[0] < q[0] ? -1 : 1));
    const used = new Set(), out = [];
    pairs.forEach(([a, b]) => {
      if (used.has(a) || used.has(b)) return;
      const group = [a, b];
      while (group.length < 5) {
        let best = null, top = 0.28;
        tags.forEach((t) => {
          if (used.has(t) || group.some((g) => g === t || alike(g, t))) return;
          const v = group.reduce((x, g) => x + get(g, t), 0) / group.length + (stars.has(t) ? 0.05 : 0);
          if (v > top && group.filter((g) => get(g, t)).length > group.length / 2) { top = v; best = t; }
        });
        if (!best) break;
        group.push(best);
      }
      if (group.length < 3) return;
      group.forEach((t) => used.add(t));
      if (dismissed.some((d) => group.filter((t) => d.includes(t)).length * 2 > group.length)) return;
      const hits = new Map();
      group.forEach((t) => has.get(t).forEach((i) => hits.set(i, (hits.get(i) || 0) + 1)));
      const n = [...hits.values()].filter((x) => x > 1).length;
      let sum = 0;
      group.forEach((x, i) => group.slice(i + 1).forEach((y) => { sum += get(x, y); }));
      group.sort((x, y) => has.get(y).size - has.get(x).size);
      out.push({ tags: group, n, score: (sum / (group.length * (group.length - 1) / 2)) * Math.log1p(n) + 0.3 * group.filter((t) => stars.has(t)).length + (skyThemes(group).length ? 0.8 : 0) });
    });
    return out.sort((x, y) => y.score - x.score);
  }

  /* ---------- names ---------- */
  // Built from parts: a theme gives mock Latin, creatures and objects; every tag can also carry a sky word.
  const SKY_THEMES = [
    { re: /(?:^|_)(?:(?:deep)?throat|gag|swallow|blowjob|fellatio|oral|gokkun|drinking|drool|saliva|spit)/, latin: ['Gula Profunda', 'Gula Majoris', 'Fauces Minor', 'Silentium Magnum'], who: ['Serpent', 'Pelican', 'Funnel', 'Sword Swallower'], how: ['Gagless', 'Compliant', 'Bottomless', 'Speechless'],
      note: ['Visible to the naked eye. Frequently observed. Never refluxed.', 'Depth unknown. The line ran out.'] },
    { re: /(?:^|_)(?:matur|milf|mom|mother|gilf|stretch_mark|tiger_stripe|wife|cougar|sag)/, latin: ['Ursa Matura', 'Matrona Major', 'Voluptas Major', 'Domina Vetus'], who: ['Matron', 'She-Bear', 'Titaness', 'Settee'], how: ['Well-Worn', 'Seasoned', 'Unbothered', 'Distinguished'],
      note: ['An elder bear. She has earned every stripe.', 'Older than most stars, and better informed.'] },
    { re: /(?:^|_)(?:dildo|fleshlight|toy|vibrator|strap|machine|plug|silicone|doll)/, latin: ['Lux Carnea', 'Lascivia Minor', 'Machina Dulcis', 'Equus Silicis'], who: ['Sleeve', 'Stallion', 'Contraption', 'Toolbox'], how: ['Overworked', 'Rechargeable', 'Ambitious', 'Unlicensed'],
      note: ['Astronomers confirm: nothing that large should fit. It does.', 'Batteries not included in the survey.'] },
    { re: /(?:^|_)(?:anal|gape|twerk|bent|doggy|spread|thong|panties|squat|jiggle)/, latin: ['Luna Plena', 'Tergum Majus', 'Porta Australis', 'Gemini Posteriores'], who: ['Peach', 'Mare', 'Pendulum', 'Moon'], how: ['Restless', 'Unapologetic', 'Generous', 'Southern'],
      note: ['Rises late. Sets off alarms.', 'A full moon, regardless of the calendar.'] },
    { re: /(?:^|_)(?:cum|creampie|facial|bukkake|squirt|orgasm|ejac|wet|oil)/, latin: ['Via Lactea Altera', 'Fons Aeternus', 'Pluvia Alba', 'Diluvium Minor'], who: ['Fountain', 'Otter', 'Comet', 'Weather Front'], how: ['Unmopped', 'Overflowing', 'Punctual', 'Slippery'],
      note: ['A second milky way. Bring a towel.', 'Meteor shower expected. Cover the furniture.'] },
    { re: /(?:^|_)(?:bondage|bdsm|rope|collar|leash|choke|slap|spank|dominat|submis|latex|leather|femdom|rough)/, latin: ['Vincula Major', 'Catena Dulcis', 'Domina Ferrea', 'Nodus Gordianus'], who: ['Knot', 'Falcon', 'Governess', 'Hound'], how: ['Obedient', 'Tightly Wound', 'Strict', 'Patient'],
      note: ['Fixed in place. By request.', 'Does not move until told.'] },
    { re: /(?:^|_)(?:gangbang|threesome|orgy|double|group|foursome)/, latin: ['Concilium Plenum', 'Turba Felix', 'Corona Densa'], who: ['Committee', 'Swarm', 'Parliament', 'Queue'], how: ['Crowded', 'Overbooked', 'Cooperative', 'Well-Attended'],
      note: ['Too many bodies for a stable orbit. Nobody minds.'] },
    { re: /(?:^|_)(?:stocking|lingerie|heel|boots|fishnet|dress|skirt|corset|pantyhose|cosplay|uniform|glasses|makeup|lipstick|jewel|choker)/, latin: ['Vestis Brevis', 'Lyra Vestita', 'Cassiopeia Ornata'], who: ['Peacock', 'Seamstress', 'Magpie', 'Wardrobe'], how: ['Overdressed', 'Half-Buttoned', 'Immaculate', 'Expensive'],
      note: ['Dressed for a party that never needed clothes.'] },
    { re: /(?:^|_)(?:tattoo|pierc|goth|alt|punk|emo|dyed)/, latin: ['Corvus Pictus', 'Umbra Picta', 'Noctua Major'], who: ['Raven', 'Moth', 'Black Cat', 'Drummer'], how: ['Inked', 'Nocturnal', 'Moody', 'Well-Pierced'],
      note: ['Only visible in the dark. Prefers it that way.'] },
    { re: /(?:^|_)(?:lesbian|yuri|girl_on_girl|tribad|scissor|kiss)/, latin: ['Gemini Dulces', 'Sappho Major', 'Lyra Duplex'], who: ['Twins', 'Swans', 'Tangle', 'Duet'], how: ['Inseparable', 'Entwined', 'Mutual', 'Unhurried'],
      note: ['A binary system. Third parties may observe.'] },
    { re: /(?:^|_)(?:beach|pool|shower|bath|bikini|swim|public|car|kitchen|office|nature|couch|sofa|mirror|selfie|webcam|phone)/, latin: ['Speculum Vanum', 'Terra Cognita', 'Domus Aperta'], who: ['Neighbor', 'Lighthouse', 'Otter', 'Tourist'], how: ['Curious', 'Well-Lit', 'Misplaced', 'Off-Duty'],
      note: ['Location disclosed by the subject.'] },
  ];
  // These describe people, not acts. They only get the plain forms: no creatures and no jokes.
  const SKY_PLAIN = /(?:^|[_-])(?:bbc|bwc|(?:black|white|dark|pale|light)(?:[_-](?:skin(?:ned)?|(?:fe)?male|wom[ae]n|m[ae]n|girls?|boys?))|interracial|asian|japanese|chinese|korean|thai|filipina|indian|latina|latino|hispanic|brazilian|ebony|african|arab|arabic|israeli|jewish|jew|muslim|islam|hijab|christian|trans|transgender|futa|raceplay|caucasian|russian|ukrainian|mixed|maga)(?:[_-]|$)/;
  const SKY_BODY = ['Nebula', 'Belt', 'Impact Crater', 'Supernova', 'Meteor Shower', 'Crown', 'Cluster', 'Veil', 'Drift', 'Expanse', 'Arc', 'Eclipse'];
  const SKY_RANK = ['Major', 'Minor', 'Borealis', 'Australis'];
  const SKY_NOTES = ['Sighted {n} times, chiefly after midnight.', 'Observed {n} times. The observer blames the telescope.', 'Seen {n} times. Records do not say by accident.', 'Logged {n} times. Science required every one of them.', 'Returns every few nights. {n} sightings so far.'];
  const tagWords = (t) => t.replace(/_/g, ' ').replace(/(^|[ -])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(?:Bbc|Bwc|Milf|Gilf|Bdsm|Pawg|Maga)\b/g, (m) => m.toUpperCase());
  const skyThemes = (tags) => (tags.some((t) => SKY_PLAIN.test(t)) ? [] : SKY_THEMES.map((th) => [th, tags.filter((t) => th.re.test(t)).length]).filter((x) => x[1] * 3 >= tags.length).sort((a, b) => b[1] - a[1]).map((x) => x[0]));

  // Name number `turn` for these tags, main tag first. The same tags and turn always give the same name.
  function skyName(tags, turn = 0) {
    const h = hashStr([...tags].sort().join('|')), at = (list, salt) => list[(hashStr(salt + h) + turn) % list.length];
    const theme = skyThemes(tags)[0], short = tags.filter((t) => t.length <= 20 && t.split('_').length < 4);
    const fit = theme ? short.filter((t) => theme.re.test(t)) : [], from = fit.length ? fit : short.length ? short : tags;
    const tag = tagWords(from[(turn >> 1) % Math.min(3, from.length)]);
    const forms = theme
      ? [() => at(theme.latin, 'l'), () => 'The ' + tag + ' ' + at(SKY_BODY, 'b'), () => 'The ' + at(theme.how, 'h') + ' ' + at(theme.who, 'w')]
      : [() => 'The ' + tag + ' ' + at(SKY_BODY, 'b'), () => tag + ' ' + at(SKY_RANK, 'r')];
    return forms[(h + turn) % forms.length]();
  }
  function skyNote(tags, n) {
    const h = hashStr('note' + [...tags].sort().join('|')), theme = skyThemes(tags)[0];
    const pool = [...(theme ? theme.note : []), ...SKY_NOTES];
    return pool[theme && h % 3 ? h % theme.note.length : h % pool.length].replace('{n}', n);
  }
  // Two constellations never show the same generated name.
  function freeSkyName(tags, taken, turn = 0) {
    for (let i = turn; i < turn + 24; i++) { const name = skyName(tags, i); if (!taken.has(name)) return [name, i]; }
    return [skyName(tags, turn), turn];
  }

  /* ---------- the one suggestion on show ---------- */
  // Kept until the stars, links, favorites or blocked tags change, so opening the Sky twice does not count again.
  function currentSuggestion() {
    if (!settings.skySuggest) return null;
    const sig = [getPref(STAR_KEY, ''), getPref(LINK_KEY, ''), FAVS.items.length, Object.keys(favTagMap()).length, GM_getValue(SUG_KEY, '')].join('/');
    if (!SKY.sug || SKY.sug.sig !== sig) SKY.sug = { sig, best: skySuggestions()[0] || null, turn: 0, at: performance.now() + 700 };
    return SKY.sug.best;
  }
  // Which of its stars are joined: a chain around the middle, closed for some groups.
  const suggestionLinks = (tags) => tags.slice(1).map((t, i) => [tags[i], t]).concat(tags.length > 3 && hashStr(tags.join()) % 2 ? [[tags[tags.length - 1], tags[0]]] : []);

  // Stars, links, place and name in one go. The other stars stay where they are.
  function acceptSuggestion(tags, spots, name) {
    GM_setValue(STAR_KEY + '_prev', getPref(STAR_KEY, '[]'));
    setPref(STAR_KEY, jstr([...new Set([...starTags(), ...tags])]));
    starSetCache = null;
    const keys = suggestionLinks(tags).map((k) => [...k].sort().join('|'));
    setPref(LINK_KEY, jstr([...new Set([...starLinks(), ...keys])]));
    setPref(CUT_KEY, jstr(starCuts().filter((k) => !keys.includes(k))));
    const now = performance.now();
    tags.forEach((t, i) => {
      saveStarPos(t, ...spots[i]);
      if (SKY.layout) SKY.layout.pos.set(t, spots[i]);
      if (!SKY.seen.has(t)) { SKY.seen.add(t); SKY.grew.set(t, now + i * 160); }
    });
    if (SKY.layout) keys.forEach((k) => SKY.layout.edges.add(k));
    nameConstellation(tags, name);
    document.dispatchEvent(new CustomEvent('rb-stars'));
  }

  /* ---------- the Sky page of the palette ---------- */
  function openSkyView() {
    openSettingsView('sky');
    PAL.index = 0;
    renderPalette(true);
  }
  // The list beside the Sky: constellations, the suggestion, then stars without links.
  function skyRows() {
    const model = SKY.model = skyModel(), sug = currentSuggestion(), rows = [];
    const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    if (model.clusters.length || sug) rows.push({ kind: 'hdr', title: 'Constellations' });
    [...model.clusters].sort((a, b) => b.members.length - a.members.length || a.label.localeCompare(b.label)).forEach((cl) => rows.push({
      kind: 'const', id: 'const-' + cl.members[0].n, title: cl.label, sub: plural(cl.members.length, 'star'), ico: 'constellation', tint: cl.tint, members: cl.members.map((st) => st.n),
    }));
    if (sug) rows.push({ kind: 'const', id: 'const-new', title: SKY.sug.name || (SKY.sug.name = suggestionName(model)), sub: 'Suggested', ico: 'constellation', dashed: true, members: sug.tags });
    const lone = model.stars.filter((st) => !model.clusters.some((cl) => cl.members.includes(st))).sort((a, b) => b.fav - a.fav);
    if (lone.length) rows.push({ kind: 'hdr', title: 'Single stars' });
    lone.forEach((st) => rows.push({ kind: 'const', id: 'star-' + st.n, title: st.n.replace(/_/g, ' '), sub: plural(st.fav, 'favorite'), ico: 'star', members: [st.n] }));
    if (!rows.length) rows.push({ kind: 'empty', title: 'No stars yet. Star a tag to start your Sky.' });
    return rows;
  }
  function suggestionName(model) {
    const [name, turn] = freeSkyName(SKY.sug.best.tags, new Set(model.clusters.map((cl) => cl.label)), SKY.sug.turn);
    SKY.sug.turn = turn;
    return name;
  }
  // A name changed inside the Sky: only its row is written again, so the Sky keeps running.
  function renameSkyRow(member, title) {
    if (PAL.settingsView !== 'sky') return;
    const i = PAL.rows.findIndex((r) => r.members && r.members.includes(member));
    if (i < 0) return;
    PAL.rows[i].title = title;
    PAL.list.querySelectorAll('.ds-row')[i].querySelector('.ds-row-title').textContent = title;
  }

  // What the palette shows before you open the Sky.
  function renderSkySummary(d) {
    const { stars, clusters, edges } = skyModel(), top = [...stars].sort((a, b) => b.fav - a.fav)[0];
    d.appendChild(el('div', 'ds-detail-title', 'Favorite Constellation'));
    d.appendChild(el('p', null, stars.length ? clusters.length + (clusters.length === 1 ? ' constellation' : ' constellations') + ' from ' + stars.length + (stars.length === 1 ? ' star' : ' stars') + '.' : 'Star a tag and it shows up here.'));
    d.appendChild(skyChart({ stars, clusters, edges }));
    const facts = el('div', 'rb-sky-facts');
    const fact = (label, value) => facts.append(el('span', null, label), el('b', null, value));
    const big = [...clusters].sort((a, b) => b.members.length - a.members.length)[0];
    if (big) fact('Largest', big.label);
    if (top && top.fav) fact('Brightest', top.n.replace(/_/g, ' '));
    const sug = currentSuggestion();
    if (sug) fact('Suggested', SKY.sug.name || (SKY.sug.name = suggestionName({ clusters })));
    d.appendChild(facts);
    const bar = el('div', 'ds-detail-actions'), go = el('button', 'rb-btn', 'Open the Sky');
    go.type = 'button';
    go.addEventListener('click', openSkyView);
    bar.append(go);
    d.appendChild(bar);
  }
  // A still, small copy of the Sky, scaled to hold every star.
  function skyChart({ stars, clusters, edges }) {
    const box = el('div', 'ds-preview stage rb-sky-chart'), cv = box.appendChild(el('canvas')), W = 640, H = 360, c = cv.getContext('2d');
    cv.width = W;
    cv.height = H;
    const antique = antiqueSky();
    const pal = skyPalette(new Date()), g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgbStr(pal.top));
    g.addColorStop(1, rgbStr(pal.bot));
    c.fillStyle = g;
    if (antique) c.drawImage(vellum(), 300, 120, 960, 540, 0, 0, W, H);
    else c.fillRect(0, 0, W, H);
    if (!stars.length) return box;
    const xs = stars.map((s) => s.nx), ys = stars.map((s) => s.ny), x0 = Math.min(...xs), y0 = Math.min(...ys);
    const kx = Math.max(0.3, Math.max(...xs) - x0), ky = Math.max(0.3, Math.max(...ys) - y0);
    const at = (s) => [50 + ((s.nx - x0) / kx) * (W - 100), 45 + ((s.ny - y0) / ky) * (H - 90)];
    if (antique) clusters.forEach((cl) => mapWash(c, mapRegion(cl.members.map(at), hashStr(cl.members[0].n), 20).path, cl.tint, 1));
    c.strokeStyle = antique ? MAP_PEN : 'rgba(200,214,255,.5)';
    c.lineWidth = 2;
    edges.forEach((e) => { c.beginPath(); c.moveTo(...at(e.a)); c.lineTo(...at(e.b)); c.stroke(); });
    stars.forEach((s) => {
      const [x, y] = at(s), R = 3 + 3 * s.bright;
      if (antique) { mapStar(c, x, y, R * 2, MAP_PEN, 1); return; }
      skyGlow(c, x, y, R * 5, hexToRgb(s.tint), 0.5);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(x, y, R, 0, TAU);
      c.fill();
    });
    return box;
  }
