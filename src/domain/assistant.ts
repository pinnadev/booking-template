/**
 * How the guidebook assistant handled a question, decided by the model itself:
 * - `answered`: the guidebook had the answer;
 * - `notInGuidebook`: a fair question about the stay that the guidebook does not cover
 *   (the concierge should complete the guidebook, or call the guest);
 * - `offTopic`: unrelated to the stay, or an attempt to make the assistant do something else.
 */
export const ASSISTANT_OUTCOMES = ["answered", "notInGuidebook", "offTopic"] as const;
export type AssistantOutcome = (typeof ASSISTANT_OUTCOMES)[number];

/** Longest question a guest can send. */
export const MAX_QUESTION_LENGTH = 1000;
