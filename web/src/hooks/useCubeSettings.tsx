import { createContext, useContext, useLayoutEffect, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, orientedColors, parseCubeSettings, colorName, type CubeSettings } from '../lib/cubeSettings';
import { FACES, type Face } from '../lib/types';
import { useStoredState } from './useStoredState';

const codec = { parse: parseCubeSettings, serialize: JSON.stringify };
const Context = createContext<{ settings: CubeSettings; save: (settings: CubeSettings) => void } | null>(null);

export function CubeSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, save] = useStoredState('bld.cube-settings', DEFAULT_SETTINGS, codec);
  useLayoutEffect(() => {
    const colors = orientedColors(settings);
    for (const face of FACES) document.documentElement.style.setProperty(`--color-face-${face.toLowerCase()}`, colors[face]);
  }, [settings]);
  return <Context.Provider value={{ settings, save }}>{children}</Context.Provider>;
}

export function useCubeSettings() {
  const context = useContext(Context);
  if (!context) throw new Error('Cube settings provider is missing');
  const colors = orientedColors(context.settings);
  const names = Object.fromEntries(FACES.map(f => [f, colorName(colors[f])])) as Record<Face, string>;
  return { ...context, colors, names };
}
