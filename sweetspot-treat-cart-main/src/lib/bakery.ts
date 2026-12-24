import { bakeryContact, isContactConfigured } from "@/config/contact";
import { getApiBaseUrl } from "@/lib/api";
import truffle from "@/assets/truffle.jpg";
import cupcakes from "@/assets/cupcakes.jpg";
import brownies from "@/assets/brownies.jpg";
import cookies from "@/assets/cookies.jpg";
import blackForestImg from "@/assets/flavours/black-forest.jpg";
import whiteForestImg from "@/assets/flavours/white-forest.jpg";
import redVelvetImg from "@/assets/flavours/red-velvet.webp";
import butterscotchImg from "@/assets/flavours/butterscotch.svg";
import strawberryImg from "@/assets/flavours/strawberry.svg";
import pineappleImg from "@/assets/flavours/pineapple.svg";
import mangoImg from "@/assets/flavours/mango.svg";
import oreoImg from "@/assets/flavours/oreo.svg";
import ferreroImg from "@/assets/flavours/ferrero-rocher.svg";
import blueberryImg from "@/assets/flavours/blueberry.svg";
import comboImg from "@/assets/flavours/combo.jpg";

export { bakeryContact };

export const CATEGORIES = [
  "All",
  "Cakes",
  "Brownies",
  "Cupcakes",
  "Cookies",
  "Special Combos",
  "Seasonal Specials",
] as const;

export const CAKE_FLAVOURS = [
  "Chocolate",
  "Black Forest",
  "White Forest",
  "Red Velvet",
  "Vanilla",
  "Butterscotch",
  "Strawberry",
  "Pineapple",
  "Mango",
  "Oreo",
  "Ferrero Rocher",
  "Blueberry",
] as const;

export const CAKE_SHAPES = [
  "Round",
  "Square",
  "Heart",
  "Rectangle",
  "Number Cake",
  "Tier Cake",
  "Custom Shape",
] as const;

/**
 * Maps each product imageKey (and flavour) to its own dedicated image asset.
 * Replace any file in src/assets/flavours/ with a real photo to update that flavour.
 */
export const PRODUCT_IMAGES: Record<string, string> = {
  truffle,
  chocolate: truffle,
  "black-forest": blackForestImg,
  "white-forest": whiteForestImg,
  "red-velvet": redVelvetImg,
  butterscotch: butterscotchImg,
  strawberry: strawberryImg,
  pineapple: pineappleImg,
  mango: mangoImg,
  oreo: oreoImg,
  "ferrero-rocher": ferreroImg,
  blueberry: blueberryImg,
  "vanilla-cupcakes": cupcakes,
  cupcakes,
  vanilla: cupcakes,
  brownies,
  cookies,
  combo: comboImg,
};

export function resolveProductImage(imageKey?: string, imageUrl?: string, flavour?: string): string {
  if (imageUrl) {
    if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
      return imageUrl;
    }
    return `${getApiBaseUrl()}${imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`}`;
  }
  if (imageKey && PRODUCT_IMAGES[imageKey]) return PRODUCT_IMAGES[imageKey];
  if (flavour) {
    const slug = flavour.trim().toLowerCase().replace(/\s+/g, "-");
    if (PRODUCT_IMAGES[slug]) return PRODUCT_IMAGES[slug];
  }
  return truffle;
}

export function buildWhatsAppUrl(
  phone = bakeryContact.phone,
  message = "Hi SweetSpot! I'd like to enquire about your freshly baked treats.",
) {
  if (!isContactConfigured(phone)) {
    return null;
  }
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const products = [
  { id: "truffle", name: "Chocolate Truffle Cake", category: "Cakes", price: 650, description: "Rich chocolate cake layered with smooth chocolate ganache.", image: truffle },
  { id: "cupcakes", name: "Vanilla Cupcakes", category: "Cupcakes", price: 250, description: "Soft and fluffy vanilla cupcakes with creamy frosting.", image: cupcakes },
  { id: "brownies", name: "Fudgy Brownies", category: "Brownies", price: 180, description: "Deliciously rich and gooey chocolate brownies.", image: brownies },
  { id: "cookies", name: "Choco Chip Cookies", category: "Cookies", price: 150, description: "Freshly baked crispy cookies loaded with chocolate chips.", image: cookies },
];

export function filterProducts(query: string, category: string) {
  const normalized = query.trim().toLowerCase();
  return products.filter(
    (product) =>
      (category === "All" ||
        !["Cakes", "Cupcakes", "Brownies", "Cookies"].includes(category) ||
        product.category === category) &&
      `${product.name} ${product.description}`.toLowerCase().includes(normalized),
  );
}
