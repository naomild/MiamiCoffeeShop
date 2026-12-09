/**
 * Model mapping (docs/04 §4.1): agent frontmatter says opus | sonnet | haiku | inherit;
 * the server maps that to a model id. The browser never chooses the model.
 */
export const MODEL_IDS = {
  opus: "claude-opus-5-5",
  sonnet: "claude-sonnet-5-5",
  haiku: "claude-haiku-5-5",
} as const;

export type ModelAlias = keyof typeof MODEL_IDS;

/** `inherit` (or anything unknown) falls back to sonnet: the Console's everyday default. */
export function modelFor(alias: string): string {
  return alias in MODEL_IDS ? MODEL_IDS[alias as ModelAlias] : MODEL_IDS.sonnet;
}
