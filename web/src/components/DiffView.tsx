import { computeLineDiff } from "../diff.ts";

export function DiffView({
  before,
  after,
}: {
  before: string;
  after: string;
}) {
  const lines = computeLineDiff(before, after);

  return (
    <pre className="diff-view">
      {lines.map((line, index) => (
        <div key={index} className={`diff-line diff-${line.type}`}>
          <span className="diff-marker">
            {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
          </span>
          <span className="diff-text">{line.text || " "}</span>
        </div>
      ))}
    </pre>
  );
}
