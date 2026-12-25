// 히드라: 화면과 상관없는 순수 함수만 (설정 읽기, 적용할 곳, 사진 줄 묶기, 콜라주 칸 나누기)

/** 사진으로 보는 확장자 (미믹과 같음) */
export const PHOTO_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;

export type View = "collage" | "single";
export type Target = "chimaera" | "mimic" | "files";

export const TARGETS: { id: Target; label: string; desc: string }[] = [
	{ id: "chimaera", label: "키메라", desc: "키메라 카톡 노트의 말풍선 안 사진. 한 장도 말풍선 폭에 맞추고, 편집 화면에서도 적용됩니다." },
	{ id: "mimic", label: "미믹", desc: "미믹 블록(카톡·에타·디씨·트위터·사과의 메모장) 안에서 이어 쓴 사진" },
	{ id: "files", label: "일반 노트", desc: "적용할 곳으로 고른 폴더·노트에서 이어 쓴 사진. 읽기 모드와 편집 화면 모두 적용됩니다." },
];

export const VIEWS: { id: View; label: string }[] = [
	{ id: "collage", label: "콜라주" },
	{ id: "single", label: "한 장씩" },
];

/** 콜라주에 보일 칸 수. 사진이 더 많으면 마지막 칸에 +n */
export const COLLAGE_MAX = [4, 6, 9];

/** 일반 노트에서 사진 묶음을 놓을 자리와 너비 (말풍선 안은 말풍선을 따름) */
export type Align = "left" | "center" | "right";
export type Width = "small" | "normal" | "large" | "full";

export const ALIGNS: { id: Align; label: string }[] = [
	{ id: "left", label: "왼쪽" },
	{ id: "center", label: "가운데" },
	{ id: "right", label: "오른쪽" },
];

export const WIDTHS: { id: Width; label: string }[] = [
	{ id: "small", label: "작게" },
	{ id: "normal", label: "보통" },
	{ id: "large", label: "크게" },
	{ id: "full", label: "노트 폭에 맞춤" },
];

export interface TargetSettings {
	on: boolean;
	view: View;
}

export interface Settings {
	targets: Record<Target, TargetSettings>;
	fileScope: string[]; // 일반 노트로 볼 폴더·파일 (폴더는 경로, 파일은 .md까지)
	collageMax: number;
	align: Align; // 일반 노트에서 놓일 자리
	width: Width; // 일반 노트에서 너비
	photoFolder: string; // 사진 가져오기로 기기 사진을 넣을 폴더 (1.2.0)
	hidePhotoFolder: boolean; // 파일 탐색기에서 사진 가져올 폴더 숨기기 (1.2.0)
}

export function defaults(): Settings {
	return {
		targets: {
			chimaera: { on: true, view: "collage" },
			mimic: { on: true, view: "collage" },
			files: { on: true, view: "collage" },
		},
		fileScope: [],
		collageMax: 4,
		align: "left",
		width: "normal",
		photoFolder: "",
		hidePhotoFolder: false,
	};
}

/** 저장된 설정 읽기. 모르는 값은 기본값으로 */
export function loadSettings(saved: any): Settings {
	const s = defaults();
	if (!saved || typeof saved !== "object") return s;
	for (const { id } of TARGETS) {
		const t = saved.targets?.[id];
		if (!t || typeof t !== "object") continue;
		if (typeof t.on === "boolean") s.targets[id].on = t.on;
		if (t.view === "collage" || t.view === "single") s.targets[id].view = t.view;
	}
	if (Array.isArray(saved.fileScope)) s.fileScope = saved.fileScope.filter((x: any) => typeof x === "string" && x.trim());
	if (COLLAGE_MAX.includes(saved.collageMax)) s.collageMax = saved.collageMax;
	if (ALIGNS.some((a) => a.id === saved.align)) s.align = saved.align;
	if (WIDTHS.some((w) => w.id === saved.width)) s.width = saved.width;
	if (typeof saved.photoFolder === "string") s.photoFolder = cleanFolder(saved.photoFolder);
	if (typeof saved.hidePhotoFolder === "boolean") s.hidePhotoFolder = saved.hidePhotoFolder;
	return s;
}

// ── 적용할 곳 (미믹 사과의 메모장과 같은 규칙) ─────────────

const clean = (p: string) => p.trim().replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");

/** 적용할 곳 목록 켜고 끄기 (폴더는 경로, 파일은 .md까지) */
export function toggleScope(list: string[], path: string, on: boolean): string[] {
	const rest = list.filter((x) => clean(x) !== path);
	return on ? [...rest, path] : rest;
}

/** 파일·폴더 이름이 바뀌면 적용할 곳도 따라감 (폴더면 그 안쪽 노트도) */
export function renameInScope(list: string[], oldPath: string, newPath: string): string[] {
	return list.map((x) => {
		const p = clean(x);
		if (p === oldPath) return newPath;
		if (p.startsWith(oldPath + "/")) return newPath + p.slice(oldPath.length);
		return x;
	});
}

/** 지운 파일·폴더(와 그 안쪽)는 적용할 곳에서 뺌 */
export function dropFromScope(list: string[], deleted: string): string[] {
	return list.filter((x) => {
		const p = clean(x);
		return p !== deleted && !p.startsWith(deleted + "/");
	});
}

/** "폴더 2개, 파일 1개" */
export function scopeSummary(list: string[]): string {
	const files = list.filter((x) => /\.md$/i.test(x.trim())).length;
	const folders = list.filter((x) => x.trim() && !/\.md$/i.test(x.trim())).length;
	const parts = [];
	if (folders) parts.push(`폴더 ${folders}개`);
	if (files) parts.push(`파일 ${files}개`);
	return parts.length ? parts.join(", ") : "고른 곳 없음";
}

/** 그 노트가 적용할 곳 안인지: 고른 파일 그 자체이거나 고른 폴더 안(하위 포함) */
export function inScope(list: string[], path: string): boolean {
	return list.some((raw) => {
		const p = clean(raw);
		if (!p) return false;
		return path === p || path === p + ".md" || path.startsWith(p + "/");
	});
}

// ── 사진 줄 묶기 ─────────────────────────────────────────

/** 한 줄을 이루는 조각: 사진, 빈칸(공백), 그 밖의 글자 */
export type Token = "photo" | "space" | "text";

export interface Run {
	start: number; // 첫 줄 번호
	end: number; // 마지막 줄 번호 (포함)
	count: number; // 사진 수
}

/** 사진만 있는 줄인지 (공백은 상관없음). 사진 수, 아니면 0 */
export function photoCount(line: Token[]): number {
	let n = 0;
	for (const t of line) {
		if (t === "text") return 0;
		if (t === "photo") n++;
	}
	return n;
}

/**
 * 사진만 있는 줄이 이어진 구간. 빈 줄이 끼면 끊김(옵시디언이 문단을 나누므로 애초에 한 줄 목록에 안 들어옴).
 * 사진이 두 장 이상인 구간만
 */
export function photoRuns(lines: Token[][]): Run[] {
	const out: Run[] = [];
	let cur: Run | null = null;
	lines.forEach((line, i) => {
		const n = photoCount(line);
		if (n) {
			if (cur) {
				cur.end = i;
				cur.count += n;
			} else cur = { start: i, end: i, count: n };
			return;
		}
		if (cur) out.push(cur);
		cur = null;
	});
	if (cur) out.push(cur);
	return out.filter((r) => r.count >= 2);
}

/** 사진 덩어리: start줄 first번째 조각부터 end줄 last번째 조각까지. 글자 섞인 줄도 사진 부분만 */
export interface Group {
	start: number;
	first: number;
	end: number;
	last: number;
	count: number;
}

/**
 * 이어진 사진 덩어리 (1.2.0). 사진 사이에 빈칸과 줄바꿈만 있으면 한 덩어리이고, 글자나 빈 줄이 끼면 끊김.
 * 글자와 같은 줄에 쓴 사진도 그 부분만 덩어리가 됨 (글자 → 사진 덩어리 → 글자 차례로). 사진이 min장 이상인 것만
 */
export function photoGroups(lines: Token[][], min = 2): Group[] {
	const out: Group[] = [];
	let cur: Group | null = null;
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

// ── 콜라주 ────────────────────────────────────────────────

/** 보일 칸 수 → 줄마다 칸 수 (카톡처럼 두세 칸씩) */
const ROWS: Record<number, number[]> = {
	1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [2, 2, 3], 8: [2, 3, 3], 9: [3, 3, 3],
};

export interface Collage {
	rows: number[]; // 줄마다 칸 수
	shown: number; // 보이는 사진 수
	more: number; // 마지막 칸 위에 +n으로 보일 남은 수
}

export function collageLayout(total: number, max: number): Collage {
	const cap = Math.max(1, Math.min(9, max));
	const shown = Math.max(0, Math.min(total, cap));
	return { rows: shown ? ROWS[shown] : [], shown, more: total - shown };
}

/** 넘기기: 처음·끝에서 더 가지 않음 */
export function step(index: number, delta: number, total: number): number {
	return Math.max(0, Math.min(total - 1, index + delta));
}

/** "3 / 10" */
export const counter = (index: number, total: number) => `${index + 1} / ${total}`;

/** 링크 글자 → 볼트에서 찾을 경로 (|크기, #제목은 뗌) */
export function linkPath(src: string): string {
	return src.split(/[|#]/)[0].trim();
}

/** 사진 파일 이름(확장자 뺀 것). 화면에 이름을 보일 때 */
export function photoName(src: string): string {
	const p = linkPath(src);
	let name = p.replace(/[?#].*$/, "").replace(/^.*\//, "");
	try {
		name = decodeURIComponent(name);
	} catch {
		// 그대로
	}
	return name.replace(PHOTO_EXT, "") || p;
}

// ── 사진 넣기·가져오기 (1.2.0) ─────────────────────────────

/** 폴더 칸에 적은 값 정리 (앞뒤 / 빼기) */
export function cleanFolder(v: string): string {
	return v.trim().replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/+|\/+$/g, "");
}

/** 사진 고르기 창에 쓰는 파일 모양 (TFile의 일부) */
export interface PickPhoto { path: string; name: string; stat?: { ctime?: number; mtime?: number } }

const hiddenPath = (p: string) => p.split("/").some((x) => x.startsWith("."));
const photoTime = (f: PickPhoto) => Math.max(f.stat?.ctime ?? 0, f.stat?.mtime ?? 0);

/** 사진 고르기 창에 띄울 사진: 볼트의 그림 파일을 폴더(안쪽까지)·이름으로 좁혀 최근 것부터 */
export function photoChoices<T extends PickPhoto>(files: T[], folder: string, query: string): T[] {
	const q = query.trim().toLowerCase();
	const dir = cleanFolder(folder);
	return files
		.filter((f) => PHOTO_EXT.test(f.name) && !hiddenPath(f.path))
		.filter((f) => !dir || f.path.startsWith(dir + "/"))
		.filter((f) => !q || f.name.toLowerCase().includes(q))
		.sort((a, b) => photoTime(b) - photoTime(a) || a.path.localeCompare(b.path, "ko", { numeric: true }));
}

/** 그림이 든 폴더 목록 (그 위쪽 폴더도 넣어서 위쪽 폴더로 좁히면 안쪽까지 나옴) */
export function photoFolders(files: PickPhoto[]): string[] {
	const out = new Set<string>();
	for (const f of files) {
		if (!PHOTO_EXT.test(f.name) || hiddenPath(f.path)) continue;
		const parts = f.path.split("/").slice(0, -1);
		for (let i = 1; i <= parts.length; i++) out.add(parts.slice(0, i).join("/"));
	}
	return [...out].sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));
}

/** 고른 순서 목록에서 한 장 켜고 끄기: 없으면 끝에 붙이고, 있으면 빼서 뒤 번호가 당겨짐 */
export function togglePick(list: string[], path: string): string[] {
	return list.includes(path) ? list.filter((x) => x !== path) : [...list, path];
}

/** 기기에서 고른 파일의 그림 확장자 (그림이 아니면 "") */
export function imageExtOf(file: { name: string; type: string }): string {
	const ext = (/\.([a-z0-9]+)$/i.exec(file.name)?.[1] ?? file.type.replace(/^image\//, "").replace("jpeg", "jpg").replace("svg+xml", "svg")).toLowerCase();
	return PHOTO_EXT.test("." + ext) ? ext : "";
}

/** 파일 이름에 못 쓰는 글자 빼기 */
export function safeName(name: string, fallback: string): string {
	return name.replace(/[\\/:*?"<>|#^[\]]/g, "").trim() || fallback;
}

/** 파일 탐색기에서 그 폴더 줄(과 안쪽)만 가리는 CSS. 폴더는 볼트에 그대로 있음 */
export function explorerHideCss(folder: string): string {
	const p = folder.replace(/["\\\n]/g, "");
	return `.nav-folder:has(> .nav-folder-title[data-path="${p}"]) { display: none; }\n.nav-folder-title[data-path="${p}"] { display: none; }`;
}

/** 키메라 카톡 노트에서 "이름: "만 적은 줄 (그 뒤에 바로 이어 쓰면 그 사람의 사진 메시지) */
const NAME_ONLY = /^[^\s:][^:]{0,59}:\s?$/;

/**
 * 커서 앞 글자(before)를 보고 사진 줄들 앞에 붙일 것. 줄 중간이면 줄을 바꿈.
 * 키메라 카톡 노트에서 "이름: "까지만 적었으면 그 줄에 바로 이어 써서 그 사람의 사진 메시지가 되게
 */
export function insertPrefix(before: string, chat: boolean): string {
	if (!before.trim()) return "";
	if (chat && NAME_ONLY.test(before)) return before.endsWith(" ") ? "" : " ";
	return "\n";
}

// ── 편집 화면(라이브 프리뷰): 글에서 바로 찾기 ─────────────────

/** 글 속 사진 링크 하나: 그 자리와 링크 경로 */
interface TextTok {
	type: Token;
	from: number;
	to: number;
	link?: string;
}

/** 편집 화면에서 바꿀 사진 덩어리: 글 위치와 사진 링크들. block이면 줄 전체 */
export interface TextGroup {
	from: number;
	to: number;
	links: string[];
	block: boolean;
}

const EMBED = /!\[\[([^\]|#^]+)[^\]]*\]\]|!\[[^\]\n]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)|`+[^`\n]*`+/g;

/** 한 줄을 사진·빈칸·글자 조각으로 (off: 줄 시작 위치) */
export function lineTokens(line: string, off = 0): TextTok[] {
	const out: TextTok[] = [];
	const rest = (from: number, to: number) => {
		const s = line.slice(from, to);
		let i = 0;
		for (const m of s.matchAll(/\S+/g)) {
			if (m.index! > i) out.push({ type: "space", from: off + from + i, to: off + from + m.index! });
			out.push({ type: "text", from: off + from + m.index!, to: off + from + m.index! + m[0].length });
			i = m.index! + m[0].length;
		}
		if (i < s.length) out.push({ type: "space", from: off + from + i, to: off + to });
	};
	let last = 0;
	for (const m of line.matchAll(EMBED)) {
		const at = m.index!;
		rest(last, at);
		const link = m[1] ?? m[2];
		const path = link ? linkPath(link).trim() : "";
		const photo = !!path && PHOTO_EXT.test(path);
		out.push({ type: photo ? "photo" : "text", from: off + at, to: off + at + m[0].length, link: photo ? path : undefined });
		last = at + m[0].length;
	}
	rest(last, line.length);
	return out;
}

/** 문단이 아닌 줄 (제목·인용·목록·표·들여쓴 코드): 사진 덩어리를 끊음 */
const NOT_PARA = /^(?: {0,3}(?:#{1,6}\s|>|\||[-*+]\s|\d+[.)]\s)|\t| {4})/;

/**
 * 편집 화면에서 콜라주로 바꿀 곳 (읽기 모드 일반 노트와 같은 규칙: 이어진 사진 두 장 이상, 글자와 같은 줄이면 사진 부분만).
 * 앞머리(---)·코드 블록(``` ~~~)·문단이 아닌 줄은 건너뜀
 */
export function textGroups(text: string, min = 2): TextGroup[] {
	const out: TextGroup[] = [];
	// 사진 링크가 없는 줄은 어차피 덩어리를 끊으므로, 링크가 있는 줄만 골라 붙어 있는 줄끼리 봄 (긴 노트에서도 빠르게)
	let lines: string[] = [];
	let starts: number[] = [];
	let next = -1; // 모으던 줄 바로 다음 줄의 시작 위치
	const flush = () => {
		if (lines.length) out.push(...groupLines(lines, starts, min));
		lines = [];
		starts = [];
	};
	let fence = "";
	const mark = /!\[|`{3}|~{3}/g;
	if (/^---(?:\n|$)/.test(text)) {
		const end = /\n(?:---|\.\.\.)[^\S\n]*(?=\n|$)/.exec(text);
		if (!end) return out;
		mark.lastIndex = end.index + end[0].length;
	}
	for (let m = mark.exec(text); m; m = mark.exec(text)) {
		const from = text.lastIndexOf("\n", m.index) + 1;
		const nl = text.indexOf("\n", m.index);
		const to = nl < 0 ? text.length : nl;
		const line = text.slice(from, to);
		mark.lastIndex = to;
		const fm = /^ {0,3}(`{3,}|~{3,})/.exec(line);
		if (fence) {
			if (fm && fm[1][0] === fence[0] && fm[1].length >= fence.length && !line.trim().slice(fm[1].length).trim()) fence = "";
		} else if (fm) fence = fm[1];
		else if (line.includes("![") && !NOT_PARA.test(line)) {
			if (from !== next) flush();
			lines.push(line);
			starts.push(from);
			next = to + 1;
		}
	}
	flush();
	return out;
}

/** 붙어 있는 줄들에서 사진 덩어리 찾기 (starts: 줄마다 글 전체에서의 시작 위치) */
function groupLines(lines: string[], starts: number[], min: number): TextGroup[] {
	const toks = lines.map((line, i) => lineTokens(line, starts[i]));
	const groups = photoGroups(toks.map((r) => r.map((t) => t.type)), min);
	return groups.map((g) => {
		const links: string[] = [];
		for (let i = g.start; i <= g.end; i++) {
			const lo = i === g.start ? g.first : 0;
			const hi = i === g.end ? g.last : toks[i].length - 1;
			for (const t of toks[i].slice(lo, hi + 1)) if (t.link) links.push(t.link);
		}
		const whole = (i: number) => !toks[i].some((t) => t.type === "text");
		const block = whole(g.start) && whole(g.end);
		return block
			? { from: starts[g.start], to: starts[g.end] + lines[g.end].length, links, block }
			: { from: toks[g.start][g.first].from, to: toks[g.end][g.last].to, links, block };
	});
}
