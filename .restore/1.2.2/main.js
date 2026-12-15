"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  ICON_ID: () => ICON_ID,
  ICON_SVG: () => ICON_SVG,
  bubbleLines: () => bubbleLines,
  default: () => Hydra,
  isPhotoNode: () => isPhotoNode,
  paragraphLines: () => paragraphLines,
  tokenOf: () => tokenOf
});
module.exports = __toCommonJS(main_exports);
var import_obsidian4 = require("obsidian");

// src/carousel.ts
var import_obsidian = require("obsidian");

// src/photos.ts
var PHOTO_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;
var TARGETS = [
  { id: "chimaera", label: "\uD0A4\uBA54\uB77C", desc: "\uD0A4\uBA54\uB77C \uCE74\uD1A1 \uB178\uD2B8\uC758 \uB9D0\uD48D\uC120 \uC548 \uC0AC\uC9C4. \uD55C \uC7A5\uB3C4 \uB9D0\uD48D\uC120 \uD3ED\uC5D0 \uB9DE\uCD94\uACE0, \uD3B8\uC9D1 \uD654\uBA74\uC5D0\uC11C\uB3C4 \uC801\uC6A9\uB429\uB2C8\uB2E4." },
  { id: "mimic", label: "\uBBF8\uBBF9", desc: "\uBBF8\uBBF9 \uBE14\uB85D(\uCE74\uD1A1\xB7\uC5D0\uD0C0\xB7\uB514\uC528\xB7\uD2B8\uC704\uD130\xB7\uC0AC\uACFC\uC758 \uBA54\uBAA8\uC7A5) \uC548\uC5D0\uC11C \uC774\uC5B4 \uC4F4 \uC0AC\uC9C4" },
  { id: "files", label: "\uC77C\uBC18 \uB178\uD2B8", desc: "\uC801\uC6A9\uD560 \uACF3\uC73C\uB85C \uACE0\uB978 \uD3F4\uB354\xB7\uB178\uD2B8\uC5D0\uC11C \uC774\uC5B4 \uC4F4 \uC0AC\uC9C4. \uC77D\uAE30 \uBAA8\uB4DC\uC640 \uD3B8\uC9D1 \uD654\uBA74 \uBAA8\uB450 \uC801\uC6A9\uB429\uB2C8\uB2E4." }
];
var VIEWS = [
  { id: "collage", label: "\uCF5C\uB77C\uC8FC" },
  { id: "single", label: "\uD55C \uC7A5\uC529" }
];
var COLLAGE_MAX = [4, 6, 9];
var ALIGNS = [
  { id: "left", label: "\uC67C\uCABD" },
  { id: "center", label: "\uAC00\uC6B4\uB370" },
  { id: "right", label: "\uC624\uB978\uCABD" }
];
var WIDTHS = [
  { id: "small", label: "\uC791\uAC8C" },
  { id: "normal", label: "\uBCF4\uD1B5" },
  { id: "large", label: "\uD06C\uAC8C" },
  { id: "full", label: "\uB178\uD2B8 \uD3ED\uC5D0 \uB9DE\uCDA4" }
];
function defaults() {
  return {
    targets: {
      chimaera: { on: true, view: "collage" },
      mimic: { on: true, view: "collage" },
      files: { on: true, view: "collage" }
    },
    fileScope: [],
    collageMax: 4,
    align: "left",
    width: "normal",
    photoFolder: "",
    hidePhotoFolder: false
  };
}
function loadSettings(saved) {
  const s = defaults();
  if (!saved || typeof saved !== "object") return s;
  for (const { id } of TARGETS) {
    const t = saved.targets?.[id];
    if (!t || typeof t !== "object") continue;
    if (typeof t.on === "boolean") s.targets[id].on = t.on;
    if (t.view === "collage" || t.view === "single") s.targets[id].view = t.view;
  }
  if (Array.isArray(saved.fileScope)) s.fileScope = saved.fileScope.filter((x) => typeof x === "string" && x.trim());
  if (COLLAGE_MAX.includes(saved.collageMax)) s.collageMax = saved.collageMax;
  if (ALIGNS.some((a) => a.id === saved.align)) s.align = saved.align;
  if (WIDTHS.some((w) => w.id === saved.width)) s.width = saved.width;
  if (typeof saved.photoFolder === "string") s.photoFolder = cleanFolder(saved.photoFolder);
  if (typeof saved.hidePhotoFolder === "boolean") s.hidePhotoFolder = saved.hidePhotoFolder;
  return s;
}
var clean = (p) => p.trim().replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");
function toggleScope(list, path, on) {
  const rest = list.filter((x) => clean(x) !== path);
  return on ? [...rest, path] : rest;
}
function renameInScope(list, oldPath, newPath) {
  return list.map((x) => {
    const p = clean(x);
    if (p === oldPath) return newPath;
    if (p.startsWith(oldPath + "/")) return newPath + p.slice(oldPath.length);
    return x;
  });
}
function dropFromScope(list, deleted) {
  return list.filter((x) => {
    const p = clean(x);
    return p !== deleted && !p.startsWith(deleted + "/");
  });
}
function scopeSummary(list) {
  const files = list.filter((x) => /\.md$/i.test(x.trim())).length;
  const folders = list.filter((x) => x.trim() && !/\.md$/i.test(x.trim())).length;
  const parts = [];
  if (folders) parts.push(`\uD3F4\uB354 ${folders}\uAC1C`);
  if (files) parts.push(`\uD30C\uC77C ${files}\uAC1C`);
  return parts.length ? parts.join(", ") : "\uACE0\uB978 \uACF3 \uC5C6\uC74C";
}
function inScope(list, path) {
  return list.some((raw) => {
    const p = clean(raw);
    if (!p) return false;
    return path === p || path === p + ".md" || path.startsWith(p + "/");
  });
}
function photoGroups(lines, min = 2) {
  const out = [];
  let cur = null;
  const close = () => {
    if (cur && cur.count >= min) out.push(cur);
    cur = null;
  };
  lines.forEach((line, li) => {
    if (!line.some((t) => t !== "space")) {
      close();
      return;
    }
    line.forEach((t, ti) => {
      if (t === "text") close();
      else if (t === "photo") {
        if (cur) {
          cur.end = li;
          cur.last = ti;
          cur.count++;
        } else cur = { start: li, first: ti, end: li, last: ti, count: 1 };
      }
    });
  });
  close();
  return out;
}
var ROWS = {
  1: [1],
  2: [2],
  3: [3],
  4: [2, 2],
  5: [2, 3],
  6: [3, 3],
  7: [2, 2, 3],
  8: [2, 3, 3],
  9: [3, 3, 3]
};
function collageLayout(total, max) {
  const cap = Math.max(1, Math.min(9, max));
  const shown = Math.max(0, Math.min(total, cap));
  return { rows: shown ? ROWS[shown] : [], shown, more: total - shown };
}
function step(index, delta, total) {
  return Math.max(0, Math.min(total - 1, index + delta));
}
var counter = (index, total) => `${index + 1} / ${total}`;
function linkPath(src) {
  return src.split(/[|#]/)[0].trim();
}
function photoName(src) {
  const p = linkPath(src);
  let name = p.replace(/[?#].*$/, "").replace(/^.*\//, "");
  try {
    name = decodeURIComponent(name);
  } catch {
  }
  return name.replace(PHOTO_EXT, "") || p;
}
function cleanFolder(v) {
  return v.trim().replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/+|\/+$/g, "");
}
var hiddenPath = (p) => p.split("/").some((x) => x.startsWith("."));
var photoTime = (f) => Math.max(f.stat?.ctime ?? 0, f.stat?.mtime ?? 0);
function photoChoices(files, folder, query) {
  const q = query.trim().toLowerCase();
  const dir = cleanFolder(folder);
  return files.filter((f) => PHOTO_EXT.test(f.name) && !hiddenPath(f.path)).filter((f) => !dir || f.path.startsWith(dir + "/")).filter((f) => !q || f.name.toLowerCase().includes(q)).sort((a, b) => photoTime(b) - photoTime(a) || a.path.localeCompare(b.path, "ko", { numeric: true }));
}
function photoFolders(files) {
  const out = /* @__PURE__ */ new Set();
  for (const f of files) {
    if (!PHOTO_EXT.test(f.name) || hiddenPath(f.path)) continue;
    const parts = f.path.split("/").slice(0, -1);
    for (let i = 1; i <= parts.length; i++) out.add(parts.slice(0, i).join("/"));
  }
  return [...out].sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));
}
function togglePick(list, path) {
  return list.includes(path) ? list.filter((x) => x !== path) : [...list, path];
}
function imageExtOf(file) {
  const ext = (/\.([a-z0-9]+)$/i.exec(file.name)?.[1] ?? file.type.replace(/^image\//, "").replace("jpeg", "jpg").replace("svg+xml", "svg")).toLowerCase();
  return PHOTO_EXT.test("." + ext) ? ext : "";
}
function safeName(name, fallback) {
  return name.replace(/[\\/:*?"<>|#^[\]]/g, "").trim() || fallback;
}
function explorerHideCss(folder) {
  const p = folder.replace(/["\\\n]/g, "");
  return `.nav-folder:has(> .nav-folder-title[data-path="${p}"]) { display: none; }
.nav-folder-title[data-path="${p}"] { display: none; }`;
}
var NAME_ONLY = /^[^\s:][^:]{0,59}:\s?$/;
function insertPrefix(before, chat) {
  if (!before.trim()) return "";
  if (chat && NAME_ONLY.test(before)) return before.endsWith(" ") ? "" : " ";
  return "\n";
}
var EMBED = /!\[\[([^\]|#^]+)[^\]]*\]\]|!\[[^\]\n]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)|`+[^`\n]*`+/g;
function lineTokens(line, off = 0) {
  const out = [];
  const rest = (from, to) => {
    const s = line.slice(from, to);
    let i = 0;
    for (const m of s.matchAll(/\S+/g)) {
      if (m.index > i) out.push({ type: "space", from: off + from + i, to: off + from + m.index });
      out.push({ type: "text", from: off + from + m.index, to: off + from + m.index + m[0].length });
      i = m.index + m[0].length;
    }
    if (i < s.length) out.push({ type: "space", from: off + from + i, to: off + to });
  };
  let last = 0;
  for (const m of line.matchAll(EMBED)) {
    const at = m.index;
    rest(last, at);
    const link = m[1] ?? m[2];
    const path = link ? linkPath(link).trim() : "";
    const photo = !!path && PHOTO_EXT.test(path);
    out.push({ type: photo ? "photo" : "text", from: off + at, to: off + at + m[0].length, link: photo ? path : void 0 });
    last = at + m[0].length;
  }
  rest(last, line.length);
  return out;
}
var NOT_PARA = /^(?: {0,3}(?:#{1,6}\s|>|\||[-*+]\s|\d+[.)]\s)|\t| {4})/;
function textGroups(text, min = 2) {
  const lines = text.split("\n");
  const toks = [];
  const starts = [];
  let off = 0;
  let fence2 = "";
  let front = lines[0] === "---";
  lines.forEach((line, i) => {
    starts.push(off);
    let row = [];
    const fm = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (front) {
      if (i > 0 && /^(---|\.\.\.)\s*$/.test(line)) front = false;
    } else if (fence2) {
      if (fm && fm[1][0] === fence2[0] && fm[1].length >= fence2.length && !line.trim().slice(fm[1].length).trim()) fence2 = "";
    } else if (fm) fence2 = fm[1];
    else if (!NOT_PARA.test(line)) row = lineTokens(line, off);
    toks.push(row);
    off += line.length + 1;
  });
  const groups = photoGroups(toks.map((r) => r.map((t) => t.type)), min);
  return groups.map((g) => {
    const links = [];
    for (let i = g.start; i <= g.end; i++) {
      const lo = i === g.start ? g.first : 0;
      const hi = i === g.end ? g.last : toks[i].length - 1;
      for (const t of toks[i].slice(lo, hi + 1)) if (t.link) links.push(t.link);
    }
    const whole = (i) => !toks[i].some((t) => t.type === "text");
    const block = whole(g.start) && whole(g.end);
    return block ? { from: starts[g.start], to: starts[g.end] + lines[g.end].length, links, block } : { from: toks[g.start][g.first].from, to: toks[g.end][g.last].to, links, block };
  });
}

// src/carousel.ts
function el(parent, tag, cls = "", text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== void 0) e.textContent = text;
  parent?.appendChild(e);
  return e;
}
function picture(parent, p, cls) {
  if (p.url) {
    const img = el(parent, "img", cls);
    img.src = p.url;
    img.alt = p.name;
    img.draggable = false;
    return img;
  }
  const box = el(parent, "div", `${cls} is-missing`);
  el(box, "span", "hydra-missing-text", "\uC0AC\uC9C4\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
  el(box, "span", "hydra-missing-name", p.name);
  return box;
}
var TAP_MS = 500;
var TAP_PX = 10;
var GHOST_MS = 700;
function swipe(target, move, tap, tapped) {
  let x = 0;
  let y = 0;
  let at = 0;
  let down = false;
  target.addEventListener("pointerdown", (e) => {
    if (e.button !== void 0 && e.button !== 0) return;
    down = true;
    x = e.clientX;
    y = e.clientY;
    at = Date.now();
  });
  target.addEventListener("pointerup", (e) => {
    if (!down) return;
    down = false;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    if (move && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
    else if (tap && Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX && Date.now() - at < TAP_MS) {
      tapped?.();
      tap();
    }
  });
  target.addEventListener("pointercancel", () => down = false);
}
function onTap(target, fn) {
  let last = 0;
  swipe(target, null, fn, () => last = Date.now());
  target.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (Date.now() - last < GHOST_MS) return;
    fn();
  });
}
function arrow(parent, cls, dir, label) {
  const b = el(parent, "button", `hydra-arrow ${cls} is-${dir}`);
  b.setAttribute("aria-label", label);
  b.type = "button";
  b.innerHTML = dir === "prev" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  return b;
}
function renderCollage(photos, max, open) {
  const root = el(null, "div", "hydra hydra-collage");
  const { rows, more } = collageLayout(photos.length, max);
  let i = 0;
  for (const n of rows) {
    const row = el(root, "div", "hydra-row");
    row.setAttribute("data-n", String(n));
    for (let k = 0; k < n; k++, i++) {
      const at = i;
      const cell = el(row, "button", "hydra-cell");
      cell.type = "button";
      cell.setAttribute("aria-label", `${counter(at, photos.length)} \uD06C\uAC8C \uBCF4\uAE30`);
      picture(cell, photos[at], "hydra-thumb");
      const last = at === rows.reduce((a, b) => a + b, 0) - 1;
      if (last && more > 0) el(cell, "span", "hydra-more", `+${more}`);
      onTap(cell, () => open(at));
    }
  }
  return root;
}
function renderSingle(photos, open) {
  const root = el(null, "div", "hydra hydra-single");
  const stage = el(root, "div", "hydra-stage");
  const nav = el(root, "div", "hydra-nav");
  const prev = arrow(nav, "hydra-nav-arrow", "prev", "\uC774\uC804 \uC0AC\uC9C4");
  const count = el(nav, "span", "hydra-count");
  const next = arrow(nav, "hydra-nav-arrow", "next", "\uB2E4\uC74C \uC0AC\uC9C4");
  let index = 0;
  const show = () => {
    while (stage.firstChild) stage.removeChild(stage.firstChild);
    picture(stage, photos[index], "hydra-photo");
    count.textContent = counter(index, photos.length);
    prev.disabled = index === 0;
    next.disabled = index === photos.length - 1;
  };
  const go = (d) => {
    const to = step(index, d, photos.length);
    if (to === index) return;
    index = to;
    show();
  };
  prev.addEventListener("click", (e) => {
    e.stopPropagation();
    go(-1);
  });
  next.addEventListener("click", (e) => {
    e.stopPropagation();
    go(1);
  });
  swipe(stage, go, () => open(index));
  show();
  return root;
}
var PRESS = ["click", "dblclick", "auxclick", "mousedown", "mouseup", "pointerdown", "pointerup"];
var TOUCH = ["touchstart", "touchend"];
function guard(target, types) {
  for (const t of types) {
    target.addEventListener(t, (e) => {
      e.stopPropagation();
      if (t === "dblclick") e.preventDefault();
    }, t.startsWith("touch") ? { passive: true } : void 0);
  }
}
function renderPhotos(photos, view, max, open, touch = true) {
  const root = view === "single" && photos.length > 1 ? renderSingle(photos, open) : renderCollage(photos, max, open);
  root.setAttribute("data-count", String(photos.length));
  guard(root, touch ? [...PRESS, ...TOUCH] : PRESS);
  return root;
}
var Viewer = class extends import_obsidian.Modal {
  constructor(app, photos, index) {
    super(app);
    this.photos = photos;
    this.openedAt = 0;
    this.index = step(index, 0, photos.length);
  }
  onOpen() {
    this.openedAt = Date.now();
    this.containerEl.addClass("hydra-viewer-container");
    this.containerEl.addEventListener("click", (e) => {
      if (Date.now() - this.openedAt < GHOST_MS) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    this.modalEl.addClass("hydra-viewer");
    const body = this.contentEl;
    body.empty();
    this.stage = el(body, "div", "hydra-viewer-stage");
    this.prev = arrow(body, "hydra-viewer-arrow", "prev", "\uC774\uC804 \uC0AC\uC9C4");
    this.next = arrow(body, "hydra-viewer-arrow", "next", "\uB2E4\uC74C \uC0AC\uC9C4");
    this.count = el(body, "div", "hydra-viewer-count");
    this.prev.addEventListener("click", () => this.go(-1));
    this.next.addEventListener("click", () => this.go(1));
    this.stage.addEventListener("click", (e) => {
      if (e.target === this.stage && Date.now() - this.openedAt >= GHOST_MS) this.close();
    });
    swipe(this.stage, (d) => this.go(d));
    this.scope.register([], "ArrowLeft", () => {
      this.go(-1);
      return false;
    });
    this.scope.register([], "ArrowRight", () => {
      this.go(1);
      return false;
    });
    this.show();
  }
  go(d) {
    const to = step(this.index, d, this.photos.length);
    if (to === this.index) return;
    this.index = to;
    this.show();
  }
  show() {
    this.stage.empty();
    picture(this.stage, this.photos[this.index], "hydra-viewer-photo");
    const one = this.photos.length < 2;
    this.count.textContent = one ? "" : counter(this.index, this.photos.length);
    this.prev.toggleClass("is-hidden", one);
    this.next.toggleClass("is-hidden", one);
    this.prev.disabled = this.index === 0;
    this.next.disabled = this.index === this.photos.length - 1;
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/guide.ts
var GUIDE_NAME = "\uD788\uB4DC\uB77C \uC0AC\uC6A9\uBC95";
var fence = (lang, body) => "```" + lang + "\n" + body + "\n```";
function guideText() {
  return [
    "# \uD788\uB4DC\uB77C \uC0AC\uC6A9\uBC95",
    "",
    "> [!info] \uC774 \uB178\uD2B8 \uB2E4\uC2DC \uC5F4\uAE30",
    "> \uBA85\uB839 \uD314\uB808\uD2B8(Ctrl/Cmd + P)\uC5D0\uC11C `Hydra: \uC0AC\uC6A9\uBC95 \uB178\uD2B8 \uB9CC\uB4E4\uAE30`\uB97C \uACE0\uB974\uBA74 \uC774 \uB178\uD2B8\uB97C \uB9CC\uB4E4\uACE0 \uC5FD\uB2C8\uB2E4. \uC124\uC815 \uB9E8 \uC544\uB798 `\uC0AC\uC6A9\uBC95 \uB178\uD2B8 \uB9CC\uB4E4\uAE30` \uBC84\uD2BC\uB3C4 \uAC19\uC2B5\uB2C8\uB2E4.",
    "",
    "\uC0AC\uC9C4 \uB9C1\uD06C\uAC00 \uBE48 \uC904 \uC5C6\uC774 \uC774\uC5B4\uC838 \uC0AC\uC9C4\uC774 \uB450 \uC7A5 \uC774\uC0C1 \uB418\uBA74, \uADF8 \uC0AC\uC9C4\uB4E4\uC744 \uD55C \uB369\uC5B4\uB9AC\uB85C \uBB36\uC5B4 \uBCF4\uC785\uB2C8\uB2E4.",
    "\uB530\uB85C \uD45C\uC2DC\uB97C \uBD99\uC77C \uD544\uC694\uB294 \uC5C6\uC2B5\uB2C8\uB2E4. \uC77D\uAE30 \uBAA8\uB4DC\uC640 \uD3B8\uC9D1 \uD654\uBA74(\uB77C\uC774\uBE0C \uD504\uB9AC\uBDF0) \uBAA8\uB450 \uAC19\uC2B5\uB2C8\uB2E4. \uD3B8\uC9D1 \uD654\uBA74\uC5D0\uC11C\uB294 \uCEE4\uC11C\uB97C \uADF8 \uC904\uC5D0 \uB450\uBA74 \uC801\uC740 \uAE00\uC790 \uADF8\uB300\uB85C \uBCF4\uC5EC\uC11C \uACE0\uCE60 \uC218 \uC788\uACE0, \uC18C\uC2A4 \uBAA8\uB4DC\uC5D0\uC11C\uB294 \uB298 \uAE00\uC790 \uADF8\uB300\uB85C \uBCF4\uC785\uB2C8\uB2E4.",
    "",
    "## \uC0AC\uC9C4\uC73C\uB85C \uBCF4\uB294 \uB9C1\uD06C",
    "",
    "- \uC635\uC2DC\uB514\uC5B8 \uC784\uBCA0\uB4DC: `![[\uC0AC\uC9C4.png]]`, \uD06C\uAE30\uB97C \uBD99\uC778 `![[\uC0AC\uC9C4.png|300]]`",
    "- \uB9C8\uD06C\uB2E4\uC6B4 \uADF8\uB9BC: `![\uC124\uBA85](\uD3F4\uB354/\uC0AC\uC9C4.jpg)`",
    "- \uD55C \uC904\uC5D0 \uC0AC\uC9C4 \uB9C1\uD06C \uC5EC\uB7EC \uAC1C\uB97C \uB744\uC5B4 \uC368\uB3C4 \uB429\uB2C8\uB2E4.",
    "- \uAC19\uC740 \uC904\uC5D0 \uC0AC\uC9C4 \uC55E\uB4A4\uB85C \uAE00\uC790\uB97C \uC368\uB3C4 \uC0AC\uC9C4 \uBD80\uBD84\uB9CC \uBB36\uC5B4\uC11C \uAE00\uC790, \uC0AC\uC9C4 \uB369\uC5B4\uB9AC, \uAE00\uC790 \uCC28\uB840\uB85C \uBCF4\uC785\uB2C8\uB2E4.",
    "- \uB290\uB08C\uD45C \uC5C6\uB294 \uB9C1\uD06C(`[[\uC0AC\uC9C4.png]]`)\uC640 \uB178\uD2B8 \uC784\uBCA0\uB4DC\uB294 \uC0AC\uC9C4\uC73C\uB85C \uBCF4\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "- \uBE48 \uC904\uC774\uB098 \uAE00\uC790\uAC00 \uB07C\uBA74 \uB369\uC5B4\uB9AC\uAC00 \uB098\uB269\uB2C8\uB2E4. \uC77C\uBC18 \uB178\uD2B8\uC640 \uBBF8\uBBF9\uC5D0\uC11C\uB294 \uD55C \uC7A5\uB9CC \uC788\uB294 \uB369\uC5B4\uB9AC\uB294 \uADF8\uB300\uB85C \uB461\uB2C8\uB2E4.",
    "",
    "## \uBCF4\uAE30 \uBC29\uC2DD",
    "",
    "- **\uCF5C\uB77C\uC8FC**: \uC0AC\uC9C4\uC744 \uB450\uC138 \uCE78\uC529 \uC904\uC9C0\uC5B4 \uBCF4\uC785\uB2C8\uB2E4. \uBCF4\uC77C \uCE78 \uC218(4\xB76\xB79\uCE78)\uBCF4\uB2E4 \uC0AC\uC9C4\uC774 \uB9CE\uC73C\uBA74 \uB9C8\uC9C0\uB9C9 \uCE78 \uC704\uC5D0 \uB0A8\uC740 \uC7A5 \uC218\uAC00 `+3`\uCC98\uB7FC \uBCF4\uC785\uB2C8\uB2E4.",
    "- **\uD55C \uC7A5\uC529**: \uD55C \uC7A5\uB9CC \uD06C\uAC8C \uBCF4\uC774\uACE0, \uC544\uB798\uC5D0 `2 / 10`\uCC98\uB7FC \uBA87 \uBC88\uC9F8 \uC0AC\uC9C4\uC778\uC9C0 \uBCF4\uC785\uB2C8\uB2E4. \uD654\uC0B4\uD45C\uB098 \uC88C\uC6B0\uB85C \uBC00\uC5B4\uC11C \uB118\uAE41\uB2C8\uB2E4.",
    "- \uC5B4\uB290 \uCABD\uC774\uB4E0 \uC0AC\uC9C4\uC744 \uB204\uB974\uBA74 \uADF8 \uC0AC\uC9C4\uBD80\uD130 \uD06C\uAC8C \uBCF4\uB294 \uCC3D\uC774 \uC5F4\uB9BD\uB2C8\uB2E4. \uCC3D\uC5D0\uC11C\uB294 \uD654\uC0B4\uD45C, \uC88C\uC6B0\uB85C \uBC00\uAE30, \uD0A4\uBCF4\uB4DC \u2190\xB7\u2192 \uD0A4\uB85C \uB118\uAE30\uACE0, Esc\uB098 \uC0AC\uC9C4 \uBC14\uAE65\uC744 \uB204\uB974\uBA74 \uB2EB\uD799\uB2C8\uB2E4.",
    "",
    "## \uC801\uC6A9\uB418\uB294 \uACF3",
    "",
    "\uC124\uC815\uC5D0\uC11C \uACF3\uB9C8\uB2E4 \uCF1C\uACE0 \uB044\uBA70, \uBCF4\uAE30 \uBC29\uC2DD\uB3C4 \uB530\uB85C \uACE0\uB985\uB2C8\uB2E4.",
    "",
    "- **\uD0A4\uBA54\uB77C**: \uD0A4\uBA54\uB77C \uCE74\uD1A1 \uB178\uD2B8\uC758 \uB9D0\uD48D\uC120 \uC548 \uC0AC\uC9C4\uC744 \uBB36\uC2B5\uB2C8\uB2E4. \uD55C \uC7A5\uB3C4 \uB9D0\uD48D\uC120 \uD3ED\uC5D0 \uB9DE\uCDB0 \uBCF4\uC774\uACE0, \uC0AC\uC9C4\uB9CC \uB4E0 \uB9D0\uD48D\uC120\uC740 \uBC14\uD0D5 \uC5C6\uC774 \uC0AC\uC9C4\uB9CC \uBCF4\uC785\uB2C8\uB2E4. \uD3B8\uC9D1 \uD654\uBA74(\uB77C\uC774\uBE0C \uD504\uB9AC\uBDF0)\uC5D0\uC11C\uB294 \uB9D0\uD48D\uC120 \uC5C6\uC774 \uC904 \uC548\uC758 \uC0AC\uC9C4\uB9CC \uBC14\uB01D\uB2C8\uB2E4.",
    "- **\uBBF8\uBBF9**: \uBBF8\uBBF9\uC774 \uADF8\uB9B0 \uC0AC\uC9C4 \uB369\uC5B4\uB9AC\uB97C \uBB36\uC2B5\uB2C8\uB2E4. \uCE74\uD1A1\xB7\uC5D0\uD0C0\xB7\uB514\uC528\xB7\uD2B8\uC704\uD130\xB7\uC0AC\uACFC\uC758 \uBA54\uBAA8\uC7A5 \uBAA8\uB450 \uAC19\uC2B5\uB2C8\uB2E4.",
    "- **\uC77C\uBC18 \uB178\uD2B8**: \uC124\uC815\uC758 `\uC801\uC6A9\uD560 \uACF3`\uC5D0\uC11C \uACE0\uB978 \uD3F4\uB354\xB7\uB178\uD2B8\uC5D0\uB9CC \uC801\uC6A9\uD569\uB2C8\uB2E4. \uD3F4\uB354\uB97C \uACE0\uB974\uBA74 \uADF8 \uC548\uC758 \uB178\uD2B8\uAC00 \uBAA8\uB450 \uB4E4\uC5B4\uAC11\uB2C8\uB2E4.",
    "",
    "> [!note] \uC774 \uB178\uD2B8\uC5D0\uC11C \uBCF4\uAE30",
    "> \uC774 \uB178\uD2B8\uB294 \uBCFC\uD2B8 \uB9E8 \uC704\uC5D0 \uB9CC\uB4E4\uC5B4\uC9D1\uB2C8\uB2E4. \uC544\uB798 \uC608\uC2DC\uB97C \uC77C\uBC18 \uB178\uD2B8 \uBC29\uC2DD\uC73C\uB85C \uBCF4\uB824\uBA74 `\uC801\uC6A9\uD560 \uACF3`\uC5D0\uC11C \uC774 \uB178\uD2B8\uB97C \uACE0\uB985\uB2C8\uB2E4. \uC544\uB798 \uC0AC\uC9C4 \uC774\uB984\uC740 \uC608\uC2DC\uB77C\uC11C, \uBCFC\uD2B8\uC5D0 \uC788\uB294 \uC0AC\uC9C4 \uC774\uB984\uC73C\uB85C \uBC14\uAFB8\uAE30 \uC804\uC5D0\uB294 `\uC0AC\uC9C4\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4`\uB77C\uACE0 \uBCF4\uC785\uB2C8\uB2E4.",
    "",
    "### \uC77C\uBC18 \uB178\uD2B8 \uC608\uC2DC",
    "",
    "\uBC14\uB2E4\uC5D0 \uB2E4\uB140\uC654\uC2B5\uB2C8\uB2E4.",
    "![[\uBC14\uB2E4 1.jpg]]",
    "![[\uBC14\uB2E4 2.jpg]]",
    "![[\uBC14\uB2E4 3.jpg]]",
    "",
    "### \uBBF8\uBBF9 \uCE74\uD1A1 \uC608\uC2DC",
    "",
    "\uBBF8\uBBF9 \uD50C\uB7EC\uADF8\uC778\uC774 \uCF1C\uC838 \uC788\uC5B4\uC57C \uBCF4\uC785\uB2C8\uB2E4.",
    "",
    fence("mimic-kakao", [
      "[2026\uB144 12\uC6D4 13\uC77C \uC77C\uC694\uC77C]",
      "\uBBFC\uC9C0: \uC5B4\uC81C \uCC0D\uC740 \uC0AC\uC9C4 (\uC624\uD6C4 3:12)",
      "![[\uBC14\uB2E4 1.jpg]]",
      "![[\uBC14\uB2E4 2.jpg]]",
      "![[\uBC14\uB2E4 3.jpg]]",
      "\uB098: \uC798 \uB098\uC654\uB2E4 (\uC624\uD6C4 3:13)"
    ].join("\n")),
    "",
    "## \uC0AC\uC9C4 \uB123\uAE30\xB7\uAC00\uC838\uC624\uAE30",
    "",
    "- **\uC0AC\uC9C4 \uB123\uAE30**: \uBA85\uB839 \uD314\uB808\uD2B8\uC758 `Hydra: \uC0AC\uC9C4 \uB123\uAE30`\uB85C \uBCFC\uD2B8\uC5D0 \uC788\uB294 \uC0AC\uC9C4\uC744 \uC5EC\uB7EC \uC7A5 \uACE8\uB77C \uCEE4\uC11C \uC790\uB9AC\uC5D0 \uB123\uC2B5\uB2C8\uB2E4. \uD3F4\uB354\uC640 \uC774\uB984\uC73C\uB85C \uCC3E\uC744 \uC218 \uC788\uC2B5\uB2C8\uB2E4.",
    "- **\uC0AC\uC9C4 \uAC00\uC838\uC624\uAE30**: \uD734\uB300\uD3F0 \uAC24\uB7EC\uB9AC\uB098 \uCEF4\uD4E8\uD130\uC5D0 \uC788\uB294 \uC0AC\uC9C4\uC744 \uC5EC\uB7EC \uC7A5 \uACE8\uB77C \uC124\uC815\uC758 `\uC0AC\uC9C4 \uAC00\uC838\uC62C \uD3F4\uB354`\uC5D0 \uB123\uC2B5\uB2C8\uB2E4. \uB178\uD2B8\uB97C \uD3B8\uC9D1 \uC911\uC774\uBA74 \uCEE4\uC11C \uC790\uB9AC\uC5D0\uB3C4 \uB123\uC2B5\uB2C8\uB2E4. \uBA85\uB839 \uD314\uB808\uD2B8\uC758 `Hydra: \uC0AC\uC9C4 \uAC00\uC838\uC624\uAE30`\uB098 \uC124\uC815\uC758 `\uAC00\uC838\uC624\uAE30` \uBC84\uD2BC\uC73C\uB85C \uC5FD\uB2C8\uB2E4.",
    "- \uD0A4\uBA54\uB77C \uCE74\uD1A1 \uB178\uD2B8\uC5D0\uC11C\uB294 `\uC774\uB984: `\uAE4C\uC9C0 \uC4F0\uACE0 \uB123\uC73C\uBA74 \uADF8 \uC0AC\uB78C\uC774 \uBCF4\uB0B8 \uC0AC\uC9C4\uC774 \uB429\uB2C8\uB2E4. \uB2E4\uB978 \uC904\uC5D0\uC11C\uB294 \uC904\uC744 \uBC14\uAFD4 \uB123\uC2B5\uB2C8\uB2E4.",
    "- \uC124\uC815\uC758 `\uD0D0\uC0C9\uAE30\uC5D0\uC11C \uC0AC\uC9C4 \uAC00\uC838\uC62C \uD3F4\uB354 \uC228\uAE30\uAE30`\uB97C \uCF1C\uBA74 \uADF8 \uD3F4\uB354\uAC00 \uD30C\uC77C \uD0D0\uC0C9\uAE30\uC5D0\uC11C \uBCF4\uC774\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.",
    "",
    "> [!warning] \uD0A4\uBA54\uB77C \uB178\uD2B8\uC5D0 \uC0AC\uC9C4\uC744 \uC9C1\uC811 \uC801\uC744 \uB54C",
    "> `\uC774\uB984: ![[\uC0AC\uC9C4.png]]`\uCC98\uB7FC \uCF5C\uB860 \uB4A4\uB97C \uD55C \uCE78 \uB744\uC6CC\uC57C \uADF8 \uC0AC\uB78C \uB9D0\uD48D\uC120\uC73C\uB85C \uB098\uC635\uB2C8\uB2E4. `\uC774\uB984:![[\uC0AC\uC9C4.png]]`\uCC98\uB7FC \uBD99\uC5EC \uC4F0\uBA74 \uBC14\uB85C \uC704 \uB9D0\uD48D\uC120\uC5D0 \uC774\uC5B4 \uBD99\uC2B5\uB2C8\uB2E4. \uC0AC\uC9C4 \uB123\uAE30\xB7\uAC00\uC838\uC624\uAE30\uB85C \uB123\uC73C\uBA74 \uD55C \uCE78\uC744 \uC54C\uC544\uC11C \uB744\uC6C1\uB2C8\uB2E4.",
    "",
    "## \uC124\uC815",
    "",
    "- **\uC0AC\uC6A9**: \uADF8\uACF3\uC5D0 \uD788\uB4DC\uB77C\uB97C \uC801\uC6A9\uD560\uC9C0 \uC815\uD569\uB2C8\uB2E4.",
    "- **\uBCF4\uAE30 \uBC29\uC2DD**: \uCF5C\uB77C\uC8FC\uB098 \uD55C \uC7A5\uC529 \uC911\uC5D0\uC11C \uACE0\uB985\uB2C8\uB2E4.",
    "- **\uC801\uC6A9\uD560 \uACF3**: \uC77C\uBC18 \uB178\uD2B8\uC5D0\uC11C \uC4F8 \uD3F4\uB354\xB7\uB178\uD2B8\uB97C \uD2B8\uB9AC\uC5D0\uC11C \uACE0\uB985\uB2C8\uB2E4. \uC704\uCABD \uC774\uB984 \uCE78\uC5D0 \uC801\uC73C\uBA74 \uCC3E\uC544 \uC90D\uB2C8\uB2E4.",
    "- **\uBCF4\uC77C \uCE78 \uC218**: \uCF5C\uB77C\uC8FC\uC5D0 \uBCF4\uC77C \uC0AC\uC9C4 \uCE78 \uC218\uC785\uB2C8\uB2E4.",
    "- **\uC815\uB82C**: \uC77C\uBC18 \uB178\uD2B8\uC5D0\uC11C \uC0AC\uC9C4 \uBB36\uC74C\uC744 \uC67C\uCABD\xB7\uAC00\uC6B4\uB370\xB7\uC624\uB978\uCABD \uC911 \uC5B4\uB514\uC5D0 \uB193\uC744\uC9C0 \uACE0\uB985\uB2C8\uB2E4. \uCF5C\uB77C\uC8FC\uC640 \uD55C \uC7A5\uC529 \uBCF4\uAE30\uC5D0 \uAC19\uC774 \uC801\uC6A9\uB429\uB2C8\uB2E4.",
    "- **\uC0AC\uC9C4 \uAC00\uC838\uC62C \uD3F4\uB354**: \uC0AC\uC9C4 \uAC00\uC838\uC624\uAE30\uB85C \uAC00\uC838\uC628 \uC0AC\uC9C4\uC744 \uB123\uC744 \uD3F4\uB354\uC785\uB2C8\uB2E4. \uD3F4\uB354 \uC774\uB984\uC774 \uBC14\uB00C\uBA74 \uB530\uB77C\uAC11\uB2C8\uB2E4.",
    "- **\uB108\uBE44**: \uC77C\uBC18 \uB178\uD2B8\uC5D0\uC11C \uC0AC\uC9C4 \uBB36\uC74C\uC758 \uB108\uBE44\uB97C \uC791\uAC8C\xB7\uBCF4\uD1B5\xB7\uD06C\uAC8C\xB7\uB178\uD2B8 \uD3ED\uC5D0 \uB9DE\uCDA4 \uC911\uC5D0\uC11C \uACE0\uB985\uB2C8\uB2E4. \uBCF4\uD1B5\uC740 420px\uC785\uB2C8\uB2E4.",
    "",
    "\uC815\uB82C\uACFC \uB108\uBE44\uB294 \uC77C\uBC18 \uB178\uD2B8\uC5D0\uB9CC \uC801\uC6A9\uB429\uB2C8\uB2E4. \uD0A4\uBA54\uB77C\xB7\uBBF8\uBBF9 \uB9D0\uD48D\uC120 \uC548 \uC0AC\uC9C4\uC740 \uB9D0\uD48D\uC120\uC744 \uB530\uB985\uB2C8\uB2E4.",
    ""
  ].join("\n");
}

// src/live.ts
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var import_obsidian2 = require("obsidian");
var refreshLive = import_state.StateEffect.define();
var PhotosWidget = class extends import_view.WidgetType {
  constructor(host, links, path, target, key) {
    super();
    this.host = host;
    this.links = links;
    this.path = path;
    this.target = target;
    this.key = key;
  }
  eq(o) {
    return o.key === this.key && o.path === this.path && o.target === this.target && o.links.join("\n") === this.links.join("\n");
  }
  toDOM() {
    const el2 = this.host.draw(this.links, this.path, this.target);
    el2.classList.add("hydra-live");
    return el2;
  }
  // 사진 상자 안 누름은 편집기가 받지 않음 (넘기기·크게 보기가 되고 커서가 안 옮겨짐)
  ignoreEvent() {
    return true;
  }
};
function build(state, host) {
  if (!state.field(import_obsidian2.editorLivePreviewField, false)) return import_view.Decoration.none;
  const info = state.field(import_obsidian2.editorInfoField, false);
  const path = info?.file?.path ?? "";
  const target = path ? host.target(path) : null;
  if (!target) return import_view.Decoration.none;
  const key = host.look();
  const b = new import_state.RangeSetBuilder();
  for (const g of textGroups(state.doc.toString(), target === "chimaera" ? 1 : 2)) {
    const lo = state.doc.lineAt(g.from).from;
    const hi = state.doc.lineAt(g.to).to;
    if (state.selection.ranges.some((r) => r.from <= hi && r.to >= lo)) continue;
    b.add(g.from, g.to, import_view.Decoration.replace({ widget: new PhotosWidget(host, g.links, path, target, key), block: g.block }));
  }
  return b.finish();
}
function liveExtension(host) {
  const field = import_state.StateField.define({
    create: (s) => build(s, host),
    update: (v, tr) => {
      const lp = (s) => s.field(import_obsidian2.editorLivePreviewField, false);
      if (tr.docChanged || tr.selection || tr.effects.some((e) => e.is(refreshLive)) || lp(tr.startState) !== lp(tr.state)) return build(tr.state, host);
      return v;
    },
    provide: (f) => import_view.EditorView.decorations.from(f)
  });
  return import_state.Prec.highest(field);
}

// src/pick.ts
var import_obsidian3 = require("obsidian");
function photoLine(app, path, sourcePath) {
  const fm = app.fileManager;
  const f = app.vault.getAbstractFileByPath(path);
  const link = f instanceof import_obsidian3.TFile && fm?.generateMarkdownLink ? fm.generateMarkdownLink(f, sourcePath) : `[[${path}]]`;
  return link.startsWith("!") ? link : "!" + link;
}
var _PhotoPickModal = class _PhotoPickModal extends import_obsidian3.Modal {
  constructor(app, sourcePath, put) {
    super(app);
    this.sourcePath = sourcePath;
    this.put = put;
    this.picks = [];
    this.folder = "";
    this.query = "";
    this.shown = _PhotoPickModal.PAGE;
    this.tiles = /* @__PURE__ */ new Map();
  }
  onOpen() {
    this.titleEl.setText("\uC0AC\uC9C4 \uB123\uAE30");
    this.modalEl.addClass("hydra-pick-modal");
    const bar = this.contentEl.createDiv({ cls: "hydra-pick-bar" });
    const search = bar.createEl("input", { type: "search", cls: "hydra-pick-search", attr: { placeholder: "\uD30C\uC77C \uC774\uB984 \uCC3E\uAE30" } });
    search.addEventListener("input", () => {
      this.query = search.value;
      this.shown = _PhotoPickModal.PAGE;
      this.render();
    });
    const select = bar.createEl("select", { cls: "dropdown hydra-pick-folder" });
    select.createEl("option", { text: "\uBAA8\uB4E0 \uD3F4\uB354", attr: { value: "" } });
    for (const d of photoFolders(this.app.vault.getFiles())) select.createEl("option", { text: d, attr: { value: d } });
    select.addEventListener("change", () => {
      this.folder = select.value;
      this.shown = _PhotoPickModal.PAGE;
      this.render();
    });
    this.gridEl = this.contentEl.createDiv({ cls: "hydra-pick-grid" });
    this.moreEl = this.contentEl.createDiv({ cls: "hydra-pick-more" });
    const foot = this.contentEl.createDiv({ cls: "hydra-pick-foot" });
    this.countEl = foot.createSpan({ cls: "hydra-pick-count" });
    const clear = foot.createEl("button", { text: "\uBE44\uC6B0\uAE30" });
    clear.onclick = () => {
      this.picks = [];
      this.marks();
    };
    this.insertBtn = foot.createEl("button", { cls: "mod-cta", text: "\uB123\uAE30" });
    this.insertBtn.onclick = () => this.insert();
    this.render();
  }
  render() {
    this.gridEl.empty();
    this.moreEl.empty();
    this.tiles.clear();
    const list = photoChoices(this.app.vault.getFiles(), this.folder, this.query);
    if (!list.length) this.gridEl.createDiv({ cls: "hydra-pick-empty", text: this.query || this.folder ? "\uCC3E\uB294 \uC0AC\uC9C4\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." : "\uBCFC\uD2B8\uC5D0 \uC0AC\uC9C4\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." });
    for (const f of list.slice(0, this.shown)) {
      const tile = this.gridEl.createDiv({ cls: "hydra-pick-tile", attr: { title: f.path } });
      const img = tile.createEl("img", { attr: { loading: "lazy", alt: f.name } });
      img.src = this.app.vault.getResourcePath(f);
      tile.createSpan({ cls: "hydra-pick-num" });
      tile.onclick = () => {
        this.picks = togglePick(this.picks, f.path);
        this.marks();
      };
      this.tiles.set(f.path, tile);
    }
    if (list.length > this.shown) {
      const more = this.moreEl.createEl("button", { text: `\uB354 \uBCF4\uAE30 (${list.length - this.shown}\uC7A5 \uB354 \uC788\uC2B5\uB2C8\uB2E4)` });
      more.onclick = () => {
        this.shown += _PhotoPickModal.PAGE;
        this.render();
      };
    }
    this.marks();
  }
  /** 고른 사진에 번호. 그림은 다시 그리지 않음 */
  marks() {
    for (const [path, tile] of this.tiles) {
      const n = this.picks.indexOf(path) + 1;
      tile.toggleClass("is-picked", n > 0);
      tile.querySelector(".hydra-pick-num")?.setText(n ? String(n) : "");
    }
    this.countEl?.setText(this.picks.length ? `${this.picks.length}\uC7A5 \uACE8\uB790\uC2B5\uB2C8\uB2E4` : "\uB123\uC744 \uC0AC\uC9C4\uC744 \uB204\uB985\uB2C8\uB2E4");
    if (this.insertBtn) this.insertBtn.disabled = !this.picks.length;
  }
  /** 고른 순서대로 사진 줄 */
  lines() {
    return this.picks.map((p) => photoLine(this.app, p, this.sourcePath));
  }
  insert() {
    if (!this.picks.length) return;
    this.put(this.lines());
    this.close();
  }
  onClose() {
    this.contentEl.empty();
  }
};
_PhotoPickModal.PAGE = 60;
var PhotoPickModal = _PhotoPickModal;
async function pickPhotoFiles() {
  const native = await pickNative();
  if (native) return native;
  return new Promise((resolve) => {
    if (typeof document === "undefined" || !document.createElement) return resolve([]);
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.onchange = () => resolve(Array.from(input.files ?? []));
    input.click();
  });
}
var PICK_EXT = ["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "svg"];
var MIME = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  bmp: "image/bmp",
  svg: "image/svg+xml"
};
async function pickNative() {
  if (!import_obsidian3.Platform?.isDesktopApp) return null;
  let remote, fs, path;
  try {
    const req = window.require;
    remote = req("@electron/remote");
    fs = req("fs");
    path = req("path");
  } catch {
    return null;
  }
  if (!remote?.dialog?.showOpenDialog || !fs?.promises) return null;
  let res;
  try {
    const owner = remote.BrowserWindow?.getFocusedWindow?.() ?? remote.getCurrentWindow();
    res = await remote.dialog.showOpenDialog(owner, {
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "\uC0AC\uC9C4", extensions: PICK_EXT }, { name: "\uBAA8\uB4E0 \uD30C\uC77C", extensions: ["*"] }]
    });
  } catch {
    return null;
  }
  if (res.canceled || !res.filePaths?.length) return [];
  const out = [];
  for (const p of res.filePaths) {
    const buf = await fs.promises.readFile(p);
    const name = path.basename(p);
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    out.push(new File([buf], name, { type: MIME[ext] ?? "" }));
  }
  return out;
}

// src/main.ts
var ICON_ID = "hydra-heads";
var ICON_SVG = `<g transform="scale(4.1667)" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(0 -1)"><path d="M5 21c.5-1.8 3.3-2.9 7-2.9s6.5 1.1 7 2.9z"/><path d="M9.3 18.3C8.8 16.6 7.9 15.4 6.6 14.5"/><path d="M12 18.1v-6"/><path d="M14.7 18.3c.5-1.7 1.4-2.9 2.7-3.8"/><path d="M7.27 11.91A.93 .93 0 0 1 6.45 13.36A1.04 1.04 0 0 1 4.8 14.21A.95 .95 0 0 1 3.12 14.01A.91 .91 0 0 1 1.83 13A1.04 1.04 0 0 1 1.25 11.23A1.23 1.23 0 0 1 2.03 9.16A1.18 1.18 0 0 1 3.91 8.17A1.17 1.17 0 0 1 5.96 8.64A.97 .97 0 0 1 7.09 9.97A1.09 1.09 0 0 1 7.27 11.91ZM2.58 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0ZM4.78 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0Z" fill="currentColor" fill-rule="evenodd" stroke="none"/><path d="M14.95 8.38A1.14 1.14 0 0 1 13.79 10.07A1.14 1.14 0 0 1 11.82 10.64A1.2 1.2 0 0 1 9.85 9.77A.96 .96 0 0 1 9.02 8.27A.97 .97 0 0 1 9.14 6.53A.94 .94 0 0 1 10.15 5.17A.97 .97 0 0 1 11.78 4.56A1.16 1.16 0 0 1 13.78 5.12A.94 .94 0 0 1 14.82 6.44A1.08 1.08 0 0 1 14.95 8.38ZM10.28 7.85a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0ZM12.48 7.85a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0Z" fill="currentColor" fill-rule="evenodd" stroke="none"/><path d="M21.45 13.7A.93 .93 0 0 1 19.87 14.25A.89 .89 0 0 1 18.31 13.92A1.24 1.24 0 0 1 16.83 12.23A.95 .95 0 0 1 16.72 10.53A.92 .92 0 0 1 17.52 9.07A1.12 1.12 0 0 1 19.32 8.17A1.01 1.01 0 0 1 21.11 8.49A1.2 1.2 0 0 1 22.55 10.12A.97 .97 0 0 1 22.68 11.85A1.23 1.23 0 0 1 21.45 13.7ZM17.98 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0ZM20.18 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0Z" fill="currentColor" fill-rule="evenodd" stroke="none"/></g></g>`;
var DONE = "data-hydra";
var isEl = (n) => n.nodeType === 1;
function isPhotoNode(n) {
  if (!isEl(n)) return false;
  if (n.tagName === "IMG") return true;
  if (n.classList.contains("internal-embed")) {
    const src = n.getAttribute("src") ?? "";
    return n.classList.contains("image-embed") || PHOTO_EXT.test(linkPath(src));
  }
  return false;
}
function tokenOf(n) {
  if (n.nodeType === 3) return (n.textContent ?? "").trim() ? "text" : "space";
  if (!isEl(n)) return "space";
  if (isPhotoNode(n)) return "photo";
  if (!(n.textContent ?? "").trim() && !n.querySelector("img, .internal-embed")) return "space";
  return "text";
}
function paragraphLines(p) {
  const out = [];
  let cur = { nodes: [], own: [], br: null };
  for (const n of Array.from(p.childNodes)) {
    if (isEl(n) && n.tagName === "BR") {
      cur.br = n;
      out.push(cur);
      cur = { nodes: [], own: [], br: null };
      continue;
    }
    cur.nodes.push(n);
    cur.own.push(n);
  }
  out.push(cur);
  return out;
}
function bubbleLines(bubble) {
  const out = [];
  for (const n of Array.from(bubble.childNodes)) {
    if (isEl(n) && n.tagName === "BR") {
      const last = out[out.length - 1];
      if (last && !last.br) last.br = n;
      continue;
    }
    if (isEl(n) && n.classList.contains("chimaera-line")) out.push({ nodes: Array.from(n.childNodes), own: [n], br: null });
  }
  return out;
}
var remove = (n) => n?.parentNode?.removeChild(n);
var Hydra = class extends import_obsidian4.Plugin {
  constructor() {
    super(...arguments);
    this.observer = null;
    this.queue = /* @__PURE__ */ new Set();
    this.flushing = false;
    this.styleEl = null;
  }
  async onload() {
    this.settings = loadSettings(await this.loadData());
    this.addSettingTab(new HydraSettingTab(this.app, this));
    (0, import_obsidian4.addIcon)(ICON_ID, ICON_SVG);
    this.addRibbonIcon(ICON_ID, "\uD788\uB4DC\uB77C", () => this.openSettings());
    this.addCommand({ id: "make-guide", name: "\uC0AC\uC6A9\uBC95 \uB178\uD2B8 \uB9CC\uB4E4\uAE30", callback: () => void this.makeGuide() });
    this.addCommand({
      id: "pick-photos",
      name: "\uC0AC\uC9C4 \uB123\uAE30",
      editorCallback: (editor, view) => {
        const path = view?.file?.path ?? "";
        new PhotoPickModal(this.app, path, (lines) => this.putLines(editor, path, lines)).open();
      }
    });
    this.addCommand({
      id: "import-photos",
      name: "\uC0AC\uC9C4 \uAC00\uC838\uC624\uAE30",
      callback: () => {
        const view = this.app.workspace.getActiveViewOfType?.(import_obsidian4.MarkdownView);
        const editing = view && view.getMode?.() === "source" ? view : null;
        void this.pickAndImportPhotos(editing?.editor ?? null, editing?.file?.path ?? "");
      }
    });
    if (typeof document !== "undefined" && document.head) {
      const st = document.createElement("style");
      st.id = "hydra-hide-css";
      document.head.appendChild(st);
      this.styleEl = st;
      this.register(() => st.remove());
    }
    this.updateCss();
    const vault = this.app.vault;
    if (typeof vault.on === "function") {
      this.registerEvent(vault.on("rename", (f, old) => {
        const next = renameInScope(this.settings.fileScope, old, f.path);
        const dir = renameInScope(this.settings.photoFolder ? [this.settings.photoFolder] : [], old, f.path)[0] ?? "";
        if (next.some((x, i) => x !== this.settings.fileScope[i]) || dir !== this.settings.photoFolder) {
          this.settings.fileScope = next;
          this.settings.photoFolder = dir;
          void this.saveSettings();
        }
      }));
      this.registerEvent(vault.on("delete", (f) => {
        const next = dropFromScope(this.settings.fileScope, f.path);
        const dir = dropFromScope(this.settings.photoFolder ? [this.settings.photoFolder] : [], f.path)[0] ?? "";
        if (next.length !== this.settings.fileScope.length || dir !== this.settings.photoFolder) {
          this.settings.fileScope = next;
          this.settings.photoFolder = dir;
          void this.saveSettings();
        }
      }));
    }
    this.registerMarkdownPostProcessor((el2, ctx) => this.fileSection(el2, ctx), 100);
    this.registerEditorExtension(liveExtension({
      target: (path) => {
        const t = this.settings.targets;
        if (this.isChat(path)) return t.chimaera.on ? "chimaera" : null;
        return t.files.on && inScope(this.settings.fileScope, path) ? "files" : null;
      },
      draw: (links, path, target) => this.render(links.map((l) => this.photoOfLink(l, path)), target),
      look: () => JSON.stringify([this.settings.targets, this.settings.collageMax, this.settings.align, this.settings.width])
    }));
    if (typeof MutationObserver !== "undefined" && typeof document !== "undefined" && document.body) {
      this.observer = new MutationObserver((records) => {
        for (const r of records) for (const n of Array.from(r.addedNodes)) if (isEl(n)) this.queue.add(n);
        if (this.queue.size) this.schedule();
      });
      this.observer.observe(document.body, { childList: true, subtree: true });
      this.register(() => this.observer?.disconnect());
      const ws = this.app.workspace;
      if (ws.onLayoutReady) ws.onLayoutReady(() => this.scan(document.body));
    }
  }
  onunload() {
    this.observer?.disconnect();
    this.rerender();
  }
  async saveSettings() {
    await this.saveData(this.settings);
    this.updateCss();
    this.rerender();
  }
  /** 탐색기에서 사진 가져올 폴더 가리기 */
  updateCss() {
    const dir = this.photoDir();
    if (this.styleEl) this.styleEl.textContent = this.settings.hidePhotoFolder && dir ? explorerHideCss(dir) : "";
  }
  // ── 사진 넣기·가져오기 (1.2.0) ───────────────────────
  /** 사진 가져올 폴더 경로 (안 정했으면 "") */
  photoDir() {
    const d = cleanFolder(this.settings.photoFolder);
    return d && d !== "/" ? (0, import_obsidian4.normalizePath)(d) : "";
  }
  /** 키메라 카톡 노트인지 (키메라가 적어 두는 머리말로) */
  isChat(path) {
    const f = this.app.vault.getAbstractFileByPath(path);
    const fm = f instanceof import_obsidian4.TFile ? this.app.metadataCache.getFileCache?.(f)?.frontmatter : null;
    return !!fm && (typeof fm["chimaera-count"] === "number" || Array.isArray(fm["chimaera-days"]));
  }
  /**
   * 사진 줄들을 커서 자리에 넣음. 줄 중간이면 줄을 바꾸고,
   * 키메라 카톡 노트에서 "이름: "까지만 적었으면 그 줄에 이어 써서 그 사람의 사진 메시지로
   */
  putLines(editor, sourcePath, lines) {
    if (!lines.length) return;
    const cur = editor.getCursor();
    const before = editor.getLine(cur.line).slice(0, cur.ch);
    editor.replaceSelection(insertPrefix(before, this.isChat(sourcePath)) + lines.join("\n"));
  }
  /**
   * 기기에서 고른 사진 여러 장을 사진 가져올 폴더에 원래 이름으로 저장.
   * 이름이 겹치면 번호를 붙이고, 내용까지 같은 파일이 이미 있으면 그걸 씀. 그림이 아닌 파일은 건너뜀
   */
  async importPhotos(files) {
    const dir = this.photoDir();
    const saved = [];
    let skipped = 0;
    if (!dir) return { saved, skipped: files.length };
    for (const file of files) {
      const ext = imageExtOf(file);
      if (!ext) {
        skipped++;
        continue;
      }
      saved.push(await this.saveFile(dir, file.name.replace(/\.[^.]+$/, ""), ext, new Uint8Array(await file.arrayBuffer())));
    }
    return { saved, skipped };
  }
  /** 사진 가져오기. 편집 중인 노트(editor)가 있으면 가져온 사진을 고른 순서대로 커서 자리에도 넣음 (설정 버튼은 저장만) */
  async pickAndImportPhotos(editor, sourcePath = "") {
    if (!this.photoDir()) {
      new import_obsidian4.Notice("\uC124\uC815\uC5D0\uC11C \uC0AC\uC9C4 \uAC00\uC838\uC62C \uD3F4\uB354\uB97C \uBA3C\uC800 \uC815\uD569\uB2C8\uB2E4.");
      return;
    }
    const files = await pickPhotoFiles();
    if (files.length) await this.importFromDevice(files, editor, sourcePath);
  }
  /** 고른 기기 사진을 저장하고, 편집 중인 노트가 있으면 커서 자리에도 넣고 알림 */
  async importFromDevice(files, editor, sourcePath = "") {
    const { saved, skipped } = await this.importPhotos(files);
    if (editor && saved.length) this.putLines(editor, sourcePath, saved.map((p) => photoLine(this.app, p, sourcePath)));
    new import_obsidian4.Notice(`\uC0AC\uC9C4 ${saved.length}\uC7A5\uC744 ${this.photoDir()} \uD3F4\uB354\uC5D0 \uB123\uC5C8\uC2B5\uB2C8\uB2E4.${editor && saved.length ? " \uB178\uD2B8\uC5D0\uB3C4 \uB123\uC5C8\uC2B5\uB2C8\uB2E4." : ""}${skipped ? ` \uADF8\uB9BC\uC774 \uC544\uB2CC \uD30C\uC77C ${skipped}\uAC1C\uB294 \uAC74\uB108\uB6F0\uC5C8\uC2B5\uB2C8\uB2E4.` : ""}`);
  }
  /** 폴더 바로 안에 이름 붙여 저장하고 경로를 돌려줌. 같은 이름이 있으면 번호, 내용까지 같은 파일이 이미 있으면 그걸 씀 */
  async saveFile(dir, name, ext, bytes) {
    const vault = this.app.vault;
    const parts = dir.split("/");
    for (let i = 1; i <= parts.length; i++) {
      const p = parts.slice(0, i).join("/");
      if (!vault.getAbstractFileByPath(p)) await vault.createFolder(p);
    }
    const base = safeName(name, "\uC0AC\uC9C4");
    const e = ext.toLowerCase();
    const inDir = () => vault.getFiles().filter((f) => f.path === `${dir}/${f.name}` && PHOTO_EXT.test(f.name));
    for (let n = 1; ; n++) {
      const stem = n === 1 ? base : `${base} ${n}`;
      const taken = inDir().filter((f) => f.basename === stem);
      if (!taken.length) {
        const path = (0, import_obsidian4.normalizePath)(`${dir}/${stem}.${e}`);
        await vault.createBinary(path, bytes.slice().buffer);
        return path;
      }
      if (taken.length === 1 && taken[0].extension.toLowerCase() === e) {
        const have = new Uint8Array(await vault.readBinary(taken[0]));
        if (have.length === bytes.length && have.every((b, i) => b === bytes[i])) return taken[0].path;
      }
    }
  }
  openSettings() {
    const setting = this.app.setting;
    setting?.open();
    setting?.openTabById(this.manifest?.id ?? "hydra");
  }
  /** 예시가 든 사용법 노트를 볼트 맨 위에 만들고 엶 (같은 이름이 있으면 번호) */
  async makeGuide() {
    let path = `${GUIDE_NAME}.md`;
    for (let n = 2; this.app.vault.getAbstractFileByPath(path); n++) path = `${GUIDE_NAME} ${n}.md`;
    await this.app.vault.create(path, guideText());
    const file = this.app.vault.getAbstractFileByPath(path);
    const leaf = this.app.workspace.getLeaf?.(true);
    if (leaf && file instanceof import_obsidian4.TFile) await leaf.openFile(file, { state: { mode: "preview" } });
    this.app.setting?.close?.();
    return path;
  }
  /** 열린 읽기 화면과 편집 화면을 다시 그림 (설정이 바뀌었을 때) */
  rerender() {
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const v = leaf.view;
      if (!(v instanceof import_obsidian4.MarkdownView)) continue;
      v.previewMode?.rerender(true);
      v.editor?.cm?.dispatch?.({ effects: refreshLive.of(null) });
    }
  }
  // ── 찾기 ─────────────────────────────────────────────
  schedule() {
    if (this.flushing) return;
    this.flushing = true;
    const run = () => {
      this.flushing = false;
      const list = [...this.queue];
      this.queue.clear();
      for (const n of list) if (n.isConnected) this.scan(n);
    };
    if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(run);
    else setTimeout(run, 0);
  }
  /** 화면 한 부분에서 미믹 사진 덩어리와 키메라 말풍선을 찾아 바꿈 */
  scan(root) {
    const t = this.settings.targets;
    const all = (sel) => [...root.matches?.(sel) ? [root] : [], ...Array.from(root.querySelectorAll(sel))];
    if (t.mimic.on) for (const box of all(`.mimic-photos:not([${DONE}])`)) this.mimicPhotos(box);
    if (t.chimaera.on) {
      for (const b of all(`.chimaera-bubble:not([${DONE}])`)) {
        if (b.closest(".chimaera-chat.is-example")) continue;
        this.chimaeraBubble(b);
      }
    }
  }
  /** 미믹이 그린 사진 덩어리: 사진이 두 장 이상이면 그 자리에서 콜라주·한 장씩으로 */
  mimicPhotos(box) {
    box.setAttribute(DONE, "");
    const photos = [];
    for (const c of Array.from(box.children)) {
      if (c.tagName === "IMG") photos.push({ url: c.getAttribute("src"), name: photoName(c.getAttribute("data-link") ?? c.getAttribute("src") ?? "") });
      else if (c.classList.contains("mimic-photo")) photos.push({ url: null, name: photoName(c.textContent ?? "") });
    }
    if (photos.length < 2) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    box.appendChild(this.render(photos, "mimic"));
    box.classList.add("has-hydra");
  }
  /** 키메라 말풍선 안의 사진: 이어진 사진은 한 묶음, 한 장도 말풍선 폭에 맞춰 (글자와 같은 줄이어도) */
  chimaeraBubble(bubble) {
    bubble.setAttribute(DONE, "");
    const lines = bubbleLines(bubble);
    if (!this.replaceRuns(lines, this.sourceOf(bubble), "chimaera")) return;
    const rest = Array.from(bubble.childNodes).filter((n) => !(isEl(n) && (n.classList.contains("hydra") || n.tagName === "BR")));
    if (rest.every((n) => tokenOf(n) === "space")) bubble.classList.add("is-hydra-only");
    guard(bubble, ["dblclick", ...TOUCH]);
    bubble.closest(".chimaera-msg")?.classList.add("has-hydra");
  }
  /** 일반 노트: 적용할 곳 안 노트의 문단에서 사진이 이어지면 묶음 */
  fileSection(el2, ctx) {
    const t = this.settings.targets.files;
    if (!t.on || !inScope(this.settings.fileScope, ctx.sourcePath)) return;
    const fm = ctx.frontmatter;
    if (fm && (typeof fm["chimaera-count"] === "number" || Array.isArray(fm["chimaera-days"]))) return;
    const ps = [...el2.tagName === "P" ? [el2] : [], ...Array.from(el2.querySelectorAll("p"))];
    for (const p of ps) {
      if (p.hasAttribute(DONE) || p.closest(".mimic, .chimaera-chat, .hydra")) continue;
      p.setAttribute(DONE, "");
      this.replaceRuns(paragraphLines(p), ctx.sourcePath, "files");
    }
  }
  /**
   * 줄 목록에서 이어진 사진(일반 노트는 두 장 이상, 키메라 말풍선은 한 장부터)을 화면 하나로 바꿈. 바꾼 곳 수.
   * 글자와 같은 줄에 쓴 사진은 그 사진 부분만 바꿔서 글자 → 사진 → 글자 차례가 그대로 남음 (1.2.0)
   */
  replaceRuns(lines, sourcePath, target) {
    const toks = lines.map((l) => l.nodes.map(tokenOf));
    const groups = photoGroups(toks, target === "chimaera" ? 1 : 2);
    const whole = (i) => !toks[i].includes("text");
    for (const g of [...groups].reverse()) {
      const span = (i) => {
        const lo = i === g.start ? g.first : 0;
        const hi = i === g.end ? g.last : lines[i].nodes.length - 1;
        return lines[i].nodes.slice(lo, hi + 1);
      };
      const photos = [];
      for (let i = g.start; i <= g.end; i++) for (const n of span(i)) if (isPhotoNode(n)) photos.push(this.photoOf(n, sourcePath));
      const anchor = whole(g.start) ? lines[g.start].own[0] : lines[g.start].nodes[g.first];
      if (!anchor?.parentNode) continue;
      anchor.parentNode.insertBefore(this.render(photos, target), anchor);
      for (let i = g.start; i <= g.end; i++) {
        if (whole(i)) {
          for (const n of lines[i].own) remove(n);
          remove(lines[i].br);
          continue;
        }
        for (const n of span(i)) remove(n);
        if (i < g.end) remove(lines[i].br);
      }
      if (whole(g.start) && g.start > 0) remove(lines[g.start - 1].br);
    }
    return groups.length;
  }
  /** 사진 노드 → 그림 주소와 이름 */
  photoOf(n, sourcePath) {
    if (n.tagName === "IMG") {
      const src2 = n.getAttribute("src") ?? "";
      return { url: src2 || null, name: photoName(n.getAttribute("alt") || src2) };
    }
    const src = n.getAttribute("src") ?? "";
    const file = this.app.metadataCache.getFirstLinkpathDest((0, import_obsidian4.getLinkpath)(linkPath(src)), sourcePath);
    if (file instanceof import_obsidian4.TFile) return { url: this.app.vault.getResourcePath(file), name: file.basename };
    const img = n.querySelector("img");
    return { url: img?.getAttribute("src") || null, name: photoName(src) };
  }
  /** 글 속 사진 링크 → 그림 주소와 이름 (편집 화면용) */
  photoOfLink(link, sourcePath) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(link)) return { url: link, name: photoName(link) };
    let path = link;
    try {
      path = decodeURI(link);
    } catch {
    }
    const file = this.app.metadataCache.getFirstLinkpathDest((0, import_obsidian4.getLinkpath)(path), sourcePath);
    return { url: file instanceof import_obsidian4.TFile ? this.app.vault.getResourcePath(file) : null, name: file instanceof import_obsidian4.TFile ? file.basename : photoName(path) };
  }
  /** 그 노드가 들어 있는 노트 경로 (못 찾으면 "") */
  sourceOf(node) {
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const v = leaf.view;
      if (v instanceof import_obsidian4.MarkdownView && v.containerEl.contains(node)) return v.file?.path ?? "";
    }
    return "";
  }
  render(photos, target) {
    const view = this.settings.targets[target].view;
    const box = renderPhotos(photos, view, this.settings.collageMax, (i) => new Viewer(this.app, photos, i).open(), target !== "chimaera");
    box.classList.add(`is-${target}`);
    if (target === "files") {
      box.setAttribute("data-align", this.settings.align);
      box.setAttribute("data-width", this.settings.width);
    }
    return box;
  }
};
var HydraSettingTab = class extends import_obsidian4.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    const pl = this.plugin;
    const s = pl.settings;
    const top = containerEl.scrollTop;
    containerEl.empty();
    containerEl.addClass("hydra-settings");
    containerEl.createEl("p", {
      cls: "setting-item-description",
      text: "\uC0AC\uC9C4 \uB9C1\uD06C\uAC00 \uC774\uC5B4\uC838 \uC0AC\uC9C4\uC774 \uB450 \uC7A5 \uC774\uC0C1 \uB418\uBA74 \uC77D\uAE30 \uBAA8\uB4DC\uC640 \uD3B8\uC9D1 \uD654\uBA74\uC5D0\uC11C \uCF5C\uB77C\uC8FC\uB098 \uD55C \uC7A5\uC529 \uBCF4\uAE30\uB85C \uBC14\uAFC9\uB2C8\uB2E4. \uAE00\uC790\uC640 \uAC19\uC740 \uC904\uC5D0 \uC4F4 \uC0AC\uC9C4\uB3C4 \uADF8 \uBD80\uBD84\uB9CC \uBB36\uACE0, \uD0A4\uBA54\uB77C \uB9D0\uD48D\uC120\uC740 \uD55C \uC7A5\uB3C4 \uB9D0\uD48D\uC120 \uD3ED\uC5D0 \uB9DE\uCDA5\uB2C8\uB2E4. \uC0AC\uC9C4\uC744 \uB204\uB974\uBA74 \uD06C\uAC8C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uC790\uC138\uD55C \uC124\uBA85\uC740 \uC0AC\uC6A9\uBC95 \uB178\uD2B8\uC5D0 \uC788\uC2B5\uB2C8\uB2E4."
    });
    for (const { id, label, desc } of TARGETS) {
      const t = s.targets[id];
      new import_obsidian4.Setting(containerEl).setName(label).setHeading();
      new import_obsidian4.Setting(containerEl).setName("\uC0AC\uC6A9").setDesc(desc).addToggle((tg) => tg.setValue(t.on).onChange(async (v) => {
        t.on = v;
        await pl.saveSettings();
      }));
      new import_obsidian4.Setting(containerEl).setName("\uBCF4\uAE30 \uBC29\uC2DD").setDesc("\uCF5C\uB77C\uC8FC\uB294 \uC5EC\uB7EC \uC7A5\uC744 \uD55C\uAEBC\uBC88\uC5D0, \uD55C \uC7A5\uC529\uC740 \uC544\uB798 \uC22B\uC790\uB97C \uBCF4\uBA70 \uB118\uACA8 \uBD05\uB2C8\uB2E4.").addDropdown((d) => {
        for (const v of VIEWS) d.addOption(v.id, v.label);
        d.setValue(t.view).onChange(async (v) => {
          t.view = v;
          await pl.saveSettings();
        });
      });
      if (id === "files") {
        new import_obsidian4.Setting(containerEl).setName("\uC801\uC6A9\uD560 \uACF3").setDesc(scopeSummary(s.fileScope)).addButton((b) => b.setButtonText("\uACE0\uB974\uAE30").onClick(() => new ScopeModal(this.app, pl, () => this.display()).open()));
      }
    }
    new import_obsidian4.Setting(containerEl).setName("\uCF5C\uB77C\uC8FC").setHeading();
    new import_obsidian4.Setting(containerEl).setName("\uBCF4\uC77C \uCE78 \uC218").setDesc("\uC0AC\uC9C4\uC774 \uC774\uBCF4\uB2E4 \uB9CE\uC73C\uBA74 \uB9C8\uC9C0\uB9C9 \uCE78 \uC704\uC5D0 \uB0A8\uC740 \uC7A5 \uC218\uB97C \uBCF4\uC785\uB2C8\uB2E4.").addDropdown((d) => {
      for (const n of COLLAGE_MAX) d.addOption(String(n), `${n}\uCE78`);
      d.setValue(String(s.collageMax)).onChange(async (v) => {
        s.collageMax = Number(v);
        await pl.saveSettings();
      });
    });
    new import_obsidian4.Setting(containerEl).setName("\uC815\uB82C").setDesc("\uC77C\uBC18 \uB178\uD2B8\uC5D0\uC11C \uC0AC\uC9C4 \uBB36\uC74C\uC744 \uB193\uC744 \uC790\uB9AC\uC785\uB2C8\uB2E4. \uCF5C\uB77C\uC8FC\uC640 \uD55C \uC7A5\uC529 \uBCF4\uAE30\uC5D0 \uAC19\uC774 \uC801\uC6A9\uB429\uB2C8\uB2E4. \uB9D0\uD48D\uC120 \uC548 \uC0AC\uC9C4\uC740 \uB9D0\uD48D\uC120\uC744 \uB530\uB985\uB2C8\uB2E4.").addDropdown((d) => {
      for (const a of ALIGNS) d.addOption(a.id, a.label);
      d.setValue(s.align).onChange(async (v) => {
        s.align = v;
        await pl.saveSettings();
      });
    });
    new import_obsidian4.Setting(containerEl).setName("\uB108\uBE44").setDesc("\uC77C\uBC18 \uB178\uD2B8\uC5D0\uC11C \uC0AC\uC9C4 \uBB36\uC74C\uC758 \uB108\uBE44\uC785\uB2C8\uB2E4. \uBCF4\uD1B5\uC740 420px\uC785\uB2C8\uB2E4.").addDropdown((d) => {
      for (const w of WIDTHS) d.addOption(w.id, w.label);
      d.setValue(s.width).onChange(async (v) => {
        s.width = v;
        await pl.saveSettings();
      });
    });
    new import_obsidian4.Setting(containerEl).setName("\uC0AC\uC9C4 \uB123\uAE30\xB7\uAC00\uC838\uC624\uAE30").setHeading();
    const photos = new import_obsidian4.Setting(containerEl).setName("\uC0AC\uC9C4 \uAC00\uC838\uC62C \uD3F4\uB354");
    const photoState = () => {
      const d = pl.photoDir();
      if (!d) return "\uD3F4\uB354\uB97C \uC815\uD558\uBA74 \uD734\uB300\uD3F0 \uAC24\uB7EC\uB9AC\uB098 \uCEF4\uD4E8\uD130\uC758 \uC0AC\uC9C4\uC744 \uC5EC\uB7EC \uC7A5 \uD55C \uBC88\uC5D0 \uC774 \uD3F4\uB354\uB85C \uAC00\uC838\uC62C \uC218 \uC788\uC2B5\uB2C8\uB2E4.";
      return pl.app.vault.getAbstractFileByPath(d) ? "\uAC00\uC838\uC624\uAE30\uB97C \uB204\uB974\uACE0 \uC0AC\uC9C4\uC744 \uACE0\uB974\uBA74 \uC774 \uD3F4\uB354\uC5D0 \uB4E4\uC5B4\uAC11\uB2C8\uB2E4." : "\uC544\uC9C1 \uC5C6\uB294 \uD3F4\uB354\uC785\uB2C8\uB2E4. \uC0AC\uC9C4\uC744 \uAC00\uC838\uC624\uBA74 \uB9CC\uB4E4\uC5B4\uC9D1\uB2C8\uB2E4.";
    };
    photos.setDesc(photoState());
    photos.addText((t) => t.setPlaceholder("\uC608: \uC0AC\uC9C4/\uAC00\uC838\uC628 \uC0AC\uC9C4").setValue(s.photoFolder).onChange(async (v) => {
      s.photoFolder = cleanFolder(v);
      photos.setDesc(photoState());
      await pl.saveSettings();
    }));
    photos.addButton((b) => b.setButtonText("\uAC00\uC838\uC624\uAE30").onClick(() => void pl.pickAndImportPhotos()));
    new import_obsidian4.Setting(containerEl).setName("\uD0D0\uC0C9\uAE30\uC5D0\uC11C \uC0AC\uC9C4 \uAC00\uC838\uC62C \uD3F4\uB354 \uC228\uAE30\uAE30").setDesc("\uD30C\uC77C \uD0D0\uC0C9\uAE30\uC5D0\uC11C \uC0AC\uC9C4 \uAC00\uC838\uC62C \uD3F4\uB354\uB97C \uAC10\uCDA5\uB2C8\uB2E4. \uC0AC\uC9C4\uC740 \uADF8\uB300\uB85C \uC788\uACE0 \uB178\uD2B8\uC640 \uC0AC\uC9C4 \uB123\uAE30 \uCC3D\uC5D0\uC11C \uADF8\uB300\uB85C \uBCF4\uC785\uB2C8\uB2E4.").addToggle((tg) => tg.setValue(s.hidePhotoFolder).onChange(async (v) => {
      s.hidePhotoFolder = v;
      await pl.saveSettings();
    }));
    new import_obsidian4.Setting(containerEl).setName("\uC0AC\uC6A9\uBC95").setHeading();
    new import_obsidian4.Setting(containerEl).setName("\uC0AC\uC6A9\uBC95 \uB178\uD2B8 \uB9CC\uB4E4\uAE30").setDesc("\uC4F0\uB294 \uBC95\uACFC \uC124\uC815 \uC124\uBA85\uC774 \uB4E0 \uB178\uD2B8\uB97C \uB9CC\uB4E4\uACE0 \uC5FD\uB2C8\uB2E4.").addButton((b) => b.setButtonText("\uB9CC\uB4E4\uAE30").onClick(() => void pl.makeGuide()));
    containerEl.scrollTop = top;
  }
};
var ScopeModal = class extends import_obsidian4.Modal {
  constructor(app, plugin, after) {
    super(app);
    this.plugin = plugin;
    this.after = after;
    this.open_ = /* @__PURE__ */ new Set();
    this.query = "";
  }
  onOpen() {
    this.titleEl.setText("\uC801\uC6A9\uD560 \uACF3");
    this.modalEl.addClass("hydra-scope-modal");
    const search = this.contentEl.createEl("input", { type: "search", cls: "hydra-scope-search", attr: { placeholder: "\uD3F4\uB354\xB7\uB178\uD2B8 \uC774\uB984 \uCC3E\uAE30" } });
    search.addEventListener("input", () => {
      this.query = search.value.trim().toLowerCase();
      this.render();
    });
    this.listEl = this.contentEl.createDiv({ cls: "hydra-scope-list" });
    for (const p of this.plugin.settings.fileScope) {
      const parts = p.replace(/\/$/, "").split("/");
      for (let i = 1; i < parts.length; i++) this.open_.add(parts.slice(0, i).join("/"));
    }
    this.render();
  }
  kids(f) {
    return f.children.filter((c) => !c.name.startsWith(".") && (c instanceof import_obsidian4.TFolder || c instanceof import_obsidian4.TFile && c.extension === "md")).sort((a, b) => Number(b instanceof import_obsidian4.TFolder) - Number(a instanceof import_obsidian4.TFolder) || a.name.localeCompare(b.name, "ko", { numeric: true }));
  }
  chosen(path) {
    return this.plugin.settings.fileScope.some((x) => (0, import_obsidian4.normalizePath)(x) === path);
  }
  async set(path, on) {
    const s = this.plugin.settings;
    s.fileScope = toggleScope(s.fileScope, path, on);
    await this.plugin.saveSettings();
    this.render();
  }
  render() {
    this.listEl.empty();
    if (this.query) {
      const hits = this.app.vault.getAllLoadedFiles().filter((f) => f.path !== "/" && !f.path.split("/").some((x) => x.startsWith("."))).filter((f) => f instanceof import_obsidian4.TFolder || f instanceof import_obsidian4.TFile && f.extension === "md").filter((f) => f.name.toLowerCase().includes(this.query)).sort((a, b) => a.path.localeCompare(b.path, "ko", { numeric: true }));
      if (!hits.length) this.listEl.createDiv({ cls: "hydra-scope-empty", text: "\uCC3E\uB294 \uD3F4\uB354\xB7\uB178\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4." });
      for (const f of hits) this.row(f, 0, true);
      return;
    }
    const top = this.kids(this.app.vault.getRoot());
    if (!top.length) this.listEl.createDiv({ cls: "hydra-scope-empty", text: "\uBCFC\uD2B8\uAC00 \uBE44\uC5B4 \uC788\uC2B5\uB2C8\uB2E4." });
    for (const f of top) this.branch(f, 0);
  }
  branch(f, depth) {
    this.row(f, depth, false);
    if (f instanceof import_obsidian4.TFolder && this.open_.has(f.path)) for (const c of this.kids(f)) this.branch(c, depth + 1);
  }
  row(f, depth, flat) {
    const row = this.listEl.createDiv({ cls: "hydra-scope-row" });
    row.style.paddingLeft = `${depth * 18 + 4}px`;
    const arrow2 = row.createSpan({ cls: "hydra-scope-arrow" });
    if (f instanceof import_obsidian4.TFolder && !flat && this.kids(f).length) {
      const open = this.open_.has(f.path);
      arrow2.setText(open ? "\u25BE" : "\u25B8");
      arrow2.onclick = () => {
        if (open) this.open_.delete(f.path);
        else this.open_.add(f.path);
        this.render();
      };
    }
    const label = row.createEl("label", { cls: "hydra-check" });
    const cb = label.createEl("input", { type: "checkbox" });
    const parts = f.path.split("/");
    const byParent = parts.slice(0, -1).some((_, i) => this.chosen(parts.slice(0, i + 1).join("/")));
    cb.checked = byParent || this.chosen(f.path);
    cb.disabled = byParent;
    cb.onchange = () => this.set(f.path, cb.checked);
    label.createSpan({ text: (f instanceof import_obsidian4.TFolder ? "\u{1F4C1} " : "") + (flat ? f.path : f.name.replace(/\.md$/, "")) });
  }
  onClose() {
    this.contentEl.empty();
    this.after();
  }
};
