import {
	App, MarkdownPostProcessorContext, MarkdownView, Modal, Plugin, PluginSettingTab, Setting, TAbstractFile, TFile, TFolder, addIcon, getLinkpath, normalizePath,
} from "obsidian";
import { Photo, TOUCH, Viewer, guard, renderPhotos } from "./carousel";
import { GUIDE_NAME, guideText } from "./guide";
import {
	ALIGNS, COLLAGE_MAX, PHOTO_EXT, WIDTHS, Settings, TARGETS, Target, Token, VIEWS, View, inScope, linkPath, loadSettings, photoName, photoRuns, scopeSummary, toggleScope, renameInScope, dropFromScope,
} from "./photos";

// 리본 아이콘: 몸통 하나에 목 셋, 머리 셋 (24칸 그림을 100칸으로 키움)
export const ICON_ID = "hydra-heads";
export const ICON_SVG = `<g transform="scale(4.1667)" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(0 -1)"><path d="M5 21c.5-1.8 3.3-2.9 7-2.9s6.5 1.1 7 2.9z"/><path d="M9.3 18.3C8.8 16.6 7.9 15.4 6.6 14.5"/><path d="M12 18.1v-6"/><path d="M14.7 18.3c.5-1.7 1.4-2.9 2.7-3.8"/><path d="M7.27 11.91A.93 .93 0 0 1 6.45 13.36A1.04 1.04 0 0 1 4.8 14.21A.95 .95 0 0 1 3.12 14.01A.91 .91 0 0 1 1.83 13A1.04 1.04 0 0 1 1.25 11.23A1.23 1.23 0 0 1 2.03 9.16A1.18 1.18 0 0 1 3.91 8.17A1.17 1.17 0 0 1 5.96 8.64A.97 .97 0 0 1 7.09 9.97A1.09 1.09 0 0 1 7.27 11.91ZM2.58 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0ZM4.78 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0Z" fill="currentColor" fill-rule="evenodd" stroke="none"/><path d="M14.95 8.38A1.14 1.14 0 0 1 13.79 10.07A1.14 1.14 0 0 1 11.82 10.64A1.2 1.2 0 0 1 9.85 9.77A.96 .96 0 0 1 9.02 8.27A.97 .97 0 0 1 9.14 6.53A.94 .94 0 0 1 10.15 5.17A.97 .97 0 0 1 11.78 4.56A1.16 1.16 0 0 1 13.78 5.12A.94 .94 0 0 1 14.82 6.44A1.08 1.08 0 0 1 14.95 8.38ZM10.28 7.85a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0ZM12.48 7.85a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0Z" fill="currentColor" fill-rule="evenodd" stroke="none"/><path d="M21.45 13.7A.93 .93 0 0 1 19.87 14.25A.89 .89 0 0 1 18.31 13.92A1.24 1.24 0 0 1 16.83 12.23A.95 .95 0 0 1 16.72 10.53A.92 .92 0 0 1 17.52 9.07A1.12 1.12 0 0 1 19.32 8.17A1.01 1.01 0 0 1 21.11 8.49A1.2 1.2 0 0 1 22.55 10.12A.97 .97 0 0 1 22.68 11.85A1.23 1.23 0 0 1 21.45 13.7ZM17.98 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0ZM20.18 11.45a.62 .62 0 1 0 1.24 0a.62 .62 0 1 0 -1.24 0Z" fill="currentColor" fill-rule="evenodd" stroke="none"/></g></g>`;

/** 처리한 곳에 붙이는 표시 (같은 곳을 두 번 바꾸지 않게) */
const DONE = "data-hydra";

/** 한 줄: 살펴볼 노드들, 바꿀 때 지울 노드들, 줄 끝의 <br> */
interface Line {
	nodes: Node[];
	own: Node[];
	br: Element | null;
}

const isEl = (n: Node): n is HTMLElement => n.nodeType === 1;

/** 사진 노드인지: 옵시디언 사진 임베드(![[사진.png]]) 또는 마크다운 그림(![](사진.png)) */
export function isPhotoNode(n: Node): boolean {
	if (!isEl(n)) return false;
	if (n.tagName === "IMG") return true;
	if (n.classList.contains("internal-embed")) {
		const src = n.getAttribute("src") ?? "";
		return n.classList.contains("image-embed") || PHOTO_EXT.test(linkPath(src));
	}
	return false;
}

export function tokenOf(n: Node): Token {
	if (n.nodeType === 3) return (n.textContent ?? "").trim() ? "text" : "space";
	if (!isEl(n)) return "space";
	if (isPhotoNode(n)) return "photo";
	if (!(n.textContent ?? "").trim() && !n.querySelector("img, .internal-embed")) return "space";
	return "text";
}

/** 옵시디언이 그린 문단을 <br>마다 줄로 나눔 */
export function paragraphLines(p: HTMLElement): Line[] {
	const out: Line[] = [];
	let cur: Line = { nodes: [], own: [], br: null };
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

/** 키메라 말풍선: 줄마다 span.chimaera-line, 그 사이 <br> */
export function bubbleLines(bubble: HTMLElement): Line[] {
	const out: Line[] = [];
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

const remove = (n: Node | null | undefined) => n?.parentNode?.removeChild(n);

export default class Hydra extends Plugin {
	settings!: Settings;
	private observer: MutationObserver | null = null;
	private queue = new Set<HTMLElement>();
	private flushing = false;

	async onload() {
		this.settings = loadSettings(await this.loadData());
		this.addSettingTab(new HydraSettingTab(this.app, this));
		addIcon(ICON_ID, ICON_SVG);
		this.addRibbonIcon(ICON_ID, "히드라", () => this.openSettings());
		this.addCommand({ id: "make-guide", name: "사용법 노트 만들기", callback: () => void this.makeGuide() });

		// 일반 노트로 볼 곳: 이름이 바뀌면 따라가고, 지우면 뺌 (1.1.3)
		const vault: any = this.app.vault;
		if (typeof vault.on === "function") {
			this.registerEvent(vault.on("rename", (f: TAbstractFile, old: string) => {
				const next = renameInScope(this.settings.fileScope, old, f.path);
				if (next.some((x, i) => x !== this.settings.fileScope[i])) { this.settings.fileScope = next; void this.saveSettings(); }
			}));
			this.registerEvent(vault.on("delete", (f: TAbstractFile) => {
				const next = dropFromScope(this.settings.fileScope, f.path);
				if (next.length !== this.settings.fileScope.length) { this.settings.fileScope = next; void this.saveSettings(); }
			}));
		}

		// 일반 노트: 읽기 모드 문단마다. 다른 플러그인이 다 그린 뒤에 돌도록 늦게
		this.registerMarkdownPostProcessor((el, ctx) => this.fileSection(el, ctx), 100);

		// 키메라 말풍선·미믹 블록: 그 플러그인이 그린 것이 화면에 붙으면 찾아서 바꿈 (그리는 순서와 상관없이)
		if (typeof MutationObserver !== "undefined" && typeof document !== "undefined" && document.body) {
			this.observer = new MutationObserver((records) => {
				for (const r of records) for (const n of Array.from(r.addedNodes)) if (isEl(n)) this.queue.add(n);
				if (this.queue.size) this.schedule();
			});
			this.observer.observe(document.body, { childList: true, subtree: true });
			this.register(() => this.observer?.disconnect());
			const ws: any = this.app.workspace;
			if (ws.onLayoutReady) ws.onLayoutReady(() => this.scan(document.body));
		}
	}

	onunload() {
		this.observer?.disconnect();
		this.rerender();
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.rerender();
	}

	openSettings() {
		const setting = (this.app as any).setting;
		setting?.open();
		setting?.openTabById(this.manifest?.id ?? "hydra");
	}

	/** 예시가 든 사용법 노트를 볼트 맨 위에 만들고 엶 (같은 이름이 있으면 번호) */
	async makeGuide(): Promise<string> {
		let path = `${GUIDE_NAME}.md`;
		for (let n = 2; this.app.vault.getAbstractFileByPath(path); n++) path = `${GUIDE_NAME} ${n}.md`;
		await this.app.vault.create(path, guideText());
		const file = this.app.vault.getAbstractFileByPath(path);
		const leaf: any = (this.app.workspace as any).getLeaf?.(true);
		if (leaf && file instanceof TFile) await leaf.openFile(file, { state: { mode: "preview" } });
		(this.app as any).setting?.close?.();
		return path;
	}

	/** 열린 읽기 화면을 다시 그림 (설정이 바뀌었을 때) */
	rerender() {
		for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
			const v = leaf.view;
			if (v instanceof MarkdownView) v.previewMode?.rerender(true);
		}
	}

	// ── 찾기 ─────────────────────────────────────────────

	private schedule() {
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
	scan(root: HTMLElement) {
		const t = this.settings.targets;
		const all = (sel: string) => [...(root.matches?.(sel) ? [root] : []), ...Array.from(root.querySelectorAll<HTMLElement>(sel))];
		if (t.mimic.on) for (const box of all(`.mimic-photos:not([${DONE}])`)) this.mimicPhotos(box);
		if (t.chimaera.on) {
			for (const b of all(`.chimaera-bubble:not([${DONE}])`)) {
				if (b.closest(".chimaera-chat.is-example")) continue;
				this.chimaeraBubble(b);
			}
		}
	}

	/** 미믹이 그린 사진 덩어리: 사진이 두 장 이상이면 그 자리에서 콜라주·한 장씩으로 */
	mimicPhotos(box: HTMLElement) {
		box.setAttribute(DONE, "");
		const photos: Photo[] = [];
		for (const c of Array.from(box.children) as HTMLElement[]) {
			if (c.tagName === "IMG") photos.push({ url: c.getAttribute("src"), name: photoName(c.getAttribute("data-link") ?? c.getAttribute("src") ?? "") });
			else if (c.classList.contains("mimic-photo")) photos.push({ url: null, name: photoName(c.textContent ?? "") });
		}
		if (photos.length < 2) return;
		while (box.firstChild) box.removeChild(box.firstChild);
		box.appendChild(this.render(photos, "mimic"));
		box.classList.add("has-hydra");
	}

	/** 키메라 말풍선 안에서 사진만 있는 줄이 이어지면 묶음 */
	chimaeraBubble(bubble: HTMLElement) {
		bubble.setAttribute(DONE, "");
		const lines = bubbleLines(bubble);
		if (!this.replaceRuns(lines, this.sourceOf(bubble), "chimaera")) return;
		// 사진만 남은 말풍선은 말풍선 바탕 없이 (카톡처럼)
		const rest = Array.from(bubble.childNodes).filter((n) => !(isEl(n) && (n.classList.contains("hydra") || n.tagName === "BR")));
		if (rest.every((n) => tokenOf(n) === "space")) bubble.classList.add("is-hydra-only");
		// 말풍선 손가락 누름은 키메라의 길게 누르기 메뉴가 받은 다음 여기서 멈춤 (두 번 눌러 편집 화면으로 안 넘어가게).
		// 글 속 링크는 click으로 열리므로 click은 그대로 둠
		guard(bubble, ["dblclick", ...TOUCH]);
		bubble.closest(".chimaera-msg")?.classList.add("has-hydra");
	}

	/** 일반 노트: 적용할 곳 안 노트의 문단에서 사진만 있는 줄이 이어지면 묶음 */
	fileSection(el: HTMLElement, ctx: MarkdownPostProcessorContext) {
		const t = this.settings.targets.files;
		if (!t.on || !inScope(this.settings.fileScope, ctx.sourcePath)) return;
		// 키메라 카톡 노트는 키메라 쪽 설정을 따름
		const fm: any = ctx.frontmatter;
		if (fm && (typeof fm["chimaera-count"] === "number" || Array.isArray(fm["chimaera-days"]))) return;
		const ps = [...(el.tagName === "P" ? [el] : []), ...Array.from(el.querySelectorAll<HTMLElement>("p"))];
		for (const p of ps) {
			if (p.hasAttribute(DONE) || p.closest(".mimic, .chimaera-chat, .hydra")) continue;
			p.setAttribute(DONE, "");
			this.replaceRuns(paragraphLines(p), ctx.sourcePath, "files");
		}
	}

	/** 줄 목록에서 사진만 있는 줄이 이어진 곳(두 장 이상)을 화면 하나로 바꿈. 바꾼 곳 수 */
	replaceRuns(lines: Line[], sourcePath: string, target: Target): number {
		const runs = photoRuns(lines.map((l) => l.nodes.map(tokenOf)));
		// 뒤에서부터 바꿔야 앞 줄 번호가 안 흔들림
		for (const r of [...runs].reverse()) {
			const photos: Photo[] = [];
			for (let i = r.start; i <= r.end; i++) for (const n of lines[i].nodes) if (isPhotoNode(n)) photos.push(this.photoOf(n as HTMLElement, sourcePath));
			const first = lines[r.start].own[0];
			if (!first?.parentNode) continue;
			first.parentNode.insertBefore(this.render(photos, target), first);
			for (let i = r.start; i <= r.end; i++) {
				for (const n of lines[i].own) remove(n);
				remove(lines[i].br);
			}
			// 사진 화면은 한 덩어리라 바로 앞 줄바꿈도 필요 없음
			if (r.start > 0) remove(lines[r.start - 1].br);
		}
		return runs.length;
	}

	/** 사진 노드 → 그림 주소와 이름 */
	photoOf(n: HTMLElement, sourcePath: string): Photo {
		if (n.tagName === "IMG") {
			const src = n.getAttribute("src") ?? "";
			return { url: src || null, name: photoName(n.getAttribute("alt") || src) };
		}
		const src = n.getAttribute("src") ?? "";
		const file = this.app.metadataCache.getFirstLinkpathDest(getLinkpath(linkPath(src)), sourcePath);
		if (file instanceof TFile) return { url: this.app.vault.getResourcePath(file), name: file.basename };
		// 볼트에서 못 찾았어도 옵시디언이 이미 그림을 넣어 뒀으면 그걸 씀
		const img = n.querySelector("img");
		return { url: img?.getAttribute("src") || null, name: photoName(src) };
	}

	/** 그 노드가 들어 있는 노트 경로 (못 찾으면 "") */
	sourceOf(node: HTMLElement): string {
		for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
			const v = leaf.view;
			if (v instanceof MarkdownView && v.containerEl.contains(node)) return v.file?.path ?? "";
		}
		return "";
	}

	render(photos: Photo[], target: Target): HTMLElement {
		const view = this.settings.targets[target].view;
		const box = renderPhotos(photos, view, this.settings.collageMax, (i) => new Viewer(this.app, photos, i).open(), target !== "chimaera");
		box.classList.add(`is-${target}`);
		if (target === "files") {
			box.setAttribute("data-align", this.settings.align);
			box.setAttribute("data-width", this.settings.width);
		}
		return box;
	}
}

// ── 설정 화면 ────────────────────────────────────────────

class HydraSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: Hydra) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		const pl = this.plugin;
		const s = pl.settings;
		const top = containerEl.scrollTop;
		containerEl.empty();
		containerEl.addClass("hydra-settings");
		containerEl.createEl("p", {
			cls: "setting-item-description",
			text: "사진 링크만 쓴 줄이 이어져 사진이 두 장 이상 되면 콜라주나 한 장씩 보기로 바꿉니다. 사진을 누르면 크게 볼 수 있습니다. 자세한 설명은 사용법 노트에 있습니다.",
		});

		for (const { id, label, desc } of TARGETS) {
			const t = s.targets[id];
			new Setting(containerEl).setName(label).setHeading();
			new Setting(containerEl)
				.setName("사용")
				.setDesc(desc)
				.addToggle((tg) => tg.setValue(t.on).onChange(async (v) => {
					t.on = v;
					await pl.saveSettings();
				}));
			new Setting(containerEl)
				.setName("보기 방식")
				.setDesc("콜라주는 여러 장을 한꺼번에, 한 장씩은 아래 숫자를 보며 넘겨 봅니다.")
				.addDropdown((d) => {
					for (const v of VIEWS) d.addOption(v.id, v.label);
					d.setValue(t.view).onChange(async (v) => {
						t.view = v as View;
						await pl.saveSettings();
					});
				});
			if (id === "files") {
				new Setting(containerEl)
					.setName("적용할 곳")
					.setDesc(scopeSummary(s.fileScope))
					.addButton((b) => b.setButtonText("고르기").onClick(() => new ScopeModal(this.app, pl, () => this.display()).open()));
			}
		}

		new Setting(containerEl).setName("콜라주").setHeading();
		new Setting(containerEl)
			.setName("보일 칸 수")
			.setDesc("사진이 이보다 많으면 마지막 칸 위에 남은 장 수를 보입니다.")
			.addDropdown((d) => {
				for (const n of COLLAGE_MAX) d.addOption(String(n), `${n}칸`);
				d.setValue(String(s.collageMax)).onChange(async (v) => {
					s.collageMax = Number(v);
					await pl.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName("정렬")
			.setDesc("일반 노트에서 사진 묶음을 놓을 자리입니다. 콜라주와 한 장씩 보기에 같이 적용됩니다. 말풍선 안 사진은 말풍선을 따릅니다.")
			.addDropdown((d) => {
				for (const a of ALIGNS) d.addOption(a.id, a.label);
				d.setValue(s.align).onChange(async (v) => {
					s.align = v as typeof s.align;
					await pl.saveSettings();
				});
			});
		new Setting(containerEl)
			.setName("너비")
			.setDesc("일반 노트에서 사진 묶음의 너비입니다. 보통은 420px입니다.")
			.addDropdown((d) => {
				for (const w of WIDTHS) d.addOption(w.id, w.label);
				d.setValue(s.width).onChange(async (v) => {
					s.width = v as typeof s.width;
					await pl.saveSettings();
				});
			});

		new Setting(containerEl).setName("사용법").setHeading();
		new Setting(containerEl)
			.setName("사용법 노트 만들기")
			.setDesc("쓰는 법과 설정 설명이 든 노트를 만들고 엽니다.")
			.addButton((b) => b.setButtonText("만들기").onClick(() => void pl.makeGuide()));
		containerEl.scrollTop = top;
	}
}

/** 일반 노트로 볼 폴더·노트를 트리에서 체크박스로 고름 (미믹 사과의 메모장과 같은 창) */
class ScopeModal extends Modal {
	private open_ = new Set<string>();
	private query = "";
	private listEl!: HTMLElement;

	constructor(app: App, private plugin: Hydra, private after: () => void) {
		super(app);
	}

	onOpen() {
		this.titleEl.setText("적용할 곳");
		this.modalEl.addClass("hydra-scope-modal");
		const search = this.contentEl.createEl("input", { type: "search", cls: "hydra-scope-search", attr: { placeholder: "폴더·노트 이름 찾기" } }) as HTMLInputElement;
		search.addEventListener("input", () => {
			this.query = search.value.trim().toLowerCase();
			this.render();
		});
		this.listEl = this.contentEl.createDiv({ cls: "hydra-scope-list" });
		// 이미 고른 것의 위쪽 폴더는 펼쳐 둠
		for (const p of this.plugin.settings.fileScope) {
			const parts = p.replace(/\/$/, "").split("/");
			for (let i = 1; i < parts.length; i++) this.open_.add(parts.slice(0, i).join("/"));
		}
		this.render();
	}

	private kids(f: TFolder): TAbstractFile[] {
		return f.children
			.filter((c) => !c.name.startsWith(".") && (c instanceof TFolder || (c instanceof TFile && c.extension === "md")))
			.sort((a, b) => Number(b instanceof TFolder) - Number(a instanceof TFolder) || a.name.localeCompare(b.name, "ko", { numeric: true }));
	}

	private chosen(path: string) {
		return this.plugin.settings.fileScope.some((x) => normalizePath(x) === path);
	}

	private async set(path: string, on: boolean) {
		const s = this.plugin.settings;
		s.fileScope = toggleScope(s.fileScope, path, on);
		await this.plugin.saveSettings();
		this.render();
	}

	private render() {
		this.listEl.empty();
		if (this.query) {
			const hits = this.app.vault.getAllLoadedFiles()
				.filter((f) => f.path !== "/" && !f.path.split("/").some((x) => x.startsWith(".")))
				.filter((f) => f instanceof TFolder || (f instanceof TFile && f.extension === "md"))
				.filter((f) => f.name.toLowerCase().includes(this.query))
				.sort((a, b) => a.path.localeCompare(b.path, "ko", { numeric: true }));
			if (!hits.length) this.listEl.createDiv({ cls: "hydra-scope-empty", text: "찾는 폴더·노트가 없습니다." });
			for (const f of hits) this.row(f, 0, true);
			return;
		}
		const top = this.kids(this.app.vault.getRoot());
		if (!top.length) this.listEl.createDiv({ cls: "hydra-scope-empty", text: "볼트가 비어 있습니다." });
		for (const f of top) this.branch(f, 0);
	}

	private branch(f: TAbstractFile, depth: number) {
		this.row(f, depth, false);
		if (f instanceof TFolder && this.open_.has(f.path)) for (const c of this.kids(f)) this.branch(c, depth + 1);
	}

	private row(f: TAbstractFile, depth: number, flat: boolean) {
		const row = this.listEl.createDiv({ cls: "hydra-scope-row" });
		row.style.paddingLeft = `${depth * 18 + 4}px`;
		const arrow = row.createSpan({ cls: "hydra-scope-arrow" });
		if (f instanceof TFolder && !flat && this.kids(f).length) {
			const open = this.open_.has(f.path);
			arrow.setText(open ? "▾" : "▸");
			arrow.onclick = () => {
				if (open) this.open_.delete(f.path);
				else this.open_.add(f.path);
				this.render();
			};
		}
		const label = row.createEl("label", { cls: "hydra-check" });
		const cb = label.createEl("input", { type: "checkbox" }) as HTMLInputElement;
		// 위쪽 폴더를 골랐으면 안쪽은 따라 켜짐 (따로 끌 수는 없음)
		const parts = f.path.split("/");
		const byParent = parts.slice(0, -1).some((_, i) => this.chosen(parts.slice(0, i + 1).join("/")));
		cb.checked = byParent || this.chosen(f.path);
		cb.disabled = byParent;
		cb.onchange = () => this.set(f.path, cb.checked);
		label.createSpan({ text: (f instanceof TFolder ? "📁 " : "") + (flat ? f.path : f.name.replace(/\.md$/, "")) });
	}

	onClose() {
		this.contentEl.empty();
		this.after();
	}
}
