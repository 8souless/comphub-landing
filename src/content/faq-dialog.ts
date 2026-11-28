// Copy for the FAQ dialogue scene (src/components/FaqAct.astro). The questions and answers themselves stay in
// CONTENT.faq (src/content/content.ts); this file only names the two speakers and labels the controls.
export interface FaqDialogCopy {
  /** Accessible name of the question row (role=tablist). */
  tablistLabel: string;
  /** Nameplate of the small chibi Operator, who asks. */
  asker: string;
  /** Nameplate of the big Operator, who answers. */
  answerer: string;
  /** Screen-reader prefixes read before each bubble. */
  srQuestion: string;
  srAnswer: string;
  /** Lead under the heading. */
  lead: string;
}

export const FAQ_DIALOG: FaqDialogCopy = {
  tablistLabel: 'Questions',
  asker: 'Mini Operator',
  answerer: 'Operator',
  srQuestion: 'Question: ',
  srAnswer: 'Answer: ',
  lead: 'Pick a question. The Mini Operator asks, the Operator answers.',
};
