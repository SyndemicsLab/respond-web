// Package types
import {
    parseSimulationModelOutcome,
    type SimulationRunResponse,
} from "@components/simulation/types";
import type { Intervention } from "~/features/simulation/model";

// Node, React, and React Router imports
import { useState } from "react";

// Component imports
import GeneralInputs from "@simulation/general-inputs";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogDescription,
    // DialogFooter,
} from "@components/ui/dialog";
import type { Point, MultiLineData } from "@simulation/viz/line-plot";
import Interventions from "@simulation/interventions";
import { Link } from "react-router";
import { LoadIndicator } from "@components/ui/mock/timed-loader";
import LinePlot, { MultiLinePlot } from "@simulation/viz/line-plot";
import basecase from "~/data/basecase.json";
import { useInputs } from "@components/input-contexts";
// import EmailIntake from "@simulation/emailintake";

type LinePlotBase = {
    title: string;
    xTitle: string;
    yTitle: string;
    perTimestep?: boolean;
};

type SingleLinePlotProps = LinePlotBase & { type: "line"; data: Point[] };

type MultiLinePlotProps = LinePlotBase & {
    type: "multiline";
    data: MultiLineData[];
};

type LinePlotProps = SingleLinePlotProps | MultiLinePlotProps;

type Separator = "-" | "_";

type BaseCaseDataPoint = {
    timestep: number;
    intervention: string;
    behavior: string;
    state: number;
    admissions: number;
    total_overdose: number;
    fatal_overdose: number;
    background_death: number;
    undiscounted_healthcare_system: number;
    discounted_healthcare_system: number;
};

type BaseCaseResults = {
    population: number[][];
    moudAdmissions: number[][];
    totalOD: number[][];
    undiscountedCost: number[][];
    discountedCost: number[][];
    fatalOD: number[][];
    bgDeath: number[][];
};

function transformPlotTitle(title: string, separator: Separator = "-") {
    return title.toLowerCase().replace(/ /g, separator);
}

function csvName(title: string) {
    return `${transformPlotTitle(title, "_")}.csv`;
}

function ResultsTOC({ results }: { results: LinePlotProps[] }) {
    const [isExpanded, setIsExpanded] = useState(true);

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

export function RunStatus({ result }: { result?: SimulationRunResponse }) {
    if (!result || !result.ok) {
        return (
            <p className="run-status" role="alert">
                An error happened while attempting to run the simulation. Please
                try again.
            </p>
        );
    }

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
            <ResultsTOC results={linePlots} />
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

export default function Input({
    handleSubmit,
    nameValidationError,
    interventionNameErrors,
    populationConstraintError,
    presets,
    pending,
    runResult,
}: {
    handleSubmit: () => boolean;
    nameValidationError: string | null;
    interventionNameErrors: Record<number, string>;
    populationConstraintError: string | null;
    presets: Intervention[];
    pending: boolean;
    runResult?: SimulationRunResponse;
}) {
    const [resultsOpen, setResultsOpen] = useState(false);

    // prevents the last set of results from flashing in before a new simulation
    // starts running
    const [resultsReset, setResultsReset] = useState(false);
    function resetResults(open: boolean) {
        const wait = () => new Promise((resolve) => setTimeout(resolve, 100));
        if (!open) {
            setResultsReset(true);
        } else {
            wait().then(() => setResultsReset(false));
        }
        setResultsOpen(open);
    }

    return (
        <>
            <h1>General Inputs</h1>
            <GeneralInputs />
            <h1>Intervention Inputs</h1>
            <Interventions presets={presets} />
            <Dialog open={resultsOpen} onOpenChange={resetResults}>
                <DialogTrigger asChild>
                    <button
                        className="run-text"
                        type="submit"
                        onClick={(event) => {
                            if (!handleSubmit()) {
                                event.preventDefault();
                            }
                        }}
                        disabled={
                            pending ||
                            nameValidationError !== null ||
                            populationConstraintError !== null
                        }
                    >
                        {pending ? "Running..." : "Run"}
                    </button>
                </DialogTrigger>
                {nameValidationError || populationConstraintError ? (
                    <>
                        <p
                            className="run-status"
                            role="alert"
                            aria-live="polite"
                        >
                            There is at least one error. Resolve all errors to
                            run the simulation:
                        </p>
                        {Object.keys(interventionNameErrors).length ||
                        populationConstraintError ? (
                            <div className="run-error-list">
                                <ol>
                                    {Object.entries(interventionNameErrors).map(
                                        (value: [string, string]) => {
                                            return (
                                                <li key={value[0]}>
                                                    {`${value[1]}`}
                                                </li>
                                            );
                                        },
                                    )}
                                    {populationConstraintError ? (
                                        <li>{populationConstraintError}</li>
                                    ) : null}
                                </ol>
                            </div>
                        ) : null}
                    </>
                ) : null}
                <DialogContent className="rounded-2xl bg-white">
                    <DialogHeader>
                        <DialogTitle>Simulation Results</DialogTitle>
                        <DialogDescription>
                            It may take several minutes for the model to execute
                            and for results to populate. This tool is a
                            simulation model. The accuracy of the numbers is
                            reflective of the provided data and the assumptions
                            made in the model structure. These results should
                            not be considered guaranteed outcomes.
                        </DialogDescription>
                    </DialogHeader>
                    <div id="results">
                        {pending || resultsReset ? (
                            <LoadIndicator />
                        ) : (
                            <RunStatus result={runResult} />
                        )}
                    </div>
                    {/*
                       Commenting out the email intake until it's functional
                        <DialogFooter>
                            <EmailIntake />
                        </DialogFooter>
                    */}
                </DialogContent>
            </Dialog>
        </>
    );
}
