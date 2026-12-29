import type {
    Point,
    Region,
    PlotMargins,
    LinePlotProps,
    MultiLineData,
    MultiLinePlotProps,
    AxisArguments,
    LegendOptions,
} from "./types";

import * as d3 from "d3";
import { useRef, useEffect } from "react";
import { SYNDEMICS_PINK, SYNDEMICS_CYAN, SYNDEMICS_BLUE } from "~/globals";
import { Button } from "@components/ui/button";
import { csvValue } from "./utils";

// internal constants
const TOOLTIP_TEXT = "Use your cursor for detailed information";
const si = d3.format("~s");
const formatBillions = (v: number | { valueOf(): number }) =>
    si(v).replace("G", "B");
const tooltipFormat = d3.format(",.0f");

function plottedPoints(data: Point[], perTimestep?: boolean): Point[] {
    return perTimestep ? data.filter(([week]) => week >= 1) : data;
}

export function pointsToCsv(
    data: Point[],
    xLabel: string = "x",
    yLabel: string = "y",
): string {
    return [[xLabel, yLabel], ...data]
        .map((row) => row.map(csvValue).join(","))
        .join("\r\n");
}

export function multiLineDataToCsv(
    data: MultiLineData[],
    xLabel: string = "x",
    yLabel: string = "y",
    perTimestep?: boolean,
): string {
    const rows = data.flatMap((series) =>
        plottedPoints(series.value, perTimestep).map((point) => [
            point[0],
            series.name,
            point[1],
        ]),
    );

    return [[xLabel, "Series", yLabel], ...rows]
        .map((row) => row.map(csvValue).join(","))
        .join("\r\n");
}

function downloadCsv(csv: string, fileName: string) {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
}

function createLegend(
    svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
    colors: d3.ScaleOrdinal<string, string>,
    data: (string | boolean | undefined)[],
    options: LegendOptions,
) {
    const {
        containerWidth,
        legendLabel = "Legend",
        width = 100,
        height = 50,
        colorWidth = 15,
        colorHeight = 2,
        xMargin = 5,
        yMargin = 8,
        alignRight = true,
    } = options;

    const xPosition = alignRight ? containerWidth - width : xMargin;
    const colorDomain = colors.domain();
    const legendY = d3
        .scaleBand()
        .domain(data.map((d => d[0])))
        .rangeRound([0, height])
        .paddingInner(0.2);

    const legend = svg
        .append("g")
        .attr("x", xPosition)
        .attr("y", yMargin)
        .attr("height", height)
        .attr("width", width);

    // line examples
    const line = d3.line<Point>();
    legend
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("stroke", (d, index) =>
            d[1] ? colors(index - data.length / 2): colors(index))
        .attr("stroke-width", colorHeight)
        .attr("stroke-dasharray", (d) => d[1] ? "2 1": "")
        .attr("d",
            d => line([
                [xPosition, legendY(d[0]) + 2 * yMargin + 1],
                [xPosition + colorWidth, legendY(d[0]) + 2 * yMargin + 1]
            ] as Point[]));

    // names
    legend
        .selectAll("text")
        .data(data)
        .join("text")
        .attr("x", xPosition + colorWidth + xMargin)
        .attr("y", (d) => (legendY(d[0]) ?? 0) + 2 * yMargin + 1)
        .attr("font-size", "0.5rem")
        .attr("alignment-baseline", "central")
        .text((_, index) => data[index][0]);

    const boxPosition = xPosition - xMargin;

    legend
        .append("rect")
        .attr("x", boxPosition)
        .attr("y", yMargin)
        // rounded corners of bounding rectangle
        .attr("rx", xMargin)
        .attr("ry", xMargin)
        .attr("height", height + 2 * yMargin)
        .attr("width", width)
        .attr("stroke", "var(--primary-color)")
        .attr("stroke-width", 2)
        .attr("fill", "none");

    // Legend Label
    const filter = svg
        .append("filter")
        .attr("id", "legend-filter")
        // x of -0.1 and width of 1.2 are complementary - they center the
        // legend label
        .attr("x", -0.1)
        .attr("y", 0)
        .attr("width", 1.2)
        .attr("height", 1);
    filter.append("feFlood").attr("flood-color", "white");
    filter.append("feComposite").attr("in", "SourceGraphic");

    legend
        .append("text")
        .attr("x", boxPosition + width / 2)
        .attr("y", yMargin + (height + 2 * yMargin))
        .attr("font-size", "0.5rem")
        .attr("text-anchor", "middle")
        .attr("alignment-baseline", "middle")
        .attr("font-weight", "600")
        .attr("fill", "var(--tertiary-color)")
        .attr("filter", "url(#legend-filter)")
        .text(legendLabel);
}

function PlotTitle({
    title,
    id,
    onDownload,
}: {
    title: string;
    id?: string;
    onDownload?: () => void;
}) {
    if (!title) {
        return null;
    }

    return (
        <div className="line-plot-title-row">
            <h2 id={id}>{title}</h2>
            {onDownload ? (
                <Button
                    className="plot-download-button"
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label="Download CSV"
                    onClick={onDownload}
                >
                    Download
                </Button>
            ) : null}
        </div>
    );
}

function pointRange(
    data: (Point | MultiLineData)[],
    dim: number,
): [number, number] | undefined {
    if (dim > 1 || dim < 0) {
        return undefined;
    }
    const values: number[] = [];
    for (const item of data) {
        if ("value" in item) {
            // MultiLineData
            values.push(...item.value.map((p) => p[dim]));
        } else {
            // Point
            values.push(item[dim]);
        }
    }

    const min = d3.min(values) ?? 0;
    const max = d3.max(values) ?? 0;
    return [min, max];
}

function createTooltip(
    svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
    margin: PlotMargins,
) {
    const tooltip = svg.append("g");
    tooltip
        .append("text")
        .attr("x", margin.left)
        .attr("y", margin.top)
        .style("fill", "#777")
        .text(TOOLTIP_TEXT);
    return tooltip;
}

function createAxes({
    svg,
    x,
    y,
    width,
    height,
    xTitle,
    yTitle,
    maxPoints,
    margin,
}: AxisArguments) {
    // add the x-axis
    // the constant 80 was chosen arbitrarily
    svg.append("g")
        .attr("transform", `translate(0, ${height - margin.bottom})`)
        .call(
            d3
                .axisBottom(x)
                .ticks(
                    maxPoints < 10 ? maxPoints : width / 80,
                    maxPoints < 10 ? "g" : "d",
                )
                .tickSizeOuter(0),
        );
    if (xTitle) {
        svg.append("text")
            .attr("transform", `translate(${width / 2}, ${height})`)
            .attr("text-anchor", "middle")
            .attr("alignment-baseline", "after-edge")
            .attr("font-size", "0.8rem")
            .text(xTitle);
    }

    // add the y-axis
    const yAxis = d3.axisLeft(y).ticks(20).tickFormat(formatBillions);
    svg.append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call((g) => {
            yAxis(g);
        })
        .call((g) => g.selectAll(".domain").remove());
    // transforming the axis label so that it is 12 units closer to the axis
    // and rotating (-90 degrees) so that the bottom of the text faces the
    // axis
    if (yTitle) {
        svg.append("text")
            .attr("transform", `translate(12, ${height / 2}) rotate(-90)`)
            .attr("text-anchor", "middle")
            .attr("font-size", "0.8rem")
            .text(yTitle);
    }
}

/*
  Draws a line plot from data of the shape [2, N], e.g. [[0,0], [1,1], [2,2]],
  where N is the number of points in the data set.

  The default argument values are chosen arbitrarily based on trial and error
*/
export default function LinePlot(props: LinePlotProps) {
    const {
        data,
        perTimestep,
        title,
        id,
        csvFileName,
        xTitle,
        yTitle,
        width = 650,
        height = 500,
        margin = {
            top: 20,
            right: 30,
            bottom: 40,
            left: 50,
        },
    } = props;

    // reference for the SVG container
    const plotContainer = useRef<SVGSVGElement | null>(null);

    useEffect(() => {
        if (!plotContainer.current) {
            return;
        }

        const svg = d3.select(plotContainer.current);

        // clear content when refreshing
        svg.selectAll("*").remove();

        if (data.length === 0) {
            return;
        }

        const plottedData = plottedPoints(data, perTimestep);
        if (plottedData.length === 0) {
            return;
        }

        const xMin = d3.min(data, (d) => d[0]) ?? 0;
        const xMax = d3.max(data, (d) => d[0]) ?? 0;

        const x = d3
            .scaleLinear()
            .domain([xMin, xMax])
            .range([margin.left, width - margin.right])
            .nice();
        const yMin = d3.min(data, (d) => d[1]) ?? 0;
        const yMax = d3.max(data, (d) => d[1]) ?? 0;
        const y = d3
            .scaleLinear()
            .domain([yMin >= 0 ? 0 : yMin, yMin == yMax ? yMin + 1 : yMax])
            .range([height - margin.bottom, margin.top + 15])
            .nice();
        const line = d3
            .line<Point>()
            .x((d) => x(d[0]))
            .y((d) => y(d[1]));

        createAxes({
            svg: svg,
            x: x,
            y: y,
            height: height,
            width: width,
            xTitle: xTitle,
            yTitle: yTitle,
            maxPoints: data.length,
            margin: margin,
        });

        const tooltip = createTooltip(svg, margin);
        // line
        svg.append("path")
            .attr("fill", "none")
            .attr("stroke", `${SYNDEMICS_CYAN}`)
            .attr("stroke-width", 2)
            .attr("d", line(plottedData));

        // discrete data points
        const points = svg.append("g").attr("fill", `${SYNDEMICS_BLUE}`);
        // disable individual data points if there is > 3 years of data
        // (the zeroth week + 52 weeks * 3 years)
        if (plottedData.length <= 157) {
            points
                .selectAll<SVGCircleElement, Point>("circle")
                .data(plottedData)
                .join("circle")
                .attr("cx", (d) => x(d[0]))
                .attr("cy", (d) => y(d[1]))
                .attr("r", 1.5);
        }

        const currentPoint = svg
            .append("circle")
            .attr("fill", `${SYNDEMICS_PINK}`)
            .attr("r", 2.5)
            .attr("visibility", "hidden");

        const regions: Region[] = [];
        for (let i = 0; i < plottedData.length; i++) {
            const center = x(plottedData[i][0]);
            let regionWidth;
            if (i === 0) {
                regionWidth =
                    plottedData.length === 1
                        ? width - margin.left - margin.right
                        : x(plottedData[i + 1][0]) - x(plottedData[i][0]);
            } else if (i === plottedData.length - 1) {
                regionWidth = x(plottedData[i][0]) - x(plottedData[i - 1][0]);
            } else {
                regionWidth =
                    (x(plottedData[i + 1][0]) - x(plottedData[i - 1][0])) / 2;
            }
            regions.push({
                position: center - regionWidth / 2,
                width: regionWidth,
                point: plottedData[i],
            });
        }

        svg.append("g")
            .attr("pointer-events", "all")
            .attr("fill", "none")
            .selectAll<SVGRectElement, Region>("rect")
            .data(regions)
            .join("rect")
            .attr("x", (d) => d.position)
            .attr("y", margin.bottom)
            .attr("width", (d) => d.width)
            .attr("height", height - margin.top - margin.bottom)
            .on("mouseover", (_event, d) => {
                tooltip
                    .select("text")
                    .text(`${d.point[0]}; ${tooltipFormat(d.point[1])}`);
                currentPoint
                    .attr("cx", x(d.point[0]))
                    .attr("cy", y(d.point[1]))
                    .attr("visibility", "visible");
            })
            .on("mouseout", () => {
                tooltip.select("text").text(TOOLTIP_TEXT);
                currentPoint.attr("visibility", "hidden");
            });
    }, [
        data,
        perTimestep,
        xTitle,
        yTitle,
        width,
        height,
        margin,
        plotContainer,
    ]);

    return (
        <div className="line-plot">
            <PlotTitle
                title={title}
                id={id}
                onDownload={
                    csvFileName
                        ? () =>
                              downloadCsv(
                                  pointsToCsv(
                                      plottedPoints(data, perTimestep),
                                      xTitle,
                                      yTitle,
                                  ),
                                  csvFileName,
                              )
                        : undefined
                }
            />
            <svg viewBox={`0 0 ${width} ${height}`} ref={plotContainer} />
        </div>
    );
}

export function MultiLinePlot(props: MultiLinePlotProps) {
    const {
        data,
        perTimestep,
        title,
        id,
        csvFileName,
        xTitle,
        yTitle,
        width = 650,
        height = 500,
        margin = {
            top: 20,
            right: 30,
            bottom: 40,
            left: 50,
        },
    } = props;

    // reference for the SVG container
    const plotContainer = useRef<SVGSVGElement | null>(null);

    useEffect(() => {
        if (!plotContainer.current) {
            return;
        }

        const svg = d3.select(plotContainer.current);

        // clear content when refreshing
        svg.selectAll("*").remove();

        if (data.length === 0) {
            return;
        }

        // Keep the axis domain based on the full data, but do not plot week 0.
        const plottedData = data.map((series) => ({
            ...series,
            value: plottedPoints(series.value, perTimestep),
        }));

        const xRange = pointRange(data, 0);
        if (!xRange) {
            return;
        }
        const [xMin, xMax] = xRange;
        const x = d3
            .scaleLinear()
            .domain([xMin, xMax])
            .range([margin.left, width - margin.right])
            .nice();

        const yRange = pointRange(data, 1);
        if (!yRange) {
            return;
        }
        const [yMin, yMax] = yRange;
        const y = d3
            .scaleLinear()
            .domain([yMin >= 0 ? 0 : yMin, yMax])
            .range([height - margin.bottom, margin.top + 15])
            .nice();

        const colors: d3.ScaleOrdinal<number, string, never> = d3
            .scaleOrdinal<number, string, never>()
            .range([SYNDEMICS_PINK, SYNDEMICS_BLUE, SYNDEMICS_CYAN]);

        // put all plotted data into a single, flat array
        const points: (number | string | boolean)[][] = plottedData.flatMap(
            (d) =>
                d.value.map((pt) => [
                    x(pt[0]),
                    y(pt[1]),
                    d.name,
                    pt[0],
                    pt[1],
                    d.basecase ? d.basecase : false,
                ]),
        );

        const legendData = plottedData.map((d) => [d.name, d.basecase]);

        // check the highest data point count across all data, use that to
        // decide how to draw ticks on the x-axis
        const maxPoints = Math.max(...plottedData.map((p) => p.value.length));

        createAxes({
            svg: svg,
            x: x,
            y: y,
            height: height,
            width: width,
            xTitle: xTitle,
            yTitle: yTitle,
            maxPoints: maxPoints,
            margin: margin,
        });

        // group the points by series
        const groups = d3.rollup(
            points,
            (v) => Object.assign(v, { z: v[0][2] }),
            (d) => d[2],
        );

        // draw each curve in data as paths
        const line = d3.line<Point>();
        const path = svg
            .append("g")
            .attr("stroke-width", 2)
            .attr("fill", "transparent")
            .selectAll("path")
            .data(groups.values())
            .join("path")
            .style("mix-blend-mode", "multiply")
            .attr("stroke", (d, i: number): string =>
                d[0][d[0].length - 1] ? colors(i - data.length / 2) : colors(i),
            )
            .attr("stroke-dasharray", (d): string =>
                d[0][d[0].length - 1] ? "8 4" : "",
            )
            .attr("d", (group) => {
                const pts = group.map(
                    ([x, y]) => [x as number, y as number] as Point,
                );
                return line(pts);
            });

        createLegend(svg, colors, legendData, {
            containerWidth: width,
        });

        const currentPoint = svg.append("g").attr("visibility", "hidden");

        currentPoint.append("circle").attr("fill", `#000`).attr("r", 2.5);

        const tooltip = createTooltip(svg, margin);
        svg.on("pointerenter", pointerentered)
            .on("pointermove", pointermoved)
            .on("pointerleave", pointerleft)
            .on("touchstart", (e) => e.preventDefault());

        function pointermoved(event: MouseEvent) {
            const [xm, ym] = d3.pointer(event);
            const index: number | undefined = d3.leastIndex(
                points as Iterable<[number, number]>,
                ([x, y]: [number, number]) => Math.hypot(x - xm, y - ym),
            );
            if (index === undefined) {
                return;
            }
            const [x, y, name, v0, v1] = points[index];
            path.style("stroke", ({ z }) => (z === name ? null : "#ddd"))
                .filter(({ z }) => z === name)
                .raise();
            currentPoint.attr("transform", `translate(${x}, ${y})`);
            tooltip
                .select("text")
                .text(`${name}: ${v0}; ${tooltipFormat(v1 as number)}`);
        }

        function pointerentered() {
            path.style("mix-blend-mode", null).style("stroke", "#ddd");
            currentPoint.attr("visibility", "visible");
        }

        function pointerleft() {
            path.style("mix-blend-mode", "multiply").style("stroke", null);
            currentPoint.attr("visibility", "hidden");
            tooltip.select("text").text(TOOLTIP_TEXT);
        }
    }, [
        data,
        perTimestep,
        xTitle,
        yTitle,
        width,
        height,
        margin,
        plotContainer,
    ]);

    return (
        <div className="line-plot">
            <PlotTitle
                title={title}
                id={id}
                onDownload={
                    csvFileName
                        ? () =>
                              downloadCsv(
                                  multiLineDataToCsv(
                                      data,
                                      xTitle,
                                      yTitle,
                                      perTimestep,
                                  ),
                                  csvFileName,
                              )
                        : undefined
                }
            />
            <svg viewBox={`0 0 ${width} ${height}`} ref={plotContainer} />
        </div>
    );
}
