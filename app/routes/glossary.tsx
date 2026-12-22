// components
import { Link } from "react-router";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons";
import GlossaryItem from "@components/glossary/glossary-item";

// assets
import "~/styles/glossary.scss";
import {
    treatmentSectionMap,
    general,
    oud,
    treatment,
} from "@components/glossary/data";

import { generateGlossaryID } from "@components/glossary/utils";

export default function Glossary() {
    const treatmentAttributes: string[] = Object.keys(treatmentSectionMap);
    return (
        <main id="glossary">
            <div className="nav-wrapper">
                <div className="glossary-toc">
                    <ul>
                        <li className="heading">
                            <Link to="#general" mask="/glossary" replace>
                                General Terminology
                            </Link>
                        </li>
                        <hr />
                        <ul>
                            {general.map((item) => (
                                <li key={item.title}>
                                    <Link
                                        to={`#${generateGlossaryID(item.title)}`}
                                        mask="/glossary"
                                        replace
                                    >
                                        {item.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <li className="heading">
                            <Link to="#treatment" mask="/glossary" replace>
                                Treatment Settings
                            </Link>
                        </li>
                        <hr />
                        <ul>
                            {treatment.map((item) => (
                                <li key={item.title}>
                                    <Link
                                        to={`#${generateGlossaryID(item.title)}`}
                                        mask="/glossary"
                                        replace
                                    >
                                        {item.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <li className="heading">
                            <Link to="#oud" mask="/glossary" replace>
                                Opioid Use Settings
                            </Link>
                        </li>
                        <hr />
                        <ul>
                            {oud.map((item) => (
                                <li key={item.title}>
                                    <Link
                                        to={`#${generateGlossaryID(item.title)}`}
                                        mask="/glossary"
                                        replace
                                    >
                                        {item.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </ul>
                </div>
                <Link to="#header" mask="/glossary" replace>
                    <button type="button" className="top">
                        <FontAwesomeIcon icon={faArrowUp} />
                    </button>
                </Link>
            </div>
            <div className="glossary-content-wrapper">
                <h2 id="general">General Terminology</h2>
                {general.map((item) => (
                    <GlossaryItem key={item.title} title={item.title}>
                        {item.body!.constructor === Array
                            ? item.body.map((element) => element)
                            : item.body}
                        {"sources" in item ? (
                            <>
                                <h4>Sources</h4>
                                <ol>
                                    {item.sources?.map((element, i) => {
                                        return <li key={i}>{element}</li>;
                                    })}
                                </ol>
                            </>
                        ) : null}
                    </GlossaryItem>
                ))}
                <h2 id="treatment">Treatment Settings</h2>
                {treatment.map((item) => (
                    <GlossaryItem key={item.title} title={item.title}>
                        {item.mainBody?.constructor === Array
                            ? item.mainBody.map((element: ReactNode) => element)
                            : item.mainBody}
                        {treatmentAttributes.map((attr) => {
                            if (attr in item) {
                                return (
                                    <div key={attr} className={attr}>
                                        <h4>{treatmentSectionMap[attr]}</h4>
                                        {item[attr]?.constructor === Array
                                            ? item[attr]?.map(
                                                  (element: ReactNode) =>
                                                      element,
                                              )
                                            : item[attr]}
                                    </div>
                                );
                            }
                            return null;
                        })}
                    </GlossaryItem>
                ))}
                <h2 id="oud">Opioid Use Settings</h2>
                {oud.map((item) => (
                    <GlossaryItem key={item.title} title={item.title}>
                        {item.body}
                    </GlossaryItem>
                ))}
            </div>
        </main>
    );
}
