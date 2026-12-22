import { useEffect, useRef, useState } from 'react';
import { Drop, Num, download } from '../shared.jsx';

const hex2 = v => v.toString(16).padStart(2, '0').toUpperCase();

function formats([r, g, b, a]) {
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, d = max - min;
  let h = 0;
  if (d) {
    const [R, G, B] = [r / 255, g / 255, b / 255];
    h = max === R ? (G - B) / d : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h = Math.round((h * 60 + 360) % 360);
  }
  const l = (max + min) / 2;
  const sl = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const pct = v => Math.round(v * 100) + '%';
  const f = v => (v / 255).toFixed(3);
  return {
    HEX: '#' + hex2(r) + hex2(g) + hex2(b),
    HEXA: '#' + hex2(r) + hex2(g) + hex2(b) + hex2(a),
    RGB: `rgb(${r}, ${g}, ${b})`,
    RGBA: `rgba(${r}, ${g}, ${b}, ${+(a / 255).toFixed(3)})`,
    HSL: `hsl(${h}, ${pct(sl)}, ${pct(l)})`,
    HSV: `hsv(${h}, ${pct(max ? d / max : 0)}, ${pct(max)})`,
    'Float (0–1)': `${f(r)}, ${f(g)}, ${f(b)}, ${f(a)}`,
  };
}

export default function ColorPicker({ active }) {
  const ref = useRef(null), loupe = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [color, setColor] = useState([119, 8, 14, 255]);
  const [pos, setPos] = useState(null);
  const [size, setSize] = useState({ w: 100, h: 100 });
  const [copied, setCopied] = useState('');

  async function load(files) {
    const file = files.find(f => f.type.startsWith('image/'));
    if (!file) return;
    const img = new Image();
    img.src = URL.createObjectURL(file);
    await img.decode();
    const c = ref.current;
    c.width = img.width; c.height = img.height;
    c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
    URL.revokeObjectURL(img.src);
    setLoaded(true); setPos(null);
  }

  useEffect(() => {
    if (!active) return;
    const paste = e => load([...e.clipboardData.files]);
    addEventListener('paste', paste);
    return () => removeEventListener('paste', paste);
  }, [active]);

  function point(e) {
    const c = ref.current, box = c.getBoundingClientRect();
    const clamp = (v, max) => Math.min(max - 1, Math.max(0, Math.floor(v)));
    return [clamp((e.clientX - box.left) * c.width / box.width, c.width),
            clamp((e.clientY - box.top) * c.height / box.height, c.height)];
  }
  function hover(e) {
    const [x, y] = point(e), ctx = loupe.current.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 110, 110);
    ctx.drawImage(ref.current, x - 5, y - 5, 11, 11, 0, 0, 110, 110);
    ctx.strokeStyle = '#000'; ctx.strokeRect(50, 50, 10, 10);
    ctx.strokeStyle = '#fff'; ctx.strokeRect(51, 51, 8, 8);
  }
  function pick(e) {
    const [x, y] = point(e);
    setColor([...ref.current.getContext('2d').getImageData(x, y, 1, 1).data]);
    setPos([x, y]);
  }
  function solid() {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.min(8192, Math.floor(size.w) || 100));
    c.height = Math.max(1, Math.min(8192, Math.floor(size.h) || 100));
    const ctx = c.getContext('2d');
    ctx.fillStyle = values.RGBA;
    ctx.fillRect(0, 0, c.width, c.height);
    download(c, `color_${values.HEX.slice(1)}_${c.width}x${c.height}.png`);
  }
  const values = formats(color);

  return (
    <>
      <Drop accept="image/*" onFiles={load}>Drop an image, click to choose, or paste one</Drop>
      <div className="picker">
        <div className="stage" hidden={!loaded}>
          <canvas ref={ref} className="checker pipette" onMouseMove={hover} onClick={pick} />
        </div>
        <div className="panel">
          <canvas ref={loupe} width="110" height="110" className="checker loupe" hidden={!loaded} />
          <div className="swatch checker"><div style={{ background: values.RGBA }} /></div>
          <p className="hint">{pos ? `Pixel at x ${pos[0]}, y ${pos[1]}` : 'Click the image to pick a color.'}</p>
          {Object.entries(values).map(([k, v]) => (
            <button key={k} className="value" onClick={() => navigator.clipboard.writeText(v).then(() => setCopied(k))}>
              <b>{k}</b><span>{copied === k ? 'Copied' : v}</span>
            </button>
          ))}
          <h2>Solid color image</h2>
          <div className="row">
            <Num label="Width" min={1} value={size.w} onChange={w => setSize({ ...size, w })} />
            <Num label="Height" min={1} value={size.h} onChange={h => setSize({ ...size, h })} />
          </div>
          <button onClick={solid}>Download PNG</button>
        </div>
      </div>
    </>
  );
}
