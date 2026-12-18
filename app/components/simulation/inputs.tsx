// Package types
import {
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
import Interventions from "@simulation/interventions";
import { LoadIndicator } from "@components/ui/mock/timed-loader";
import Results from "./results";
// import EmailIntake from "@simulation/emailintake";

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
                            <Results result={runResult} />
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
