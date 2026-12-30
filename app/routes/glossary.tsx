// types
import type { ReactNode } from "react";

// components and hooks
import { Fragment, useRef } from "react";
import { Link } from "react-router";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import GlossaryItem from "@components/glossary/glossary-item";
import { ActiveHighlight } from "@components/hooks/active-highlight";
import { ActiveItemView } from "@components/hooks/active-item-view";

// assets
import "~/styles/glossary.scss";
import { glossaryData } from "@components/glossary/data";

import { generateGlossaryID } from "@components/glossary/utils";

const sectionHeadings: { [string]: string } = {
    general: "General Terminology",
    treatment: "Treatment Settings",
    oud: "Opioid Use Terminology",
};

export default function Glossary() {
    const tocRef = useRef<HTMLElement | null>(null);
    const activeID = ActiveHighlight({ selector: ".glossary-item" });
    ActiveItemView({ containerRef: tocRef, activeID: activeID, padding: 30 });

    return (
        <main id="glossary">
            <nav className="nav-wrapper">
                <div
                    ref={tocRef}
                    className="glossary-toc"
                    aria-label="Glossary contents"
                >
                    <ul>
                        {Object.keys(glossaryData).map((key) => {
                            const sectionActive = glossaryData[key]
                                .map((item) => item.id)
                                .includes(activeID);
                            return (
                                <Fragment key={key}>
                                    <li className="heading">
                                        <Link
                                            className={`${sectionActive ? "active" : ""}`}
                                            to={{ hash: key }}
                                            mask="/glossary"
                                            replace
                                        >
                                            {sectionHeadings[key]}
                                        </Link>
                                    </li>
                                    <hr />
                                    <ul>
                                        {glossaryData[key].map(
                                            (item, index) => {
                                                const active =
                                                    activeID === item.id;
                                                return (
                                                    <li key={index}>
                                                        <Link
                                                            className={`${active ? "active" : "toc-link"}`}
                                                            data-toc-id={
                                                                item.id
                                                            }
                                                            to={{
                                                                hash: item.id,
                                                            }}
                                                            aria-current={
                                                                active
                                                                    ? "location"
                                                                    : undefined
                                                            }
                                                            mask="/glossary"
                                                            replace
                                                        >
                                                            {item.title}
                                                        </Link>
                                                    </li>
                                                );
                                            },
                                        )}
                                    </ul>
                                </Fragment>
                            );
                        })}
                    </ul>
                </div>
                <Link to="/simulation">
                    <button type="button" className="sim">
                        <FontAwesomeIcon icon={faArrowLeft} />
                        Back to Simulation
                    </button>
                </Link>
            </nav>
            <div className="glossary-content-wrapper">
                {Object.keys(glossaryData).map((key) => {
                    return (
                        <Fragment key={key}>
                            <h2 id={key}>{sectionHeadings[key]}</h2>
                            {glossaryData[key].map((item, index) => (
                                <Fragment key={index}>
                                    {GlossaryItem(item)}
                                </Fragment>
                            ))}
                        </Fragment>
                    );
                })}
            </div>
        </main>
    );
}
