const mongoose = require("mongoose");

const CATEGORIES = [
  "Cakes",
  "Brownies",
  "Cupcakes",
  "Cookies",
  "Special Combos",
  "Seasonal Specials",
];

const FLAVOURS = [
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
];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    flavour: { type: String, required: true, enum: FLAVOURS },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 10 },
    isAvailable: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    imageKey: { type: String, default: "truffle" },
    imageUrl: { type: String, default: "" },
    ingredients: { type: [String], default: ["Flour", "Sugar", "Butter", "Cocoa / Flavouring"] },
    availableSizes: { type: [String], default: ["500g", "1 kg", "2 kg"] },
  },
  { timestamps: true },
);

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

module.exports = { Product, CATEGORIES, FLAVOURS };
