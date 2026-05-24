type Props = {
  intent_type?: string;
};

const styles: Record<string, string> = {
  explicit: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  implicit: "bg-blue-400/15 text-blue-300 border-blue-400/30",
  complaint: "bg-yellow-400/15 text-yellow-200 border-yellow-400/30",
  research: "bg-gray-400/15 text-gray-300 border-gray-400/30",
  recommendation_request: "bg-purple-400/15 text-purple-300 border-purple-400/30"
};

const labels: Record<string, string> = {
  explicit: "EXPLICIT",
  implicit: "IMPLICIT",
  complaint: "COMPLAINT",
  research: "RESEARCH",
  recommendation_request: "RECOMMENDATION"
};

export default function IntentBadge({ intent_type = "implicit" }: Props) {
  return (
    <span className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${styles[intent_type] || styles.implicit}`}>
      {labels[intent_type] || "IMPLICIT"}
    </span>
  );
}
