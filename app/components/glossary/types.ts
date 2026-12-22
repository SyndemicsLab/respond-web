// types
import type { ReactNode } from "react";

export interface GeneralItem {
    title: string;
    body: ReactNode | ReactNode[];
    sources?: (string | ReactNode)[];
}

export interface TreatmentItem {
    [index: string]: string | ReactNode | ReactNode[];
    title: string;
    mainBody: ReactNode | ReactNode[];
    howItWorks?: ReactNode | ReactNode[];
    treatment?: ReactNode | ReactNode[];
    administration?: ReactNode | ReactNode[];
    brands?: ReactNode | ReactNode[];
    names?: ReactNode | ReactNode[];
    moreInformation?: ReactNode | ReactNode[];
    sources?: (string | ReactNode)[];
}
