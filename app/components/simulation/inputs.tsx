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
import type { Point } from "@simulation/viz/line-plot";
import Interventions from "@simulation/interventions";
import { Link } from "react-router";
import { LoadIndicator } from "@components/ui/mock/timed-loader";
import LinePlot, { MultiLinePlot } from "@simulation/viz/line-plot";
// import EmailIntake from "@simulation/emailintake";
import { addCommas } from "~/lib/utils";

function ResultsTOC() {
    const [isExpanded, setIsExpanded] = useState(true);

    const simulationSections = [
        {
            id: "population-count-over-time",
            label: "Population Count Over Time",
        },
        {
            id: "total-overdose-count-over-time",
            label: "Total Overdose Count Over Time",
        },
        {
            id: "cumulative-total-overdose-count-over-time",
            label: "Cumulative Total Overdose Count Over Time",
        },
        {
            id: "moud-admissions-per-timestep",
            label: "MOUD Admissions Per Timestep",
        },
        {
            id: "death-by-simulation-timestep",
            label: "Death by Simulation Timestep",
        },
        {
            id: "cumulative-death-by-simulation-timestep",
            label: "Cumulative Death by Simulation Timestep",
        },
    ] as const;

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
                                    {section.label}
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
    const undiscountedCost =
        modelOutcome["undiscounted_total_cost"].map((cost, index): Point => {
            return [index, cost];
        });
    const discountedCost =
        modelOutcome["discounted_total_cost"].map((cost, index): Point => {
            return [index, cost];
        });
    const cumulativeUDCost = cumulativeState(undiscountedCost);
    const cumulativeDCost = cumulativeState(discountedCost);

    return (
        <>
            <LinePlot
                data={population}
                perTimestep={false}
                title="Population Count Over Time"
                id="population-count-over-time"
                csvFileName="population_count_over_time.csv"
                xTitle="Week"
                yTitle="Population"
            />
            <LinePlot
                data={totalOD}
                perTimestep={true}
                title="Total Overdose Count Over Time"
                id="total-overdose-count-over-time"
                csvFileName="total_overdose_count_over_time.csv"
                xTitle="Week"
                yTitle="Overdoses"
            />
            <LinePlot
                data={cumulativeTotalOD}
                perTimestep={false}
                title="Cumulative Total Overdose Count Over Time"
                id="cumulative-total-overdose-count-over-time"
                csvFileName="cumulative_total_overdose_count_over_time.csv"
                xTitle="Week"
                yTitle="Overdoses"
            />
            <LinePlot
                data={moudAdmissions}
                perTimestep={true}
                title="MOUD Admissions Per Timestep"
                id="moud-admissions-per-timestep"
                csvFileName="moud_admissions_per_timestep.csv"
                xTitle="Week"
                yTitle="Admissions"
            />
            <MultiLinePlot
                data={[
                    {
                        value: undiscountedCost,
                        name: "Undiscounted cost",
                    },
                    {
                        value: discountedCost,
                        name: "Discounted cost",
                    },
                ]}
                perTimestep={true}
                title="Cost Per Timestep"
                csvFileName="costs-per-timestep.csv"
                id="cost-per-timestep"
                xTitle="Week"
                yTitle="Cost (USD)"
            />
            <MultiLinePlot
                data={[
                    {
                        value: cumulativeUDCost,
                        name: "Undiscounted cost",
                    },
                    {
                        value: cumulativeDCost,
                        name: "Discounted cost",
                    },
                ]}
                perTimestep={true}
                title="Cumulative Cost Per Timestep"
                id="cumulative-cost-per-timestep"
                csvFileName="cumulative_cost_per_timestep.csv"
                xTitle="Week"
                yTitle="Cost (USD)"
            />
            <MultiLinePlot
                data={[
                    {
                        value: bgDeathData,
                        name: "Per-Timestep Background Death",
                    },
                    {
                        value: fatalOD,
                        name: "Per-Timestep Fatal Overdose Death",
                    },
                    {
                        value: sumResults(bgDeathData, fatalOD),
                        name: "Per-Timestep Total Death",
                    },
                ]}
                perTimestep={true}
                title="Death by Simulation Timestep"
                id="death-by-simulation-timestep"
                csvFileName="death_by_simulation_timestep.csv"
                xTitle="Week"
                yTitle="Deaths"
            />
            <MultiLinePlot
                data={[
                    {
                        value: cumulativeBGDeathData,
                        name: "Cumulative Background Death",
                    },
                    {
                        value: cumulativeFatalOD,
                        name: "Cumulative Fatal Overdose Death",
                    },
                    {
                        value: sumResults(
                            cumulativeBGDeathData,
                            cumulativeFatalOD,
                        ),
                        name: "Cumulative Total Death",
                    },
                ]}
                perTimestep={false}
                title="Cumulative Death by Simulation Timestep"
                id="cumulative-death-by-simulation-timestep"
                csvFileName="cumulative_death_by_simulation_timestep.csv"
                xTitle="Week"
                yTitle="Deaths"
            />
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
                            <>
                                <ResultsTOC />
                                <div className="results-main flex flex-col">
                                    <RunStatus result={runResult} />
                                </div>
                            </>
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
