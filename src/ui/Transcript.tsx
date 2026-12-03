import { Fragment } from "react";
import type { Place, PlaceMatch } from "@/contracts";

interface Props {
  text: string;
  matches: PlaceMatch[];
  /** Index (in `matches`) of the word the thread starts from. */
  activeMatch: number | null;
  onSelect: (matchIndex: number) => void;
  /** Name to show on hover (localized). */
  titleFor?: (place: Place) => string;
  /** Language of the text, for screen readers. */
  lang?: string;
}

/** The text read from the page, with every place a button. */
export default function Transcript({ text, matches, activeMatch, onSelect, titleFor, lang = "en" }: Props) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  matches.forEach((m, i) => {
    if (m.start < cursor) return;
    if (m.start > cursor) parts.push(<Fragment key={`t${i}`}>{text.slice(cursor, m.start)}</Fragment>);
    const active = i === activeMatch;
    parts.push(
      <button
        key={`m${i}`}
        type="button"
        className="place-mark"
        aria-pressed={active}
        data-stitch-from={active ? "true" : undefined}
        title={titleFor ? titleFor(m.place) : m.place.name}
        onClick={() => onSelect(i)}
      >
        {text.slice(m.start, m.end)}
      </button>,
    );
    cursor = m.end;
  });
  if (cursor < text.length) parts.push(<Fragment key="end">{text.slice(cursor)}</Fragment>);

  return (
    <div className="paper-inset whitespace-pre-line rounded-lg px-5 py-4 text-[1.12rem] leading-[1.7] text-sepia" lang={lang}>
      {parts}
    </div>
  );
}
