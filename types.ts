
export type Severity = 'Critical' | 'Warning' | 'Suggestion';

export interface ReviewFeedback {
  lineNumber: number;
  severity: Severity;
  comment: string;
}
