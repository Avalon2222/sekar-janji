import { Fragment } from "react";

/** Kata berhubung seperti "Hari-H" atau "hari-hari" tidak ikut terpenggal di ujung baris. */
export function Tidy({ text }: { text: string }) {
  const parts = text.split(/(\S+-\S+)/);
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) =>
        index % 2 ? (
          <span key={index} className="nb">
            {part}
          </span>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}
