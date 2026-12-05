import heroImg from '../assets/images/hero_ember_hearth.webp';
import charcoalImg from '../assets/images/rest_charcoal_atelier.webp';
import saffronImg from '../assets/images/rest_saffron_table.webp';
import kuroImg from '../assets/images/rest_kuro_ramen.webp';
import fornoImg from '../assets/images/rest_forno_brasa.webp';
import cacaoImg from '../assets/images/rest_cacao_gold.webp';
import biryaniImg from '../assets/images/dish_smoked_biryani.webp';
import gnocchiImg from '../assets/images/dish_truffle_gnocchi.webp';
import burgerImg from '../assets/images/dish_ember_burger.webp';
import elixirImg from '../assets/images/dish_saffron_elixir.webp';
import type { ImageKey } from '../core/types';

export const STUDIO_IMAGES: Record<ImageKey, string> = {
  hero: heroImg,
  charcoal: charcoalImg,
  saffron: saffronImg,
  kuro: kuroImg,
  forno: fornoImg,
  cacao: cacaoImg,
  biryani: biryaniImg,
  gnocchi: gnocchiImg,
  burger: burgerImg,
  elixir: elixirImg,
};

export const COVER_OPTIONS: { key: ImageKey; label: string }[] = [
  { key: 'charcoal', label: 'Charcoal Grill' },
  { key: 'saffron', label: 'Saffron Hearth' },
  { key: 'kuro', label: 'Smoked Broth' },
  { key: 'forno', label: 'Wood-Fired Oven' },
  { key: 'cacao', label: 'Espresso Patisserie' },
  { key: 'biryani', label: 'Copper Handi' },
];
