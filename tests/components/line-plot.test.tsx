import type { Point } from "@simulation/viz/types";
import {
    multiLineDataToCsv,
    pointsToCsv,
} from "@simulation/viz/line-plot";

describe("pointsToCsv", () => {
    it("exports population points with the agreed CSV contract", () => {
        const population: Point[] = [
            [0, 1000],
            [1, 995],
            [2, 990],
        ];

        expect(pointsToCsv(population, "Week", "Population")).toBe(
            "Week,Population\r\n0,1000\r\n1,995\r\n2,990",
        );
    });

    it("exports multi-line data in long format without week zero", () => {
        expect(
            multiLineDataToCsv(
                [
                    {
                        name: "Background Death",
                        value: [
                            [0, 1],
                            [1, 2],
                        ],
                    },
                    {
                        name: "Fatal Overdose Death",
                        value: [
                            [0, 3],
                            [1, 4],
                        ],
                    },
                ],
                "Week",
                "Deaths",
                true,
            ),
        ).toBe(
            "Week,Series,Deaths\r\n1,Background Death,2\r\n1,Fatal Overdose Death,4",
        );
    });

    it("escapes CSV labels", () => {
        expect(
            multiLineDataToCsv(
                [
                    {
                        name: 'Death, "total"',
                        value: [[1, 2]],
                    },
                ],
                "Week",
                "Deaths",
            ),
        ).toBe('Week,Series,Deaths\r\n1,"Death, ""total""",2');
    });
});
