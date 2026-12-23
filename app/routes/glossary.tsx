// types
import type { ReactNode } from "react";

// components
import { Fragment } from "react";
import { Link } from "react-router";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons";
import GlossaryItem from "@components/glossary/glossary-item";

// assets
import "~/styles/glossary.scss";
import { glossaryData } from "@components/glossary/data";

import { generateGlossaryID } from "@components/glossary/utils";
import { ActiveHighlight } from "@components/hooks/active-highlight";

const sectionHeadings: { [string]: string } = {
    general: "General Terminology",
    treatment: "Treatment Settings",
    oud: "Opioid Use Terminology",
};

export default function Glossary() {
    const activeID = ActiveHighlight({ selector: ".glossary-item" });

    return (
        <main id="glossary">
            <nav className="nav-wrapper">
                <div className="glossary-toc">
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
                                            to={`#${key}`}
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
                                                return (
                                                    <li key={index}>
                                                        <Link
                                                            className={`${activeID === item.id ? "active" : ""}`}
                                                            to={`#${item.id}`}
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
                <Link to="#header" mask="/glossary" replace>
                    <button type="button" className="top">
                        <FontAwesomeIcon icon={faArrowUp} />
                        Back to Top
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
