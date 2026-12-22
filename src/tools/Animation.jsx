import { useState } from 'react';
import { parseGIF, decompressFrames } from 'gifuct-js';
import { Drop, Num, SheetBuilder } from '../shared.jsx';

const LIMIT = 400;
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const once = (el, ok) => new Promise((resolve, reject) => {
  el.addEventListener(ok, resolve, { once: true });
  el.addEventListener('error', () => reject(new Error('This browser can’t decode that video.')), { once: true });
});

async function gifFrames(file, every) {
  const gif = parseGIF(await file.arrayBuffer());
  const { width, height } = gif.lsd;
  const screen = canvasOf(width, height);
  const ctx = screen.getContext('2d', { willReadFrequently: true });
  const out = [];
  decompressFrames(gif, true).some((f, i) => {
    const { left, top, width: w, height: h } = f.dims;
    const before = f.disposalType === 3 ? ctx.getImageData(0, 0, width, height) : null;
    const patch = canvasOf(w, h);
    patch.getContext('2d').putImageData(new ImageData(f.patch, w, h), 0, 0);
    ctx.drawImage(patch, left, top);
    if (i % every === 0) {
      const copy = canvasOf(width, height);
      copy.getContext('2d').drawImage(screen, 0, 0);
      out.push(copy);
    }
    if (f.disposalType === 2) ctx.clearRect(left, top, w, h);
    if (before) ctx.putImageData(before, 0, 0);
    return out.length >= LIMIT;
  });
  return out;
}

async function videoFrames(file, { fps, start, end }) {
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.preload = 'auto';
  const url = URL.createObjectURL(file);
  try {
    const ready = once(video, 'loadeddata');
    video.src = url;
    await ready;
    // some recorded WebM files report no duration until you seek far ahead
    if (video.duration === Infinity) {
      const fixed = once(video, 'durationchange');
      video.currentTime = 1e7;
      await fixed;
    }
    const stop = Math.min(Number(end) || video.duration, video.duration);
    const out = [];
    for (let i = 0; out.length < LIMIT; i++) {
      const t = Number(start) + i / fps;
      if (t >= stop) break;
      const seeked = once(video, 'seeked');
      video.currentTime = t;
      await seeked;
      const c = canvasOf(video.videoWidth, video.videoHeight);
      c.getContext('2d').drawImage(video, 0, 0);
      out.push(c);
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Animation() {
  const [file, setFile] = useState(null);
  const [frames, setFrames] = useState([]);
  const [o, setO] = useState({ fps: 10, start: 0, end: 0, every: 1 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = key => value => setO(prev => ({ ...prev, [key]: value }));
  const isGif = file && (file.type === 'image/gif' || /\.gif$/i.test(file.name));

  async function extract() {
    setBusy(true); setError(''); setFrames([]);
    try {
      const out = isGif
        ? await gifFrames(file, Math.max(1, Math.floor(o.every) || 1))
        : await videoFrames(file, { ...o, fps: Math.max(0.1, Number(o.fps) || 10) });
      if (!out.length) throw new Error('No frames found. Check the start and end times.');
      setFrames(out);
    } catch (e) {
      setError(e.message || 'Could not read this file.');
    }
    setBusy(false);
  }

  return (
    <>
      <Drop accept=".gif,.mp4,.webm" onFiles={([f]) => { if (f && !busy) { setFile(f); setFrames([]); setError(''); } }}>
        {file ? file.name : 'Drop a GIF, MP4 or WebM here, or click to choose'}
      </Drop>
      {file && (
        <div className="row">
          {isGif
            ? <Num label="Keep every Nth frame" min={1} value={o.every} onChange={set('every')} />
            : <>
                <Num label="Frames per second" min={0.1} value={o.fps} onChange={set('fps')} />
                <Num label="Start (seconds)" step={0.1} value={o.start} onChange={set('start')} />
                <Num label="End (0 = full)" step={0.1} value={o.end} onChange={set('end')} />
              </>}
          <button onClick={extract} disabled={busy}>{busy ? 'Extracting…' : 'Extract frames'}</button>
        </div>
      )}
      {error && <p className="warn">{error}</p>}
      {frames.length === LIMIT && <p className="warn">Stopped at {LIMIT} frames. Lower the frame rate to cover more.</p>}
      <SheetBuilder frames={frames} name="animation_sheet.png" />
    </>
  );
}
