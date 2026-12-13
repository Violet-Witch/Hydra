// 히드라: 화면과 상관없는 순수 함수만 (설정 읽기, 적용할 곳, 사진 줄 묶기, 콜라주 칸 나누기)

/** 사진으로 보는 확장자 (미믹과 같음) */
export const PHOTO_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;

export type View = "collage" | "single";
export type Target = "chimaera" | "mimic" | "files";

export const TARGETS: { id: Target; label: string; desc: string }[] = [
	{ id: "chimaera", label: "키메라", desc: "키메라 카톡 노트의 말풍선 안에서 이어 쓴 사진" },
	{ id: "mimic", label: "미믹", desc: "미믹 블록(카톡·에타·디씨·트위터·사과의 메모장) 안에서 이어 쓴 사진" },
	{ id: "files", label: "일반 노트", desc: "적용할 곳으로 고른 폴더·노트에서 이어 쓴 사진" },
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
