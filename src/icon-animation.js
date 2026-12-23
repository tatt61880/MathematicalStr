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
  function letter(text, size, color, maxWidth = size) {
    ctx.save();
    ctx.font = font;
    const metrics = ctx.measureText(text);
    const w = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const h = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    const scale = Math.min(size / Math.max(h, 1), maxWidth / Math.max(w, 1));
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
    lightBar(u, y, 200);
  }

  function lightBar(u, y, radius) {
    if (u > 0 && u < 1) {
      const span = radius * Math.sin(Math.PI * u);
      const light = ctx.createLinearGradient(-span, 0, span, 0);
      light.addColorStop(0, '#4263f000');
      light.addColorStop(0.5, '#4263f0');
      light.addColorStop(1, '#4263f000');
      ctx.fillStyle = light;
      ctx.fillRect(-span, y - 2, 2 * span, 4);
    }
  }

  // 今回は黄色から緑までの4体が変身する。
  const cast = [
    ['script', '筆記体', ['#bcaf00', '#a99900', '#895f00']],
    ['bold', '太字', ['#487ebb', '#4074ad', '#080973']],
    ['italic', '斜体', ['#03bcbc', '#02acad', '#006167']],
    ['double-struck', '白抜き', ['#04bd04', '#00ac0a', '#006019']],
  ];
  const orange = ['#ee8707', '#da7500', '#8f4200'];
  const brown = ['#a06434', '#854419', '#4a280c'];
  const letters = cast.map(([style]) => convert('T', style));
  const showTime = 8.6;
  bind('.profile-icon', '黄色、青、水色、緑の4体が筆記体、太字、斜体、白抜きのTに変身します', letters, showTime, drawAuthor);

  // 頭と胴の厚みを1とし、すべてのTを同じ視点から透視投影する。
  function character([front, side, ink], x, y, size, camera) {
    const { center, eye, distance } = camera;
    function point(a, b, z = 0.5) {
      const k = distance / (distance - size * (z - a) * Math.SQRT1_2);
      return [center + (x - center + size * (a + z) * Math.SQRT1_2) * k, eye + (y + size * b - eye) * k];
    }
    function face(color, ...points) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...point(...p));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = size * 0.016;
    face('#918845', [0.5, 0], [0.5, 0, 0.16], [0.92, 1, 0.16], [0.92, 1]);
    ctx.lineWidth = size * 0.032;
    if (eye > y) {
      for (const a of [-1.5, 0.5]) face(side, [a, 0], [a + 1, 0], [a + 1, 0, -0.5], [a, 0, -0.5]);
    }
    if (eye > y + size) face(side, [-0.5, 1], [0.5, 1], [0.5, 1, -0.5], [-0.5, 1, -0.5]);
    face(side, [-0.5, 0], [-0.5, 1], [-0.5, 1, -0.5], [-0.5, 0, -0.5]);
    ctx.lineWidth = size * 0.016;
    face('#ffff8a', [-0.5, 0], [-0.5, 0, 0.16], [-0.92, 1, 0.16], [-0.92, 1]);
    ctx.lineWidth = size * 0.032;
    face(side, [-1.5, -1], [-1.5, 0], [-1.5, 0, -0.5], [-1.5, -1, -0.5]);
    if (eye < y - size) {
      ctx.lineWidth = size * 0.008;
      face(front, [-1.5, -1], [1.5, -1], [1.5, -1, -0.5], [-1.5, -1, -0.5]);
      ctx.lineWidth = size * 0.032;
    }
    face(front, [-1.5, -1], [1.5, -1], [1.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1], [-0.5, 0], [-1.5, 0]);
    ctx.lineWidth = size * 0.014;
    face('#bbbb5d', [-1.5, -0.79], [-1.5, -0.4], [-1.5, -0.4, 0.18], [-1.5, -0.79, 0.18]);
    for (const a of [-0.5, 0.1]) face('#bbbb5d', [a, 1, 0.72], [a + 0.4, 1, 0.72], [a + 0.4, 0.5, 0.72], [a, 0.5, 0.72]);
    for (const a of [-0.79, 0.79]) face(ink, [a - 0.085, -0.74], [a + 0.085, -0.74], [a + 0.085, -0.37], [a - 0.085, -0.37]);
    ctx.lineWidth = size * 0.044;
    ctx.beginPath();
    ctx.moveTo(...point(-0.24, -0.24));
    ctx.quadraticCurveTo(...point(0, -0.01), ...point(0.24, -0.24));
    ctx.stroke();
  }

  function drawAuthor(icon, elapsed, reduced) {
    const t = reduced ? showTime / 2 : Math.min(elapsed, showTime - elapsed);
    const reveal = ease((t - 0.16) / 0.2);
    if (!reveal) {
      ctx.drawImage(icon, -200, -200, 400, 400);
      return;
    }

    // アイコンの外まで視野を広げ、黄色いTの全身を見せてから横に並ぶ。
    const pull = ease((t - 0.36) / 0.74);
    const spread = ease((t - 1.32) / 0.7);
    const level = ease((t - 1.8) / 0.52);
    const width = mix(200, 320, pull);
    const height = mix(200, 216, pull);
    ctx.beginPath();
    ctx.rect(-width, -height, 2 * width, 2 * height);
    ctx.clip();

    ctx.fillStyle = 'rgba(237,244,251,' + pull + ')';
    ctx.fillRect(-width, -height, 2 * width, 2 * height);

    // 上下の2体はフレームの外に続く。間の4体だけを抜き出す。
    // AtCoderの実力差400での勝率比にちなみ、1段上がるごとに体積を1/6にする。
    const ratio = Math.cbrt(1 / 6);
    // 原画の頭の角と足元に透視投影を合わせ、引きの画面へ連続的に移る。
    const center = mix(14.5, 0, pull);
    const camera = { center, eye: mix(-135, -80, pull), distance: mix(980, 1380, pull) };
    let unit = mix(102 / ratio, 100, pull);
    let bottom = mix(160, 0, pull) + 2 * unit;
    const aboveEye = [];
    character(orange, center, bottom + unit / ratio, unit / ratio, camera);
    cast.forEach(([, label, colors], i) => {
      const ink = colors[2];
      const x = mix(center, [-150, 85, 213, 287][i], spread);
      const y = mix(bottom, 60, level) - unit;
      const phase = t - 2.53 - i * 0.27;
      const progress = ease(phase / 0.36);
      const sweep = mix(y - 1.1 * unit - 8, 130, progress);

      // 接地面が目線より高いときは、上の足元を描いてから下の頭を重ねる。
      if (level === 0 && y - unit < camera.eye) {
        aboveEye.push([colors, x, y, unit]);
      } else if (phase < 0.36) {
        ctx.save();
        if (phase > 0) {
          ctx.beginPath();
          ctx.rect(-width, sweep, 2 * width, height - sweep);
          ctx.clip();
        }
        character(colors, x, y, unit, camera);
        ctx.restore();
      }
      if (phase > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-width, -height, 2 * width, height + sweep);
        ctx.clip();
        // 元の体の高さと足元を保ち、横に広い筆記体には余白を多く取る。
        const column = [-153, 60, 173, 262][i];
        const letterX = mix(x, column, ease((phase - 0.1) / 0.26));
        ctx.translate(column, 0);
        caption(label, 102, ink);
        ctx.translate(letterX - column, y);
        letter(letters[i], 2 * unit, ink, 2.8 * unit);
        ctx.restore();
        ctx.save();
        ctx.translate(letterX, 0);
        lightBar(progress, sweep, Math.min(width - Math.abs(letterX), Math.max(1.8 * unit, 60)));
        ctx.restore();
      }
      bottom -= 2 * unit;
      unit *= ratio;
    });
    character(brown, center, bottom - unit, unit, camera);
    for (const args of aboveEye.reverse()) character(...args, camera);
    if (reveal < 1) {
      ctx.globalAlpha = 1 - reveal;
      ctx.drawImage(icon, -200, -200, 400, 400);
    }
  }
})();
