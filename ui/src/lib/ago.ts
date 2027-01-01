import { formatDistanceToNow } from "date-fns";

/** "3 days ago". The server's times are UTC and may not say so. */
export function ago(time: string | null | undefined): string {
  if (!time) return "";
  const at = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(time) ? time : time + "Z");
  return isNaN(at.getTime()) ? "" : formatDistanceToNow(at, { addSuffix: true });
}
