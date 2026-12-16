import { useEffect, useState } from 'react';
import { readJSON, writeJSON } from './storage';

const KEY = 'favourites';
const EVENT = 'mansoorah-favourites';

export function getFavourites(): string[] {
  return readJSON<string[]>(KEY, []);
}

export function toggleFavourite(id: string): boolean {
  const list = getFavourites();
  const on = !list.includes(id);
  writeJSON(KEY, on ? [...list, id] : list.filter((x) => x !== id));
  window.dispatchEvent(new Event(EVENT));
  return on;
}

/** Favourite technicians, saved on this device (like saving a seller or an ad on a marketplace). */
export function useFavourites(): string[] {
  const [list, setList] = useState<string[]>(getFavourites);
  useEffect(() => {
    const on = () => setList(getFavourites());
    window.addEventListener(EVENT, on);
    window.addEventListener('storage', on);
    return () => {
      window.removeEventListener(EVENT, on);
      window.removeEventListener('storage', on);
    };
  }, []);
  return list;
}
