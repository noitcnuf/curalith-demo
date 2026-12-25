export type Language = 'tr' | 'en';
export type Text = Record<Language, string>;
export type Eye = 'right' | 'left';
export type Model = 'A' | 'B' | 'C';
export type Test = 'pressure' | 'fibres' | 'field' | 'signal' | 'acuity';

/** Where a finding comes from: words in the note, one cell of the measurements, or a place on an image. */
export type Source =
  | { kind: 'note'; id: string; quote: Text }
  | { kind: 'cell'; test: Test; eye: Eye; visit: number; value: number }
  | { kind: 'image'; image: 'disc' | 'field'; eye: Eye; region: string };

export interface Finding {
  model: Model;
  topic: string;
  /** What the finding holds, as a key: two models agree when their keys are the same. */
  position: string;
  text: Text;
  sources: Source[];
}

export interface PatientRecord {
  visits: string[];
  note: { id: string; text: Text }[];
  measurements: Record<Test, Record<Eye, number[]>>;
  /** The places a finding may point to, on each eye's drawing. */
  regions: Record<'disc' | 'field', Record<Eye, string[]>>;
}

export type Problem =
  | { rule: 'has_source' }
  | { rule: 'quote_in_note'; id: string }
  | { rule: 'value_in_cell'; claimed: number; recorded: number; test: Test; eye: Eye; visit: number; foundAt: { eye: Eye; visit: number }[] }
  | { rule: 'region_on_image' }
  | { rule: 'no_loose_number'; number: number };

export interface Group {
  topic: string;
  state: 'agree' | 'single' | 'differ';
  findings: Finding[];
}

/** The physician picks what one of the models holds, or writes a reading of their own. */
export type Decision = { position: string } | { own: string };
export type Decisions = Record<string, Decision>;

export interface Line {
  id: string;
  text: Text;
  sources: Source[];
  from: 'record' | 'calculation' | 'models' | 'physician' | 'literature';
  models?: Model[];
  link?: string;
}
export interface Section { id: 'measured' | 'assessment' | 'unknown' | 'tests'; lines: Line[] }
