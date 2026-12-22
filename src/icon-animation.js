(function () {
  'use strict';

  const stage = document.getElementById('icon-animation');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!stage.showModal || !ctx) return;

  const { convert } = window.MathematicalStr;
  const font = '200px "MathematicalStr Serif", "MathematicalStr Math", "Cambria Math", "STIX Two Math", serif';
  const mix = (a, b, u) => a + (b - a) * u;

  function ease(t) {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  }

  // 書体ごとの余白の差を除いて、文字の輪郭を中央にそろえる。
  function letter(text, size, color) {
    ctx.save();
    ctx.font = font;
    const metrics = ctx.measureText(text);
    const w = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const h = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    const scale = size / Math.max(w, h, 1);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.fillText(text, metrics.actualBoundingBoxLeft - w / 2, metrics.actualBoundingBoxAscent - h / 2);
    ctx.restore();
  }

  function caption(text, y, color) {
    ctx.save();
    ctx.font = '600 30px system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, 0, y);
    ctx.restore();
  }

  function bind(selector, description, letters, duration, draw) {
    const button = document.querySelector(selector);
    const icon = button.querySelector('img');
    function enable() {
      if (icon.naturalWidth) button.disabled = false;
    }
    if (icon.complete) enable();
    else icon.addEventListener('load', enable, { once: true });
    button.addEventListener('click', (event) => {
      if (stage.open) return;
      // 変換結果と同じフォントを再生時に読み込む。失敗時は端末のフォントを使う。
      document.fonts.load(font, letters.join('')).catch(() => {});
      const rect = icon.getBoundingClientRect();
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const reduced = motion.matches;
      const controller = new AbortController();
      const { signal } = controller;
      stage.setAttribute('aria-label', description);
      stage.classList.toggle('from-pointer', event.detail > 0);
      stage.showModal();
      const { clientWidth: w, clientHeight: h } = canvas;
      const density = Math.min(window.devicePixelRatio, 2, 2880 / Math.max(w, h));
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      const zoom = Math.min(w / 640, h / 520, 1);
      icon.style.visibility = 'hidden';
      stage.addEventListener('click', stop, { signal });
      stage.addEventListener('cancel', stop, { signal });
      stage.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Tab') stop();
        },
        { signal },
      );
      motion.addEventListener('change', stop, { signal });
      document.addEventListener('visibilitychange', stop, { signal });
      const { scrollX, scrollY } = window;
      window.addEventListener(
        'scroll',
        () => {
          if (window.scrollX !== scrollX || window.scrollY !== scrollY) stop();
        },
        { signal },
      );
      for (const type of ['pagehide', 'resize', 'orientationchange']) window.addEventListener(type, stop, { signal });

      let frame;
      let timer;
      const start = performance.now();
      tick(start);

      function tick(now) {
        const t = Math.max(0, (now - start) / 1000);
        if (t >= (reduced ? 1.8 : duration)) return stop();
        const amount = reduced ? 1 : ease(Math.min(t, duration - t) / 0.36);
        const x = mix(rect.left + rect.width / 2, w / 2, amount);
        const y = mix(rect.top + rect.height / 2, h / 2, amount);
        const scale = mix(rect.width / 400, zoom, amount) * density;
        stage.style.backgroundColor = 'rgba(255,255,255,' + amount + ')';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.setTransform(scale, 0, 0, scale, x * density, y * density);
        draw(icon, t, reduced);
        ctx.restore();
        if (reduced && document.fonts.status === 'loaded') {
          timer = setTimeout(stop, 1800 - t * 1000);
        } else {
          frame = requestAnimationFrame(tick);
        }
      }

      function stop() {
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        controller.abort();
        icon.style.removeProperty('visibility');
        stage.close();
        canvas.width = 0;
      }
    });
  }

  const forms = ['bold', 'fraktur', 'double-struck', 'bold-script'].map((style) => convert('A', style));
  const names = ['Bold', 'Fraktur', 'Double-Struck', 'Bold Script'];
  bind('#logo', 'Aが太字、フラクトゥール、白抜き、太字の筆記体に変化します', forms, 4.2, drawLogo);

  function drawLogo(icon, t, reduced) {
    if (reduced) {
      forms.forEach((text, i) => {
        ctx.save();
        ctx.translate((i % 2 ? 1 : -1) * 154, (i < 2 ? -1 : 1) * 120 - 20);
        letter(text, 136, '#141e41');
        caption(names[i], 112, '#385699');
        ctx.restore();
      });
      return;
    }

    // 光の線が通ったところから次の書体に切り替える。
    const phase = Math.min(4, Math.floor((t - 0.4) / 0.78));
    const u = ease((t - 0.4 - phase * 0.78) / 0.32);
    const y = mix(-212, 212, u);
    function paint(index, top, bottom) {
      if (bottom <= top) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-220, top, 440, bottom - top);
      ctx.clip();
      if (index < 0 || index >= forms.length) {
        ctx.drawImage(icon, -200, -200, 400, 400);
      } else {
        ctx.translate(0, -26);
        letter(forms[index], 270, '#141e41');
        caption(names[index], 194, '#385699');
      }
      ctx.restore();
    }
    paint(phase - 1, y, 212);
    paint(phase, -212, y);
    if (u > 0 && u < 1) {
      const span = 200 * Math.sin(Math.PI * u);
      const light = ctx.createLinearGradient(-span, 0, span, 0);
      light.addColorStop(0, '#4263f000');
      light.addColorStop(0.5, '#4263f0');
      light.addColorStop(1, '#4263f000');
      ctx.fillStyle = light;
      ctx.fillRect(-span, y - 2, 2 * span, 4);
    }
  }
})();
