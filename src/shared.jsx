import { useEffect, useRef, useState } from 'react';

export function Drop({ accept, multiple, onFiles, children }) {
  return (
    <label className="drop" onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); onFiles([...e.dataTransfer.files]); }}>
      {children}
      <input type="file" accept={accept} multiple={multiple}
        onChange={e => { onFiles([...e.target.files]); e.target.value = ''; }} />
    </label>
  );
}

export function Num({ label, value, onChange, min = 0, step = 1 }) {
  return (
    <label className="field">{label}
      <input type="number" min={min} step={step} value={value} onChange={e => onChange(e.target.value)} />
    </label>
  );
}

export function download(canvas, name) {
  canvas.toBlob(blob => {
    if (!blob) return alert('The image is too large for this browser. Reduce its size.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

// Bounding box of the non-transparent pixels, cached per frame
const boundsCache = new WeakMap();
function bounds(f) {
  if (boundsCache.has(f)) return boundsCache.get(f);
  const c = document.createElement('canvas');
  c.width = f.width; c.height = f.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(f, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (!data[(y * c.width + x) * 4 + 3]) continue;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
    }
  }
  const box = x1 ? [x0, y0, x1, y1] : null;
  boundsCache.set(f, box);
  return box;
}

// Lays out frames (images or canvases) into a grid and offers the PNG
export function SheetBuilder({ frames, name }) {
  const ref = useRef(null);
  const [o, setO] = useState({ cols: 0, rows: 0, w: 0, h: 0, pad: 0, trim: false, transparent: true, bg: '#ff00ff' });
  const set = key => value => setO(prev => ({ ...prev, [key]: value }));
  const int = v => Math.max(0, Math.floor(Number(v) || 0));
  const n = frames.length;
  let cols = int(o.cols), rows = int(o.rows);
  // one shared crop box for all frames, so the animation doesn't jitter
  const box = o.trim ? frames.map(bounds).filter(Boolean).reduce((a, b) =>
    a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b, null) : null;
  const cw = int(o.w) || (box ? box[2] - box[0] : frames.reduce((m, f) => Math.max(m, f.width), 0));
  const ch = int(o.h) || (box ? box[3] - box[1] : frames.reduce((m, f) => Math.max(m, f.height), 0));
  // auto columns aim for a sheet that is close to square in pixels
  if (!cols) cols = rows ? Math.ceil(n / rows) : Math.max(1, Math.min(n, Math.ceil(Math.sqrt(n * ch / cw) || 1)));
  if (!rows) rows = Math.ceil(n / cols);
  const pad = int(o.pad);
  const width = cols * cw + Math.max(0, cols - 1) * pad;
  const height = rows * ch + Math.max(0, rows - 1) * pad;
  const tooBig = width > 16384 || height > 16384 || width * height > 16384 * 16384;

  useEffect(() => {
    const c = ref.current;
    if (!c || !n || tooBig) return;
    c.width = width; c.height = height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (!o.transparent) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, width, height); }
    frames.slice(0, cols * rows).forEach((f, i) => {
      // fit inside the cell, keep aspect ratio, never upscale
      const [sx, sy, sw, sh] = box ? [box[0], box[1], box[2] - box[0], box[3] - box[1]] : [0, 0, f.width, f.height];
      const s = Math.min(1, cw / sw, ch / sh);
      const w = Math.round(sw * s), h = Math.round(sh * s);
      const x = (i % cols) * (cw + pad) + Math.floor((cw - w) / 2);
      const y = Math.floor(i / cols) * (ch + pad) + Math.floor((ch - h) / 2);
      ctx.drawImage(f, sx, sy, sw, sh, x, y, w, h);
    });
  });

  if (!n) return <p className="hint">Your spritesheet preview appears here once you add frames.</p>;
  return (
    <>
      <div className="row">
        <Num label="Columns (0 = auto)" value={o.cols} onChange={set('cols')} />
        <Num label="Rows (0 = auto)" value={o.rows} onChange={set('rows')} />
        <Num label="Cell width (0 = auto)" value={o.w} onChange={set('w')} />
        <Num label="Cell height (0 = auto)" value={o.h} onChange={set('h')} />
        <Num label="Padding" value={o.pad} onChange={set('pad')} />
        <label className="check"><input type="checkbox" checked={o.trim} onChange={e => set('trim')(e.target.checked)} />Trim empty space</label>
        <label className="check"><input type="checkbox" checked={o.transparent} onChange={e => set('transparent')(e.target.checked)} />Transparent background</label>
        {!o.transparent && <label className="field">Background<input type="color" value={o.bg} onChange={e => set('bg')(e.target.value)} /></label>}
      </div>
      <p className="hint">{n} frames, {cols} × {rows} grid, cell {cw} × {ch}, sheet {width} × {height} px</p>
      {cols * rows < n && <p className="warn">{n - cols * rows} frames don’t fit. Add rows or columns.</p>}
      {tooBig
        ? <p className="warn">The sheet is too large. Use smaller cells or fewer frames.</p>
        : <>
            <div className="stage"><canvas ref={ref} className="checker" /></div>
            <button onClick={() => download(ref.current, name)}>Download PNG</button>
          </>}
    </>
  );
}