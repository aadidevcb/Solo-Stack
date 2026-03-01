export type ScrapedSignal = {
  company_name: string;
  platform: string;
  raw_text: string;
  source_url: string;
  author: string;
  star_rating: number;
};

export type EnrichedSignal = ScrapedSignal & {
  pain_category: string;
  severity: number;
  skill_needed: string;
  is_actionable: boolean;
  summary: string;
};
