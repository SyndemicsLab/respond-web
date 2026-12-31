////////////////////////////////////////////////////////////////////////////////
// File: active-item-view.tsx                                                 //
// Project: respond-web                                                       //
// Created: 2026-12-23                                                        //
// Author: Dimitri Baptiste                                                   //
// -----                                                                      //
// Last Modified: 2026-12-23                                                  //
// Modified By: Dimitri Baptiste                                              //
// -----                                                                      //
// Copyright (c) 2026 Syndemics Lab at Boston Medical Center                  //
////////////////////////////////////////////////////////////////////////////////

import { useEffect, type RefObject } from "react";

type ActiveItemOptions = {
    // a ref to the container where active item scrolling will occur
    containerRef: RefObject<HTMLElement | null>;
    // the ID of the active element
    activeID: string | null;
    // optional padding between the container and the container edge (px)
    padding?: number;
};

export function ActiveItemView({
    containerRef,
    activeID,
    padding = 12,
}: ActiveItemOptions) {
    useEffect(() => {
        const box = containerRef.current;
        if (!box || !activeID) return;

        let frame = 0;

        const run = () => {
            frame = 0;
            const link = box.querySelector<HTMLElement>(
                `[data-toc-id="${CSS.escape(activeID)}"]`,
            );
            if (!link) return;

            const c = box.getBoundingClientRect();
            const r = link.getBoundingClientRect();

            let delta = 0;
            if (r.top < c.top + padding) {
                delta = r.top - c.top - padding;
            } else if (r.bottom > c.bottom - padding) {
                delta = r.bottom - c.bottom + padding;
            }
            if (delta === 0) return;

            // Far away (long ToC, big jump): centre it instead of pinning to an edge.
            if (Math.abs(delta) > c.height) {
                delta = r.top + r.height / 2 - (c.top + c.height / 2);
            }

            box.scrollTo({ top: box.scrollTop + delta, behavior: "auto" });
        };

        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(run);
        };

        schedule();
        window.addEventListener("resize", schedule);
        return () => {
            window.removeEventListener("resize", schedule);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [containerRef, activeID, padding]);
}
