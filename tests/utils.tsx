import { render, type RenderOptions } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import type { ReactElement } from "react";

type Options = RenderOptions & { route?: string };

/**
 * Renders `ui` inside a data router so <Link>, useNavigate, useLocation,
 * loaders and actions all work. Returns `router` so tests can assert on
 * navigation instead of window.location.
 */
export function renderWithRouter(
    ui: ReactElement,
    { route = "/", ...opts }: Options = {},
) {
    const router = createMemoryRouter([{ path: "*", element: ui }], {
        initialEntries: [route],
    });

    return { router, ...render(<RouterProvider router={router} />, opts) };
}
