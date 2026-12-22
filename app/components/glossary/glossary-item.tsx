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

// function imports
import { generateGlossaryID } from "./utils";

export default function GlossaryItem({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <div className="glossary-item" id={generateGlossaryID(title)}>
            <h3>{title}</h3>
            <div className="glossary-body">{children}</div>
        </div>
    );
}
