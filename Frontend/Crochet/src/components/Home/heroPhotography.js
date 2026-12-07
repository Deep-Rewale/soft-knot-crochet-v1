import chicks from "@/assets/images/HeroCutouts/sunny-companions.png";
import princesses from "@/assets/images/HeroCutouts/flower-princesses.png";
import pinkSunflower from "@/assets/images/HeroCutouts/pink-sunflower.png";
import bouquet from "@/assets/images/HeroCutouts/sunflower-bouquet.png";
import ganesha from "@/assets/images/HeroCutouts/little-ganesha.png";

// The view boxes trim empty canvas around the supplied PNGs. Their alpha
// channels define the silhouettes, including the gaps between paired pieces.
export const heroSlides = [
  {
    id: "chicks",
    title: "Sunny Companions",
    caption: "Two tiny chicks with flowers",
    collection: "Little gifts",
    color: "var(--brand-butter)",
    productSlug: "crochet-chicks-combo",
    photo: chicks,
    size: [1086, 1448],
    box: [0, 479, 1019, 590],
    alt: "Two yellow crochet chicks with red combs and white flowers",
    paired: true,
  },
  {
    id: "dolls",
    title: "Flower Princesses",
    caption: "Two dolls dressed in crocheted blooms",
    collection: "Studio showcase",
    color: "#DDD0ED",
    photo: princesses,
    size: [1350, 1165],
    box: [21, 112, 1308, 1016],
    alt: "Two crochet princess dolls wearing ruffled dresses and purple and orange flowers",
    paired: true,
  },
  {
    id: "pink-sunflower",
    title: "Pink Petal",
    caption: "A little flower that lasts forever",
    collection: "Studio showcase",
    color: "#EFCBD5",
    photo: pinkSunflower,
    size: [1086, 1448],
    box: [299, 216, 494, 992],
    alt: "Pink crocheted sunflower with green leaves in a cream crochet pot",
  },
  {
    id: "bouquet",
    title: "Golden Bloom",
    caption: "A sunflower bouquet made with love",
    collection: "Forever flowers",
    color: "#F1DFBE",
    productSlug: "single-sunflower-bouquet",
    photo: bouquet,
    size: [1117, 1408],
    box: [145, 46, 819, 1362],
    alt: "Crochet sunflower bouquet wrapped in black paper with a cream ribbon",
  },
  {
    id: "ganesha",
    title: "Little Ganesha",
    caption: "A blessing stitched with devotion",
    collection: "Divine creations",
    color: "var(--brand-blush)",
    productSlug: "crochet-ganpati-bappa",
    photo: ganesha,
    size: [1254, 1254],
    box: [207, 101, 812, 998],
    alt: "Handmade Ganesha figure with a gold crown, cream yarn and red clothing",
  },
];
