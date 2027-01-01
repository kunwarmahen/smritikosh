"use client";

// The house's menu, drawn by house.js. React puts inner HTML back whenever it
// is handed a new object for it, even an equal one, and the server sends a new
// one with each page; so this one is made once and never changes.
const DRAWN_BY_THE_HOUSE = { __html: "" };

export function Rail() {
  return (
    <nav className="rail" id="rail" aria-label="The house" data-here="smritikosh" hidden
         suppressHydrationWarning dangerouslySetInnerHTML={DRAWN_BY_THE_HOUSE} />
  );
}
