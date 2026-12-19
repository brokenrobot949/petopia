// Dev-only. Lays out a strip of still frames over the page, to check an animation in one picture.
//   const f = await import('/tools/filmstrip.js'); f.strip([{ label, go: () => ..., at: [0.5, 1, 2] }], { x: 0, w: 500 })
import { ff } from './stress.js';

export function strip(rows, { w = 520, h = 420, size = 190 } = {}) {
  document.getElementById('strip')?.remove();
  const W = window.petopia.world;
  const c = document.createElement('canvas');
  c.id = 'strip';
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#fff';
  const cols = Math.max(...rows.map((r) => r.at.length));
  c.width = cols * size;
  c.height = rows.length * (size * h / w);
  const x = c.getContext('2d');
  rows.forEach((r, j) => {
    r.go();
    let t = 0;
    r.at.forEach((at, i) => {
      ff(at - t);
      t = at;
      W.draw();
      const s = W.scale();
      const cx = r.x ?? W.selected.x;
      const px = (cx - w / 2 - W.cam.x) * s + W.canvas.width / 2;
      const py = ((r.y ?? 760) - h - W.cam.y) * s + W.canvas.height / 2;
      for (const layer of [W.base, W.canvas]) x.drawImage(layer, px, py, w * s, h * s, i * size, j * size * h / w, size - 3, size * h / w - 3);
    });
    x.fillStyle = '#000'; x.font = '14px sans-serif'; x.fillText(r.label, 5, j * size * h / w + 15);
  });
  document.body.append(c);
}
