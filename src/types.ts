export type Mcq = {
    id: string;
    q: string;
    options: string[];
    correct: number;
    why: string;
    hint: string;
};

export type Chunk = {
    id: string;
    title: string;
    idea: string[];
    example?: string;
    checks?: Mcq[];
};

export type Section = {
    id: string;
    title: string;
    chunks: Chunk[];
};

export type Term = {
    id: string;
    en: string;
    ar: string;
    line: string;
};

export type Essay = {
    id: string;
    q: string;
    hint: string;
    answer: string[];
};

export type Subject = {
    id: string;
    title: string;
    short: string;
    exam: string;
    intro: string;
    ready: boolean;
    sections: Section[];
    terms: Term[];
    mcq: Mcq[];
    essays: Essay[];
};
