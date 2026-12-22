import { useEffect, useState } from 'react';
import SpriteSheet from './tools/SpriteSheet.jsx';
import ColorPicker from './tools/ColorPicker.jsx';
import Animation from './tools/Animation.jsx';

const TOOLS = [
  { id: 'spritesheet', name: 'Spritesheet maker', View: SpriteSheet },
  { id: 'color', name: 'Color picker', View: ColorPicker },
  { id: 'animation', name: 'Animation to sheet', View: Animation },
];
const fromHash = () => TOOLS.find(t => t.id === location.hash.slice(1))?.id ?? TOOLS[0].id;

export default function App() {
  const [active, setActive] = useState(fromHash);
  useEffect(() => {
    const onHash = () => setActive(fromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  return (
    <div className="app">
      <nav>
        <div className="brand">GameDev Tools</div>
        {TOOLS.map(t => <a key={t.id} href={'#' + t.id} className={t.id === active ? 'on' : ''}>{t.name}</a>)}
      </nav>
      <main>
        {/* all tools stay mounted so switching keeps your work */}
        {TOOLS.map(({ id, name, View }) => (
          <section key={id} hidden={id !== active}><h1>{name}</h1><View active={id === active} /></section>
        ))}
      </main>
    </div>
  );
}
