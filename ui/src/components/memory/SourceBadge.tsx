/** Where a memory came from, in words. */
const SOURCES: Record<string, string> = {
  api_explicit: "Told by a program",
  ui_manual: "Added here",
  passive_distillation: "Picked up from a chat",
  passive_streaming: "Picked up as you talked",
  trigger_word: "You said to remember it",
  sdk_middleware: "From an app",
  webhook_ingest: "Sent by a service",
  tool_use: "From a tool",
  cross_system: "Put together from others",
  media_voice: "Voice note",
  media_audio: "Recording",
  media_image: "Picture",
  media_document: "Document",
};

export const sourceName = (type: string) => SOURCES[type] ?? type.replace(/_/g, " ");

export function SourceBadge({ sourceType }: { sourceType: string }) {
  return <span className="badge bg-sunk text-ink-2">{sourceName(sourceType)}</span>;
}

export function isAutoExtracted(sourceType: string | undefined): boolean {
  if (!sourceType) return false;
  return !["api_explicit", "ui_manual"].includes(sourceType);
}
