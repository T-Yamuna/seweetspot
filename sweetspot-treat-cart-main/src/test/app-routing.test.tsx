import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";

function makeRouter() {
  return createRouter({ routeTree, context: { queryClient: new QueryClient() } });
}

const mockProducts = [
  {
    id: "prod_1",
    name: "Chocolate Truffle Cake",
    category: "Cakes",
    flavour: "Chocolate",
    price: 650,
    stock: 12,
    isAvailable: true,
    description: "Rich chocolate cake layered with smooth chocolate ganache.",
    featured: true,
    imageKey: "chocolate",
  },
  {
    id: "prod_2",
    name: "Vanilla Bean Cupcakes",
    category: "Cupcakes",
    flavour: "Vanilla",
    price: 250,
    stock: 15,
    isAvailable: true,
    description: "Soft and fluffy vanilla cupcakes with creamy frosting.",
    imageKey: "vanilla-cupcakes",
  },
];

describe("App routing", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = makeRouter();
    const matches = router.matchRoutes("/");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("loads products from the backend API and links to individual product detail pages", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/api/settings")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              settings: {
                bakeryName: "SweetSpot",
                email: "[TO BE PROVIDED]",
                phone: "[TO BE PROVIDED]",
                address: "[TO BE PROVIDED]",
                hours: "Tuesday – Sunday · 10:00 AM – 8:00 PM",
                codEnabled: true,
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ success: true, count: 2, products: mockProducts }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    });

    const router = makeRouter();
    await router.load();
    render(<RouterProvider router={router} />);

    const productLinks = await screen.findAllByRole("link", { name: "View Product" });
    expect(productLinks).toHaveLength(2);
    expect(productLinks[0]).toHaveAttribute("href", "/product/prod_1");
    expect(screen.queryByText(/Stored in Memory/i)).not.toBeInTheDocument();
  });
});
