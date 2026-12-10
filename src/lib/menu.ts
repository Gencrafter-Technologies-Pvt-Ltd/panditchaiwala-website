import menu from '../data/menu.json';

export type Item = {
  name: string; image: string; desc: string; badge?: string;
  price?: number; sizes?: Record<string, number>;
};
export type Category = { id: string; name: string; blurb: string; items: Item[] };

export const categories = menu.categories as Category[];
export const allItems = categories.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.id })));
export const byName = (n: string) => allItems.find((i) => i.name === n)!;

/** "₹35" or "from ₹25" for sized items */
export const fromPrice = (i: Item) => (i.sizes ? Math.min(...Object.values(i.sizes)) : i.price!);
export const priceText = (i: Item) => (i.sizes ? `from ₹${fromPrice(i)}` : `₹${i.price}`);
