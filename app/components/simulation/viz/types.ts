import type { ScaleLinear } from "d3-scale";

export interface PlotMargins {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

export interface AxisArguments {
    svg: d3.Selection<SVGSVGElement, unknown, null, undefined>;
    x: ScaleLinear<number, number>;
    y: ScaleLinear<number, number>;
    width: number;
    height: number;
    xTitle: string | undefined;
    yTitle: string | undefined;
    maxPoints: number;
    margin: PlotMargins;
}

// grouped bar plots
export type BarDatum = Record<string, string | number>;

export interface BarPlotProps {
    data: BarDatum[];
    primaryKey: string;
    groupKey: string;
    valueKey: string;
    legendLabel: string;
    title?: string;
    xTitle?: string;
    yTitle?: string;
    width?: number;
    height?: number;
    margin?: PlotMargins;
}

export interface LegendOptions {
    containerWidth: number;
    legendLabel?: string;
    width?: number;
    height?: number;
    colorWidth?: number;
    colorHeight?: number;
    xMargin?: number;
    yMargin?: number;
    alignRight?: boolean;
}

// line plots
export type Point = [number, number];

export interface Region {
    position: number;
    width: number;
    point: Point;
}

export interface LinePlotProps {
    data: Point[];
    perTimestep?: boolean;
    title: string;
    id?: string;
    csvFileName?: string;
    xTitle?: string;
    yTitle?: string;
    width?: number;
    height?: number;
    margin?: PlotMargins;
}

export interface MultiLineData {
    value: Point[];
    name: string;
    basecase?: boolean;
}

export interface MultiLinePlotProps {
    data: MultiLineData[];
    perTimestep?: boolean;
    title: string;
    id?: string;
    csvFileName?: string;
    xTitle?: string;
    yTitle?: string;
    width?: number;
    height?: number;
    margin?: PlotMargins;
}
