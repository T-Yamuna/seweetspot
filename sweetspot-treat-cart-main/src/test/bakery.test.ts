import { describe, expect, it } from "vitest";
import { filterProducts } from "@/lib/bakery";

describe("SweetSpot menu", () => {
  it.each(["Cakes", "Cupcakes", "Brownies", "Cookies"])("filters %s products", (category) => {
    const matches = filterProducts("", category);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.category).toBe(category);
  });
  it("searches products ignoring case and surrounding spaces", () => { expect(filterProducts("  TRUFFLE  ", "All").map((p) => p.name)).toEqual(["Chocolate Truffle Cake"]); });
  it("combines search and category", () => { expect(filterProducts("truffle", "Cookies")).toHaveLength(0); });
});
