import menu from '../data/menu.json';

export type Item = {
  name: string; image: string; desc: string; badge?: string;
  sizes?: string[];
};
export type Category = { id: string; name: string; blurb: string; items: Item[] };

export const categories = menu.categories as Category[];
export const allItems = categories.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.id })));
export const byName = (n: string) => allItems.find((i) => i.name === n)!;
