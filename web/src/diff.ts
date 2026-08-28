export interface DiffLine {
  type: "context" | "added" | "removed";
  text: string;
}

export function computeLineDiff(
  before: string,
  after: string,
): DiffLine[] {
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");

  if (before === after) {
    return beforeLines.map((text) => ({ type: "context", text }));
  }

  // A small, readable LCS-based diff that is good enough for the demo.
  const n = beforeLines.length;
  const m = afterLines.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );

  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i]![j] =
        beforeLines[i] === afterLines[j]
          ? dp[i + 1]![j + 1]! + 1
          : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (beforeLines[i] === afterLines[j]) {
      lines.push({ type: "context", text: beforeLines[i]! });
      i += 1;
      j += 1;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      lines.push({ type: "removed", text: beforeLines[i]! });
      i += 1;
    } else {
      lines.push({ type: "added", text: afterLines[j]! });
      j += 1;
    }
  }

  while (i < n) {
    lines.push({ type: "removed", text: beforeLines[i]! });
    i += 1;
  }
  while (j < m) {
    lines.push({ type: "added", text: afterLines[j]! });
    j += 1;
  }

  return lines;
}
