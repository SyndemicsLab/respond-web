// types
import type { ReactNode } from "react";

interface GeneralItem {
    title: string;
    body: ReactNode | ReactNode[];
    sources?: (string | ReactNode)[];
}

interface TreatmentItem {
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

interface GlossaryItem {
    title: string;
    id: string;
    body: ReactNode;
}

interface GlossaryData {
    [id: string]: GlossaryItem[];
    general: GlossaryItem[];
    treatment: GlossaryItem[];
    oud: GlossaryItem[];
}

export type { GeneralItem, TreatmentItem, GlossaryItem, GlossaryData };
