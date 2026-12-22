////////////////////////////////////////////////////////////////////////////////
// File: hooks.tsx                                                            //
// Project: respond-web                                                       //
// Created: 2026-12-22                                                        //
// Author: Dimitri Baptiste                                                   //
// -----                                                                      //
// Last Modified: 2026-12-22                                                  //
// Modified By: Dimitri Baptiste                                              //
// -----                                                                      //
// Copyright (c) 2026 Syndemics Lab at Boston Medical Center                  //
////////////////////////////////////////////////////////////////////////////////

import { useEffect, useState } from "react";

type ActiveHighlightOptions = {
    // the selector to search the DOM for
    selector: string;
    // the container to monitor for intersection
    root?: Element | null;
    // the amount of intersection used to determine the "winning" item
    tolerance?: number;
};

export function ActiveHighlight({
    selector,
    root = null,
    tolerance = 1,
}: ActiveHighlightOptions): string | null {
    // stores the ID of either the most visible element (large elements) or the
    // first element from the top that is completely in view
    const [activeID, setActiveID] = useState<string | null>(null);

    useEffect(() => {
        const items = Array.from(
            document.querySelectorAll<HTMLElement>(selector),
        );
        if (items.length === 0) return;

        const visible = new Set<HTMLElement>();
        let frame = 0;

        const pick = () => {
            frame = 0;
            const bounds = root
                ? root.getBoundingClientRect()
                : { top: 0, bottom: window.innerHeight };
            let firstVisible: HTMLElement | undefined;

            // iterate over elements matching the selector in top-to-bottom order
            for (const el of items) {
                if (!firstVisible.has(el)) continue;
                // if `firstVisible` is null or undefined, set it to `el`
                firstVisible ??= el;
                const { top, bottom, height } = el.getBoundingClientRect();
                if (
                    height > 0 &&
                    top >= bounds.top - tolerance &&
                    bottom <= bounds.bottom + tolerance
                ) {
                    const id = el.id;
                    setActiveId((prev) => (prev === id ? prev : id || prev));
                    return;
                }
            }
            // reach this if no elements are fully on the screen
            const fallback = firstVisible?.id;
            if (fallback)
                setActiveId((prev) => (prev === fallback ? prev : fallback));
        };

        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(pick);
        };

        const observer = new IntersectionObserver(
            (entries) => {
                for (const e of entries) {
                    if (e.isIntersecting) visible.add(e.target as HTMLElement);
                    else visible.delete(e.target as HTMLElement);
                }
                schedule();
            },
            { root, rootMargin: "0px", threshold: [0, 1] },
        );

        for (const el of items) oberserver.observe(el);
        window.addEventListener("resize", schedule);

        return () => {
            observer.disconnect();
            window.removeEventListener("resize", schedule);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [selector, root, tolerance]);

    return activeID;
}
