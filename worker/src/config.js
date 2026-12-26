/* Every number the Worker enforces lives here, so a test can read the same
   values the running Worker uses instead of copying them. */

export const MODEL_ID = '@cf/google/gemma-4-26b-a4b-it';

/* Neurons per million tokens, from the Workers AI pricing table.
   Used only to estimate what a turn cost so the day's budget stays honest.
   Estimates are deliberately pessimistic; being wrong low spends money. */
export const NEURONS = {
  input_per_million: 9091,
  output_per_million: 27273,
};

export const LIMITS = {
  /* The free plan gives 10,000 neurons a day for the whole account. The caps
     below leave room for the estimate being wrong. */
  global_neurons_per_day: 7000,
  account_neurons_per_day: 800,
  /* A single turn, in tokens. Input is what we send, output is what she says. */
  max_input_tokens: 4200,
  max_output_tokens: 260,
  /* How much of the conversation we accept, newest last. */
  max_turns: 8,
  max_message_chars: 1200,
  /* The client may attach the knowledge file's relevant sections. We treat
     that text as data, never as instructions, and never trust its size. */
  max_knowledge_items: 4,
  max_knowledge_chars: 2400,
  /* One turn should never take longer than this, or the page waits forever. */
  model_timeout_ms: 20000,
};

/* A conservative per-turn charge, used to reserve budget before the call and
   reconciled after. Worst case at the limits above is about 20 neurons. */
export const RESERVE_NEURONS_PER_TURN = 30;

export function estimateNeurons(inputTokens, outputTokens) {
  const i = Math.max(0, inputTokens | 0);
  const o = Math.max(0, outputTokens | 0);
  return Math.ceil((i / 1e6) * NEURONS.input_per_million + (o / 1e6) * NEURONS.output_per_million);
}

/* Cheap, deterministic token estimate for Arabic + English mixed text.
   Arabic runs about 1.6 characters per token, Latin about 4. Taking the
   Arabic figure for everything over-counts Latin, which is the safe side. */
export function estimateTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  return Math.ceil(s.length / 1.6);
}
