// The house's menu beside this page, the same file in each program's page.
// Sarathi's page opens this one with "&house=" (its own address) and
// "&menu=" (the programs, by name and label) after the key. Both are kept
// in this browser, and no other program's key is among them: a program
// here is a link back to Sarathi ("#open=vidhi"), which has the keys.
// Opened without Sarathi, the page has no menu.
// The address is taken only when it is this same computer's, so a link
// made elsewhere can't leave a menu here that leads to somebody's copy.
"use strict";

(() => {
  const KEPT = "house.menu";
  const here = new Set(["localhost", "127.0.0.1", "[::1]"]);
  const same = (a, b) => a === b || (here.has(a) && here.has(b));

  function checked(at, menu) {
    try {
      const url = new URL(at);
      if (!/^https?:$/.test(url.protocol) || !same(url.hostname, location.hostname)) return null;
      const programs = String(menu || "").split(",").map((x) => x.split(":"))
        .filter(([name, label]) => /^[a-z]{1,20}$/.test(name) && label)
        .map(([name, label]) => [name, label.slice(0, 24)]);
      return { at: url.origin, programs };
    } catch (_) { return null; }
  }

  const hash = new URLSearchParams(location.hash.slice(1));
  let house = null;
  if (hash.get("house")) {
    house = checked(hash.get("house"), hash.get("menu"));
    if (house) {
      try { localStorage.setItem(KEPT, JSON.stringify([hash.get("house"), hash.get("menu")])); } catch (_) {}
    }
    hash.delete("house"); hash.delete("menu");
    history.replaceState(null, "", location.pathname + location.search
                                   + (hash.size ? "#" + hash : ""));
  } else {
    try { house = checked(...JSON.parse(localStorage.getItem(KEPT) || "[]")); } catch (_) {}
  }
  const rail = document.getElementById("rail");
  if (!house || !rail) return;

  const PICTURES = {
    chat: ["M4 5h16v11H11l-4 4v-4H4z"],
    notices: ["M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z", "M10 21h4"],
    pages: ["M4 11l8-7 8 7v9H4z", "M10 20v-6h4v6"],
    settings: ["M4 7h9M17 7h3M4 17h3M11 17h9", "M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
               "M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0"],
  };
  const SVG = "http://www.w3.org/2000/svg";
  const link = (to, label, picture) => {
    const a = document.createElement("a");
    a.href = `${house.at}/#${to}`;
    a.rel = "noreferrer";
    a.append(picture, label);
    return a;
  };
  const view = (name, label) => {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    for (const d of PICTURES[name]) {
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", d);
      svg.append(path);
    }
    return link(name, label, svg);
  };
  const programs = document.createElement("div");
  programs.className = "rail-programs";
  for (const [name, label] of house.programs) {
    const img = document.createElement("img");
    const mine = name === rail.dataset.here;
    img.src = mine ? "favicon.svg" : `${house.at}/icons/${name}.svg`;
    img.alt = ""; img.width = 30; img.height = 30;
    img.referrerPolicy = "no-referrer";
    const a = link(`open=${name}`, label, img);
    if (mine) { a.href = location.pathname; a.setAttribute("aria-current", "page"); }
    programs.append(a);
  }
  rail.append(view("chat", "Chat"), view("notices", "Notices"), view("pages", "House"),
              programs, view("settings", "Settings"));
  rail.hidden = false;
  const now = programs.querySelector("[aria-current]");
  if (now) programs.scrollTop = now.offsetTop - programs.offsetTop - 60;
})();
