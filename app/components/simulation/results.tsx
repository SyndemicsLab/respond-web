// type imports
import type { Point } from "@simulation/viz/types";
import type {
    SingleLinePlotProps,
    MultiLinePlotProps,
    LinePlotProps,
    Separator,
    BaseCaseDataPoint,
    BaseCaseResults,
    SimulationRunResponse,
} from "./types";

// function imports
import { Link } from "react-router";
import { useState, useRef } from "react";
import { useInputs } from "@components/input-contexts";
import LinePlot, { MultiLinePlot } from "@simulation/viz/line-plot";
import { parseSimulationModelOutcome } from "./types";
import basecase from "~/data/basecase.json";
import { ActiveHighlight } from "@components/hooks/active-highlight";
import { ActiveItemView } from "@components/hooks/active-item-view";

// functions for data downloads ================================================
function transformPlotTitle(title: string, separator: Separator = "-") {
    return title.toLowerCase().replace(/ /g, separator);
}

function csvName(title: string) {
    return `${transformPlotTitle(title, "_")}.csv`;
}

// components within the results dialog ========================================
function ResultsTOC({
    results,
    activeID,
}: {
    results: LinePlotProps[];
    activeID: string;
}) {
    const [isExpanded, setIsExpanded] = useState(true);

    // reduce results to the only relevant information for the table of contents
    const simulationSections = results.map((result) => {
        return {
            name: result.title,
            id: transformPlotTitle(result.title),
        };
    });

    let tocExpanded = isExpanded ? "Collapse" : "Expand";
    const navClass = isExpanded ? "expanded" : "collapsed";
    tocExpanded += " table of contents";

    return (
        <nav
            aria-label="Table of contents"
            className={`simulation-toc ${navClass}`}
        >
            <h3 className="toc-title">Jump To A Graph</h3>
            {isExpanded ? (
                <>
                    <ul className="simulation-toc-list">
                        {simulationSections.map((section) => (
                            <li key={section.id}>
                                <Link
                                    className={`${activeID === section.id ? "active" : ""}`}
                                    to={`#${section.id}`}
                                    mask="/simulation"
                                    replace
                                >
                                    {section.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </>
            ) : null}
            <button
                className={`${navClass}`}
                onClick={() => setIsExpanded(!isExpanded)}
                aria-label={tocExpanded}
            >
                {isExpanded ? "‹" : "›"}
            </button>
        </nav>
    );
}

export default function Results({
    result,
}: {
    result?: SimulationRunResponse;
}) {
    if (!result || !result.ok) {
        return (
            <p className="run-status" role="alert">
                An error happened while attempting to run the simulation. Please
                try again.
            </p>
        );
    }

    // hook used for determining which element is the first visible on the screen
    const activeID = ActiveHighlight({ selector: ".line-plot h2" });

    const accumulateTimesteps = (timestep: number[], index: number): Point => {
        return [index, timestep.reduce((acc: number, x: number) => acc + x, 0)];
    };
    const cumulativeState = (outcome: Point[]) => {
        const to_return: Point[] = outcome.map((x: number[]) => [x[0], x[1]]);
        for (let i = 1; i < to_return.length; i++) {
            to_return[i][1] = to_return[i][1] + to_return[i - 1][1];
        }
        return to_return;
    };
    function sumResults(a: [number, number][], b: [number, number][]): Point[] {
        // let `a` always be the longer array if relevant
        const [x, y] = a.length >= b.length ? [a, b] : [b, a];
        return x.map((v, i) => [v[0], v[1] + (y[i][1] ?? 0)]);
    }

    // confirm there's a usable body. exit with warning if not.
    const resultBody: string =
        typeof result["result"] === "string" ? result["result"] : "";
    if (resultBody === "") {
        return <p>There was an issue with the simulation outcomes.</p>;
    }

    const modelOutcome = parseSimulationModelOutcome(resultBody);
    if (modelOutcome === null) {
        return <p>There was an issue with the simulation outcomes.</p>;
    }

    // construct base case values
    const inputs = useInputs();
    const basecaseTimesteps = basecase.filter(
        (datapoint) => datapoint.timestep <= inputs.duration,
    );
    // create an empty array for each timestep
    const basecaseResults: BaseCaseResults = {
        population: Array.from({ length: inputs.duration + 1 }, () => []),
        moudAdmissions: Array.from({ length: inputs.duration + 1 }, () => []),
        totalOD: Array.from({ length: inputs.duration + 1 }, () => []),
        undiscountedCost: Array.from({ length: inputs.duration + 1 }, () => []),
        discountedCost: Array.from({ length: inputs.duration + 1 }, () => []),
        fatalOD: Array.from({ length: inputs.duration + 1 }, () => []),
        bgDeath: Array.from({ length: inputs.duration + 1 }, () => []),
    };
    basecaseTimesteps.map((datapoint: BaseCaseDataPoint): void => {
        basecaseResults["population"][datapoint.timestep].push(datapoint.state);
        basecaseResults["moudAdmissions"][datapoint.timestep].push(
            datapoint.admissions,
        );
        basecaseResults["totalOD"][datapoint.timestep].push(
            datapoint.total_overdose,
        );
        basecaseResults["undiscountedCost"][datapoint.timestep].push(
            datapoint.undiscounted_healthcare_system,
        );
        basecaseResults["discountedCost"][datapoint.timestep].push(
            datapoint.discounted_healthcare_system,
        );
        basecaseResults["fatalOD"][datapoint.timestep].push(
            datapoint.fatal_overdose,
        );
        basecaseResults["bgDeath"][datapoint.timestep].push(
            datapoint.background_death,
        );
    });
    const basecasePopulation =
        basecaseResults["population"].map(accumulateTimesteps);
    const basecaseAdmissions =
        basecaseResults["moudAdmissions"].map(accumulateTimesteps);
    const basecaseTotalOD = basecaseResults["totalOD"].map(accumulateTimesteps);
    const basecaseUndiscountedCost =
        basecaseResults["undiscountedCost"].map(accumulateTimesteps);
    const basecaseDiscountedCost =
        basecaseResults["discountedCost"].map(accumulateTimesteps);
    const basecaseFatalOD = basecaseResults["fatalOD"].map(accumulateTimesteps);
    const basecaseBGDeath = basecaseResults["bgDeath"].map(accumulateTimesteps);

    // background death
    const bgDeathData =
        modelOutcome["background_death"].map(accumulateTimesteps);
    const cumulativeBGDeathData = cumulativeState(bgDeathData);
    // overdose
    const totalOD = modelOutcome["total_overdose"].map(accumulateTimesteps);
    const cumulativeTotalOD = cumulativeState(totalOD);
    // fatal overdoses
    const fatalOD = modelOutcome["fatal_overdose"].map(accumulateTimesteps);
    const cumulativeFatalOD = cumulativeState(fatalOD);
    // state (total population) -- no cumulative because that doesn't make sense
    const population = modelOutcome["state"].map(accumulateTimesteps);
    // intervention admissions
    const moudAdmissions =
        modelOutcome["intervention_admission"].map(accumulateTimesteps);
    const undiscountedCost = modelOutcome["undiscounted_total_cost"]?.map(
        (cost: number, index: number): Point => {
            return [index, cost];
        },
    );
    const discountedCost = modelOutcome["discounted_total_cost"].map(
        (cost: number, index: number): Point => {
            return [index, cost];
        },
    );
    const cumulativeUDCost = cumulativeState(undiscountedCost);
    const cumulativeDCost = cumulativeState(discountedCost);

    const linePlots: LinePlotProps[] = [
        {
            type: "multiline",
            title: "Population Count Over Time",
            xTitle: "Week",
            yTitle: "Population",
            data: [
                { value: population, name: "Simulated population" },
                {
                    value: basecasePopulation,
                    name: "MA base case population",
                    basecase: true,
                },
            ],
        },
        {
            type: "multiline",
            title: "Total Overdose Count Over Time",
            xTitle: "Week",
            yTitle: "Overdoses",
            data: [
                {
                    value: totalOD,
                    name: "Simulated total overdoses",
                },
                {
                    value: basecaseTotalOD,
                    name: "MA base case total overdoses",
                    basecase: true,
                },
            ],
            perTimestep: true,
        },
        {
            type: "multiline",
            title: "Cumulative Total Overdose Count Over Time",
            xTitle: "Week",
            yTitle: "Overdoses",
            data: [
                {
                    value: cumulativeTotalOD,
                    name: "Simulated cumulative total overdoses",
                },
                {
                    value: cumulativeState(basecaseTotalOD),
                    name: "MA base case cumulative total overdoses",
                    basecase: true,
                },
            ],
        },
        {
            type: "multiline",
            title: "MOUD Admissions Per Timestep",
            xTitle: "Week",
            yTitle: "Admissions",
            data: [
                {
                    value: moudAdmissions,
                    name: "Simulated MOUD admissions",
                },
                {
                    value: basecaseAdmissions,
                    name: "MA base case MOUD admissions",
                    basecase: true,
                },
            ],
            perTimestep: true,
        },
        {
            type: "multiline",
            title: "Costs Per Timestep",
            xTitle: "Week",
            yTitle: "Cost (USD)",
            data: [
                { value: undiscountedCost, name: "Undiscounted cost" },
                { value: discountedCost, name: "Discounted cost" },
                {
                    value: basecaseUndiscountedCost,
                    name: "MA base case undiscounted cost",
                    basecase: true,
                },
                {
                    value: basecaseDiscountedCost,
                    name: "MA base case discounted cost",
                    basecase: true,
                },
            ],
            perTimestep: true,
        },
        {
            type: "multiline",
            title: "Cumulative Costs Per Timestep",
            xTitle: "Week",
            yTitle: "Cost (USD)",
            data: [
                { value: cumulativeUDCost, name: "Undiscounted cost" },
                { value: cumulativeDCost, name: "Discounted cost" },
                {
                    value: cumulativeState(basecaseUndiscountedCost),
                    name: "MA base case undiscounted cost",
                    basecase: true,
                },
                {
                    value: cumulativeState(basecaseDiscountedCost),
                    name: "MA base case discounted cost",
                    basecase: true,
                },
            ],
            perTimestep: true,
        },
        {
            type: "multiline",
            title: "Death By Simulation Timestep",
            xTitle: "Week",
            yTitle: "Deaths",
            data: [
                { value: bgDeathData, name: "Per-timestep background death" },
                { value: fatalOD, name: "Per-timestep fatal overdose death" },
                {
                    value: sumResults(bgDeathData, fatalOD),
                    name: "Per-timestep total death",
                },
                {
                    value: basecaseBGDeath,
                    name: "MA base case per-timestep background death",
                    basecase: true,
                },
                {
                    value: basecaseFatalOD,
                    name: "MA base case per-timestep fatal overdose death",
                    basecase: true,
                },
                {
                    value: sumResults(basecaseBGDeath, basecaseFatalOD),
                    name: "MA base case per-timestep total death",
                    basecase: true,
                },
            ],
            perTimestep: true,
        },
        {
            type: "multiline",
            title: "Cumulative Death By Simulation Timestep",
            xTitle: "Week",
            yTitle: "Deaths",
            data: [
                {
                    value: cumulativeBGDeathData,
                    name: "Cumulative background death",
                },
                {
                    value: cumulativeFatalOD,
                    name: "Cumulative fatal overdose death",
                },
                {
                    value: sumResults(cumulativeBGDeathData, cumulativeFatalOD),
                    name: "Cumulative total death",
                },
                {
                    value: cumulativeState(basecaseBGDeath),
                    name: "MA base case cumulative background death",
                    basecase: true,
                },
                {
                    value: cumulativeState(basecaseFatalOD),
                    name: "MA base case cumulative fatal overdose death",
                    basecase: true,
                },
                {
                    value: sumResults(
                        cumulativeState(basecaseBGDeath),
                        cumulativeState(basecaseFatalOD),
                    ),
                    name: "MA base case cumulative total death",
                    basecase: true,
                },
            ],
            perTimestep: true,
        },
    ];

    return (
        <>
            <ResultsTOC results={linePlots} activeID={activeID} />
            <div className="results-main flex flex-col">
                {linePlots.map((plot: LinePlotProps, index: number) => {
                    const plotProps = {
                        ...plot,
                        id: transformPlotTitle(plot.title),
                        csvFileName: csvName(plot.title),
                    };
                    switch (plot.type) {
                        case "line":
                            return (
                                <LinePlot
                                    key={index}
                                    {...(plotProps as SingleLinePlotProps)}
                                />
                            );
                        case "multiline":
                            return (
                                <MultiLinePlot
                                    key={index}
                                    {...(plotProps as MultiLinePlotProps)}
                                />
                            );
                        default:
                            console.error("Invalid line plot type specified!");
                            return null;
                    }
                })}
            </div>
        </>
    );
}
