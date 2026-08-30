export interface PracticeCard {
  question: string;
  answer: string;
}

/**
 * Parses free-text interview prep into question/answer cards.
 * The agent's prepare_interview output is unstructured text, so we make a
 * best effort to split it on common Q&A markers. When no clean structure is
 * found, the whole text becomes a single "review" card so nothing is lost.
 */
export function parseInterviewPrep(text: string): PracticeCard[] {
  const trimmed = (text ?? "").trim();
  if (!trimmed) return [];

  // Split into blocks on blank lines or line-based Q/A markers.
  const lines = trimmed.split(/\r?\n/);

  // First try: split on a "Q:" / "A:" pairing pattern across the whole text.
  const qaBlocks = splitOnQAPattern(lines);
  if (qaBlocks.length > 0) return qaBlocks;

  // Second try: numbered/asterisk question headers followed by an answer.
  const headerBlocks = splitOnHeaderPattern(lines);
  if (headerBlocks.length > 0) return headerBlocks;

  // Fallback: one card with the full text as the "question" prompt.
  return [{ question: "Review your prep", answer: trimmed }];
}

function splitOnQAPattern(lines: string[]): PracticeCard[] {
  const cards: PracticeCard[] = [];
  let current: { question: string[]; answer: string[] } | null = null;
  let section: "question" | "answer" = "question";

  for (const line of lines) {
    const qMatch = line.match(/^\s*(?:q|question)[:.)\-]?\s*(.+)$/i);
    const aMatch = line.match(/^\s*(?:a|answer)[:.)\-]?\s*(.+)$/i);

    if (qMatch) {
      flush(cards, current);
      current = { question: [qMatch[1]!.trim()], answer: [] };
      section = "question";
    } else if (aMatch && current) {
      current.answer.push(aMatch[1]!.trim());
      section = "answer";
    } else if (current) {
      if (section === "question" && !current.answer.length) {
        current.question.push(line.trim());
      } else {
        current.answer.push(line.trim());
      }
    }
  }
  flush(cards, current);
  return cards;
}

function splitOnHeaderPattern(lines: string[]): PracticeCard[] {
  const cards: PracticeCard[] = [];
  let current: { question: string[]; answer: string[] } | null = null;

  for (const line of lines) {
    // Headers like "1. Tell me about yourself" or "**Weaknesses?**" or "- Why us?"
    const headerMatch = line.match(
      /^\s*(?:\d+[.)]\s+|[-*•]\s+|\*\*)(.+?)(?:\*\*)?\s*$/,
    );
    const isEmpty = line.trim() === "";

    if (isEmpty) {
      if (current && current.question.length && !current.answer.length) {
        // A blank line with no answer yet means this header had no body.
        flush(cards, current);
        current = null;
      }
      continue;
    }

    if (headerMatch && headerMatch[1]!.trim().length > 3) {
      flush(cards, current);
      current = { question: [headerMatch[1]!.trim()], answer: [] };
    } else if (current) {
      current.answer.push(line.trim());
    } else {
      // Leading text before any header becomes a preamble card.
      current = { question: ["Notes"], answer: [line.trim()] };
    }
  }
  flush(cards, current);
  return cards;
}

function flush(
  cards: PracticeCard[],
  current: { question: string[]; answer: string[] } | null,
) {
  if (!current) return;
  const question = current.question.join(" ").trim();
  const answer = current.answer.join(" ").trim();
  if (question || answer) {
    cards.push({
      question: question || "Point to review",
      answer: answer || "No talking points captured yet.",
    });
  }
}
