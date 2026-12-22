import { useState } from 'react';
import { Drop, SheetBuilder } from '../shared.jsx';

export default function SpriteSheet() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const toggle = key => setSelected(prev => {
    const next = new Set(prev);
    if (!next.delete(key)) next.add(key);
    return next;
  });
  const remove = keys => {
    setItems(prev => prev.filter(it => !keys.has(it.key)));
    setSelected(prev => new Set([...prev].filter(k => !keys.has(k))));
  };
  async function add(files) {
    const sorted = files.filter(f => f.type.startsWith('image/'))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const loaded = await Promise.all(sorted.map(async file => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      try { await img.decode(); } catch { return null; }
      return { img, name: file.name, key: crypto.randomUUID() };
    }));
    setItems(prev => [...prev, ...loaded.filter(Boolean)]);
  }
  const move = (i, d) => setItems(prev => {
    const next = [...prev];
    if (next[i + d]) [next[i], next[i + d]] = [next[i + d], next[i]];
    return next;
  });
  return (
    <>
      <Drop accept="image/*" multiple onFiles={add}>Drop images here or click to choose</Drop>
      {items.length > 0 && (
        <>
          <div className="thumbs">
            {items.map((it, i) => (
              <figure key={it.key}>
                <label>
                  <img src={it.img.src} alt={it.name} title={it.name} className="checker" />
                  <input type="checkbox" aria-label={'Select ' + it.name} checked={selected.has(it.key)} onChange={() => toggle(it.key)} />
                </label>
                <span>
                  <button aria-label="Move earlier" onClick={() => move(i, -1)}>‹</button>
                  <button aria-label="Remove" onClick={() => remove(new Set([it.key]))}>×</button>
                  <button aria-label="Move later" onClick={() => move(i, 1)}>›</button>
                </span>
              </figure>
            ))}
          </div>
          <div className="row">
            <button onClick={() => setSelected(new Set(items.map(i => i.key)))}>Select all</button>
            <button disabled={!selected.size} onClick={() => remove(selected)}>Delete selected ({selected.size})</button>
            <button onClick={() => remove(new Set(items.map(i => i.key)))}>Delete all</button>
          </div>
        </>
      )}
      <SheetBuilder frames={items.map(i => i.img)} name="spritesheet.png" />
    </>
  );
}