/* NYC Now share card: turns one result into a picture (1080 x 1350) with a link that reopens it.
   Source of truth: nycnow/shared/share.js. shared/sync.sh copies it to the hub root (/share.js) and the landlord app.
   The picture is drawn in the browser and goes nowhere until the person shares or saves it.
   NYCShare.open({ tool, title, big, unit, notes: [], date, source, url, short, text, file, pic }) */
(function () {
  if (window.NYCShare) return;
  var W = 1080, H = 1350, PAD = 76, GREEN = '#006c47', INK = '#0f1214', MUTE = '#545b61', box, run = 0, card = null, made = null, pic = '', back = null;

  var CSS = '.nns{box-sizing:border-box;width:min(420px,calc(100vw - 32px));max-height:calc(100dvh - 72px);margin:auto;padding:16px;border:0;border-radius:18px;background:var(--paper,#fff);color:var(--ink,#0f1214);overflow:auto;overscroll-behavior:contain;font-family:inherit}'
    + '.nns::backdrop{background:rgba(0,0,0,.62)}.nns *{box-sizing:border-box}'
    + '.nns-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px}.nns h2{margin:0;font-size:1.375rem;line-height:1.1;font-weight:830;font-stretch:82%}'
    + '.nns-x{display:grid;place-items:center;width:44px;height:44px;margin:-6px -6px -6px 0;border:0;border-radius:12px;background:none;color:inherit;cursor:pointer}'
    + '.nns-pic{display:grid;place-items:center;width:min(100%,calc((100dvh - 330px)*.8));min-width:180px;aspect-ratio:4/5;margin:0 auto 16px;border-radius:12px;overflow:hidden;background:' + GREEN + ';color:#fff;text-align:center;box-shadow:0 0 0 1px var(--rule,#d9dee1)}.nns-pic:has(img){background:#fff}'
    + '.nns-pic img{display:block;width:100%;height:100%}.nns-pic span{padding:16px}'
    + '.nns-go{display:grid;grid-template-columns:1fr 1fr;gap:10px}.nns-b[hidden]~.nns-b{grid-column:1/-1}.nns-b{min-height:50px;padding:0 12px;border:2px solid var(--ink,#0f1214);border-radius:12px;background:none;color:inherit;font:inherit;font-weight:750;cursor:pointer}'
    + '.nns-b.is-main{grid-column:1/-1;border-color:var(--c,' + GREEN + ');background:var(--c,' + GREEN + ');color:var(--on,#fff)}[data-mode=dark] .nns-b.is-main{border-color:var(--sel,#7fe0b6);background:var(--sel,#7fe0b6);color:var(--selt,#022317)}'
    + '.nns-b:disabled{opacity:.5;cursor:default}.nns-b[hidden],.nns-url[hidden]{display:none}.nns :focus-visible{outline:3px solid var(--deep,' + GREEN + ');outline-offset:2px}'
    + '.nns-say{min-height:1.5em;margin:10px 0 0;font-size:.9375rem;text-align:center}.nns-url{width:100%;min-height:44px;margin-top:8px;padding:0 10px;border:2px solid var(--ink,#0f1214);border-radius:10px;background:none;color:inherit;font:inherit}';

  function el(s) { return box.querySelector(s) }
  function say(t) { el('.nns-say').textContent = t }

  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement('dialog'); box.className = 'nns'; box.setAttribute('aria-labelledby', 'nns-h');
    box.innerHTML = '<div class="nns-top"><h2 id="nns-h">Share this result</h2><button type="button" class="nns-x" aria-label="Close"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 3l12 12M15 3L3 15"/></svg></button></div>'
      + '<div class="nns-pic"></div><div class="nns-go"><button type="button" class="nns-b is-main" data-do="share">Share</button><button type="button" class="nns-b" data-do="save">Save picture</button><button type="button" class="nns-b" data-do="copy">Copy link</button></div>'
      + '<input class="nns-url" readonly hidden aria-label="Link to this result"><p class="nns-say" role="status"></p>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      if (e.target === box) { var r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close(); return }
      if (e.target.closest('.nns-x')) return box.close();
      var b = e.target.closest('[data-do]'); if (b) ({ share: share, save: save, copy: copy })[b.dataset.do]();
    });
    box.addEventListener('close', function () { run++; if (pic) URL.revokeObjectURL(pic); pic = ''; made = null; el('.nns-pic').textContent = ''; if (back && back.isConnected) back.focus({ preventScroll: true }) });
  }

  function packed() { return { files: [made], text: card.text + '\n' + card.url } }
  function withPicture() { try { return !!(made && navigator.canShare && navigator.canShare(packed())) } catch (e) { return false } }
  function share() {
    say(''); var p;
    try { p = navigator.share(withPicture() ? packed() : { title: card.tool, text: card.text, url: card.url }) } catch (e) { p = Promise.reject(e) }
    p.catch(function (e) { if (!e || e.name !== 'AbortError') say('Sharing didn\'t open. Save the picture or copy the link instead.') });
  }
  function save() { var a = document.createElement('a'); a.href = pic; a.download = made.name; document.body.appendChild(a); a.click(); a.remove(); say('Picture saved.') }
  function copy() {
    function hand() { var i = el('.nns-url'); i.hidden = false; i.value = card.url; i.focus(); i.select(); say('Copy the link above.') }
    try { navigator.clipboard.writeText(card.url).then(function () { say('Link copied.') }, hand) } catch (e) { hand() }
  }

  /* ---------- the picture ---------- */
  function face() { return getComputedStyle(document.body).fontFamily || 'sans-serif' }
  function type(x, weight, size, narrow) { x.font = weight + ' ' + size + 'px ' + face(); if ('fontStretch' in x) x.fontStretch = narrow ? 'condensed' : 'normal' }
  function lines(x, t, wide) {
    var out = [], cur = ''; String(t).split(/\s+/).forEach(function (w) {
      while (x.measureText(w).width > wide && w.length > 1) { var n = w.length; while (n > 1 && x.measureText(w.slice(0, n)).width > wide) n--; if (cur) { out.push(cur); cur = '' } out.push(w.slice(0, n)); w = w.slice(n) }
      var next = cur ? cur + ' ' + w : w; if (cur && x.measureText(next).width > wide) { out.push(cur); cur = w } else cur = next;
    }); if (cur) out.push(cur); return out;
  }
  /* the largest size that fits in the lines allowed. Past the smallest size the text is cut with three dots. */
  function fit(x, t, weight, from, to, wide, most, narrow) {
    var s = from, L; for (; ; s -= 4) { type(x, weight, s, narrow); L = lines(x, t, wide); if (L.length <= most || s <= to) break }
    if (L.length > most) { L = L.slice(0, most); var z = L[most - 1]; while (z && x.measureText(z + '...').width > wide) z = z.slice(0, -1); L[most - 1] = z + '...' }
    return { s: s, L: L };
  }
  function image(src) { return new Promise(function (ok) { if (!src) return ok(null); var i = new Image(), t = setTimeout(function () { ok(null) }, 4000); i.onload = function () { clearTimeout(t); ok(i) }; i.onerror = function () { clearTimeout(t); ok(null) }; i.src = src }) }
  function fonts() { try { return Promise.race([Promise.all([document.fonts.load('850 100px ' + face()), document.fonts.load('500 30px ' + face())]), new Promise(function (r) { setTimeout(r, 2500) })]).catch(function () { }) } catch (e) { return Promise.resolve() } }

  function draw(c, obj) {
    var v = document.createElement('canvas'); v.width = W; v.height = H; var x = v.getContext('2d'), wide = W - PAD * 2, y, f;
    x.textBaseline = 'alphabetic';
    /* the white sheet is measured first, and the green takes what is left */
    type(x, 500, 32); var notes = []; c.notes.forEach(function (n) { notes = notes.concat(lines(x, n, wide)) });
    var sheet = 56 + notes.length * 43 + 30 + 40 + 76 + 48, top = H - sheet;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = GREEN; x.fillRect(0, 0, W, top);

    x.fillStyle = '#fff'; type(x, 850, 44, true); x.fillText('NYC Now', PAD, 112); x.textAlign = 'right'; x.fillText(c.tool, W - PAD, 112); x.textAlign = 'left';
    x.fillRect(PAD, 142, wide, 5);
    f = fit(x, c.title, 850, 84, 48, wide, 2, true); y = 160; f.L.forEach(function (l) { y += f.s * 1.04; x.fillText(l, PAD, y) });

    var u = fit(x, c.unit, 800, 58, 40, wide, 2, true), ub = top - 52; u.L.slice().reverse().forEach(function (l, i) { x.fillText(l, PAD, ub - i * u.s * 1.08) });
    var floor = ub - (u.L.length - 1) * u.s * 1.08 - u.s - (/,/.test(c.big) ? 62 : 24), room = floor - y - 48, big = Math.min(430, room / .74);
    type(x, 880, big, true); while (big > 120 && x.measureText(c.big).width > wide * (obj ? .6 : 1)) { big -= 8; type(x, 880, big, true) }
    var bw = x.measureText(c.big).width; x.fillText(c.big, PAD - big * .03, floor);
    if (obj) { var ow = wide - bw - 50, k = Math.min(ow / obj.naturalWidth, (room + 20) / obj.naturalHeight), w = obj.naturalWidth * k, h = obj.naturalHeight * k; if (w > 120) x.drawImage(obj, W - PAD - w, floor + 10 - h, w, h) }

    x.fillStyle = INK; type(x, 500, 32); y = top + 56 + 30; notes.forEach(function (l) { x.fillText(l, PAD, y); y += 43 });
    x.fillStyle = MUTE; f = fit(x, c.date + '. ' + c.source, 500, 27, 20, wide, 1); y = H - 48 - 76; x.fillText(f.L[0], PAD, y);
    x.fillStyle = GREEN; type(x, 850, 52, true); x.fillText(c.short, PAD, H - 52);
    return v;
  }

  function open(c) {
    if (!box) build(); var id = ++run; card = c; made = null; back = document.activeElement;
    var can = typeof navigator.share === 'function', s = el('[data-do=share]'), d = el('[data-do=save]'); s.hidden = !can; s.disabled = d.disabled = true; d.classList.toggle('is-main', !can);
    el('.nns-url').hidden = true; say(''); el('.nns-pic').innerHTML = '<span>Drawing the picture</span>';
    if (!box.open) box.showModal(); box.scrollTop = 0;
    Promise.all([image(c.pic), fonts()]).then(function (r) { return new Promise(function (ok, no) { draw(c, r[0]).toBlob(function (b) { if (b) ok(b); else no() }, 'image/png') }) }).then(function (b) {
      if (id !== run) return; made = new File([b], c.file, { type: 'image/png' }); pic = URL.createObjectURL(b);
      var i = new Image(); i.alt = [c.title + ':', c.big, c.unit + '.'].concat(c.notes, c.date + '.').join(' '); i.src = pic; el('.nns-pic').textContent = ''; el('.nns-pic').appendChild(i); s.disabled = d.disabled = false;
    }).catch(function () { if (id !== run) return; el('.nns-pic').innerHTML = '<span>The picture didn\'t draw. You can still share the link.</span>'; s.disabled = false });
  }
  window.NYCShare = { open: open };
})();
