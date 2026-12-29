// Saves the ticket as a picture, so it is in the phone's gallery when there is no internet at the door.
(() => {
  const t = document.querySelector('[data-ticket]'), save = document.querySelector('[data-save]'), print = document.querySelector('[data-print]');
  if (!t) return;
  save.hidden = false; print.hidden = false;
  print.addEventListener('click', () => window.print());
  const txt = (s) => t.querySelector(s)?.textContent.trim().replace(/\s+/g, ' ') || '';
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  save.addEventListener('click', async () => {
    const label = save.querySelector('span'), old = label.textContent;
    save.disabled = true; save.setAttribute('aria-busy', 'true');
    try {
      const W = 1080, H = 1920, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
      const qr = t.querySelector('svg.qr').cloneNode(true); qr.setAttribute('width', 620); qr.setAttribute('height', 620);
      const [logo, code] = await Promise.all([load(t.querySelector('.tk-brand img').src), load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(qr))}`), document.fonts.load('800 40px Cairo', 'ا'), document.fonts.load('800 40px Cairo', '0')]);
      const box = (X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill(); };
      const text = (s, y, size, color, weight = 700, max = 900) => {
        x.font = `${weight} ${size}px Cairo, Tahoma, sans-serif`; x.fillStyle = color; x.textAlign = 'center'; x.direction = 'rtl';
        const words = s.split(' '), rows = ['']; // wrap to the ticket's width
        for (const w of words) { const n = rows.length - 1, next = rows[n] ? `${rows[n]} ${w}` : w; if (x.measureText(next).width > max && rows[n]) rows.push(w); else rows[n] = next; }
        rows.forEach((l, i) => x.fillText(l, W / 2, y + i * size * 1.4));
        return y + rows.length * size * 1.4;
      };
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2c5fe0'); g.addColorStop(0.5, '#123b9b'); g.addColorStop(1, '#101c4d');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      box(40, 40, W - 80, H - 80, 60, 'rgba(255,255,255,.12)'); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.6)'; x.stroke();
      x.drawImage(logo, W / 2 - 95, 80, 190, 190);
      let y = text(txt('.tk-brand b'), 335, 46, '#fff', 800);
      y = text(`${txt('.tk-title b')}  ·  ${txt('.tk-level')}`, y, 34, '#ffc928');
      y = text(txt('.tk-course h2'), y + 24, 56, '#fff', 900);
      y = text(txt('.tk-who'), y, 36, '#d9d8ff', 600);
      y = text(txt('.tk-name b'), y + 14, 46, '#ffc928', 800);
      for (const d of t.querySelectorAll('.tk-facts dd')) y = text(d.textContent.trim(), y + 2, 35, '#fff', 600);
      x.setLineDash([16, 14]); x.strokeStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(80, y); x.lineTo(W - 80, y); x.stroke(); x.setLineDash([]);
      const size = Math.min(620, H - y - 330), top = y + 34;
      box(W / 2 - size / 2 - 18, top, size + 36, size + 36, 40, '#fff');
      x.imageSmoothingEnabled = false; x.drawImage(code, W / 2 - size / 2, top + 18, size, size);
      x.direction = 'ltr'; x.font = '900 76px Cairo'; x.fillStyle = '#ffc928'; x.fillText(`${txt('.tk-code b')}`, W / 2, top + size + 118); x.font = '700 34px Cairo'; x.fillStyle = '#d9d8ff'; x.fillText(txt('.tk-no b'), W / 2, top + size + 176);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png')), name = `${txt('.tk-no b').replace('#', '')}.png`;
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      label.textContent = 'حفظت التذكرة';
    } catch { label.textContent = 'خذ لقطة شاشة للتذكرة'; }
    save.disabled = false; save.removeAttribute('aria-busy');
    setTimeout(() => { label.textContent = old; }, 3000);
  });
})();
