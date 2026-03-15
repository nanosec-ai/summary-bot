export interface SummarizeInput {
  text: string;
  max_length?: number;
  format?: string;
}

export interface SummarizeOutput {
  summary: string;
  key_findings: string[];
  action_items: string[];
  original_length: number;
  summary_length: number;
  compression_ratio: string;
}
