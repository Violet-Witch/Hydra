// 히드라: 사진 묶음 → 콜라주·한 장씩 보기, 누르면 크게 보는 창
import { App, Modal } from "obsidian";
import { View, collageLayout, counter, step } from "./photos";

export interface Photo {
	url: string | null; // 못 찾은 사진은 null
	name: string; // 못 찾았을 때 보일 이름
}

function el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement | null, tag: K, cls = "", text?: string): HTMLElementTagNameMap[K] {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	if (text !== undefined) e.textContent = text;
	parent?.appendChild(e);
	return e;
}

/** 사진 한 장 (못 찾았으면 이름을 적은 흐린 상자) */
function picture(parent: HTMLElement, p: Photo, cls: string): HTMLElement {
	if (p.url) {
		const img = el(parent, "img", cls);
		img.src = p.url;
		img.alt = p.name;
		img.draggable = false;
		return img;
	}
	const box = el(parent, "div", `${cls} is-missing`);
	el(box, "span", "hydra-missing-text", "사진을 찾을 수 없습니다");
	el(box, "span", "hydra-missing-name", p.name);
	return box;
}

/** 좌우로 밀면 넘김, 그냥 누르면 tap. 밀었을 때는 tap을 안 부름 */
function swipe(target: HTMLElement, move: (delta: number) => void, tap?: () => void) {
	let x = 0;
	let y = 0;
	let down = false;
	target.addEventListener("pointerdown", (e) => {
		down = true;
		x = e.clientX;
		y = e.clientY;
	});
	target.addEventListener("pointerup", (e) => {
		if (!down) return;
		down = false;
		const dx = e.clientX - x;
		const dy = e.clientY - y;
		if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
		else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) tap?.();
	});
	target.addEventListener("pointercancel", () => (down = false));
}

/** 화살표 단추 (글자 대신 선 그림) */
function arrow(parent: HTMLElement, cls: string, dir: "prev" | "next", label: string): HTMLButtonElement {
	const b = el(parent, "button", `hydra-arrow ${cls} is-${dir}`);
	b.setAttribute("aria-label", label);
	b.type = "button";
	b.innerHTML = dir === "prev"
		? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
		: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
	return b;
}

/** 콜라주: 두세 칸씩 줄을 지어 보임. 사진이 많으면 마지막 칸 위에 +n */
export function renderCollage(photos: Photo[], max: number, open: (i: number) => void): HTMLElement {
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
			cell.setAttribute("aria-label", `${counter(at, photos.length)} 크게 보기`);
			picture(cell, photos[at], "hydra-thumb");
			const last = at === rows.reduce((a, b) => a + b, 0) - 1;
			if (last && more > 0) el(cell, "span", "hydra-more", `+${more}`);
			cell.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				open(at);
			});
		}
	}
	return root;
}

/** 한 장씩: 사진 한 장 + 아래에 ‹ 1 / 10 ›. 밀거나 화살표로 넘기고, 누르면 크게 */
export function renderSingle(photos: Photo[], open: (i: number) => void): HTMLElement {
	const root = el(null, "div", "hydra hydra-single");
	const stage = el(root, "div", "hydra-stage");
	const nav = el(root, "div", "hydra-nav");
	const prev = arrow(nav, "hydra-nav-arrow", "prev", "이전 사진");
	const count = el(nav, "span", "hydra-count");
	const next = arrow(nav, "hydra-nav-arrow", "next", "다음 사진");
	let index = 0;
	const show = () => {
		while (stage.firstChild) stage.removeChild(stage.firstChild);
		picture(stage, photos[index], "hydra-photo");
		count.textContent = counter(index, photos.length);
		prev.disabled = index === 0;
		next.disabled = index === photos.length - 1;
	};
	const go = (d: number) => {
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

export function renderPhotos(photos: Photo[], view: View, max: number, open: (i: number) => void): HTMLElement {
	const root = view === "single" ? renderSingle(photos, open) : renderCollage(photos, max, open);
	root.setAttribute("data-count", String(photos.length));
	// 노트 안 링크처럼 눌려서 다른 곳이 열리지 않게
	root.addEventListener("click", (e) => e.stopPropagation());
	return root;
}

/** 크게 보는 창: 어두운 바탕에 한 장씩. 화살표·방향키·밀기로 넘기고 Esc나 바깥을 눌러 닫음 */
export class Viewer extends Modal {
	private index: number;
	private stage!: HTMLElement;
	private count!: HTMLElement;
	private prev!: HTMLButtonElement;
	private next!: HTMLButtonElement;

	constructor(app: App, private photos: Photo[], index: number) {
		super(app);
		this.index = step(index, 0, photos.length);
	}

	onOpen() {
		this.containerEl.addClass("hydra-viewer-container");
		this.modalEl.addClass("hydra-viewer");
		const body = this.contentEl;
		body.empty();
		this.stage = el(body, "div", "hydra-viewer-stage");
		this.prev = arrow(body, "hydra-viewer-arrow", "prev", "이전 사진");
		this.next = arrow(body, "hydra-viewer-arrow", "next", "다음 사진");
		this.count = el(body, "div", "hydra-viewer-count");
		this.prev.addEventListener("click", () => this.go(-1));
		this.next.addEventListener("click", () => this.go(1));
		// 사진 바깥 빈 곳을 누르면 닫음
		this.stage.addEventListener("click", (e) => {
			if (e.target === this.stage) this.close();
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

	private go(d: number) {
		const to = step(this.index, d, this.photos.length);
		if (to === this.index) return;
		this.index = to;
		this.show();
	}

	private show() {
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
}
