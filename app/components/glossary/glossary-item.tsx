////////////////////////////////////////////////////////////////////////////////
// File: glossary-item.tsx                                                    //
// Project: respond-web                                                       //
// Created: 2026-12-22                                                        //
// Author: Dimitri Baptiste                                                   //
// -----                                                                      //
// Last Modified: 2026-12-22                                                  //
// Modified By: Dimitri Baptiste                                              //
// -----                                                                      //
// Copyright (c) 2026 Syndemics Lab at Boston Medical Center                  //
////////////////////////////////////////////////////////////////////////////////
// type imports
import type { ReactNode } from "react";
import type { GlossaryItem } from "./types";

export default function GlossaryItem(item: GlossaryItem) {
    return (
        <div className="glossary-item" id={item.id}>
            <h3>{item.title}</h3>
            <div className="glossary-body">{item.body}</div>
        </div>
    );
}
