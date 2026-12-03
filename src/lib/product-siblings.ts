export type SiblingAction = "none" | "existing" | "new" | "remove";

export function preservedSiblingGroup(
  action: SiblingAction,
  originalGroupId?: string | null,
): string | null {
  return action === "none" ? originalGroupId || null : null;
}