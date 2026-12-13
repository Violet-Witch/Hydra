import { StateField } from "@codemirror/state";
// 테스트용 가짜 obsidian 모듈 (진짜 화면 없이 linkedom 문서 위에서 봄)
export class TAbstractFile {
	constructor(public path: string) {}
	get name() { return this.path.replace(/^.*\//, ""); }
}
export class TFile extends TAbstractFile {
	get extension() { return this.name.includes(".") ? this.name.replace(/^.*\./, "") : ""; }
	get basename() { return this.name.replace(/\.[^.]+$/, ""); }
	constructor(path: string, public data = "") { super(path); }
}
export class TFolder extends TAbstractFile {
	children: TAbstractFile[] = [];
}
export class Plugin {
	data: any = null;
	postProcessors: any[] = [];
	commands: any[] = [];
	ribbon: any[] = [];
	manifest = { id: "hydra" };
	cleanups: any[] = [];
	constructor(public app: any) {}
	async loadData() { return this.data; }
	async saveData(d: any) { this.data = JSON.parse(JSON.stringify(d)); }
	addSettingTab(t: any) { (this as any).tab = t; }
	registerMarkdownPostProcessor(fn: any) { this.postProcessors.push(fn); }
	addCommand(c: any) { this.commands.push(c); }
	addRibbonIcon(icon: string, title: string, cb: any) { this.ribbon.push({ icon, title, cb }); }
	register(fn: any) { this.cleanups.push(fn); }
	registerEvent(_e: any) {}
	extensions: any[] = [];
	registerEditorExtension(e: any) { this.extensions.push(e); }
}
export const editorInfoField = StateField.define<any>({ create: () => null, update: (v) => v });
export const editorLivePreviewField = StateField.define<boolean>({ create: () => false, update: (v) => v });
export const icons: Record<string, string> = {};
export function addIcon(id: string, svg: string) { icons[id] = svg; }
export function getLinkpath(t: string) { return t.split("#")[0]; }
export function normalizePath(p: string) { return p.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "") || "/"; }

/** 설정 화면 흉내: 그려진 이름·설명·값만 적어 둠 */
export class FakeEl {
	children: FakeEl[] = [];
	text = "";
	cls = "";
	scrollTop = 0;
	constructor(public tag = "div") {}
	empty() { this.children = []; }
	createEl(tag: string, o: any = {}) { const e = new FakeEl(tag); e.text = o.text ?? ""; e.cls = o.cls ?? ""; this.children.push(e); return e; }
	createDiv(o: any = {}) { return this.createEl("div", o); }
	addClass(c: string) { this.cls += " " + c; }
}
export class PluginSettingTab { containerEl = new FakeEl(); constructor(public app: any, public plugin: any) {} }
export const drawn: any[] = [];
const comp = (row: any, kind: string) => {
	const c: any = { kind, options: [] as [string, string][], value: undefined, change: null, click: null };
	const self: any = new Proxy(c, { get: (t, k) => {
		if (k in t) return t[k];
		if (k === "addOption") return (v: string, l: string) => { t.options.push([v, l]); return self; };
		if (k === "setValue") return (v: any) => { t.value = v; return self; };
		if (k === "onChange") return (f: any) => { t.change = f; return self; };
		if (k === "onClick") return (f: any) => { t.click = f; return self; };
		if (k === "setButtonText") return (v: string) => { t.text = v; return self; };
		return () => self;
	} });
	row.parts.push(c);
	return self;
};
export class Setting {
	name = ""; desc = ""; parts: any[] = []; heading = false;
	constructor(public el: any) { drawn.push(this); }
	setName(n: string) { this.name = n; return this; }
	setDesc(d: string) { this.desc = d; return this; }
	setHeading() { this.heading = true; return this; }
	addDropdown(f: any) { f(comp(this, "dropdown")); return this; }
	addToggle(f: any) { f(comp(this, "toggle")); return this; }
	addButton(f: any) { f(comp(this, "button")); return this; }
	addText(f: any) { f(comp(this, "text")); return this; }
}

/** 창: 진짜 DOM 요소 셋, 키는 적어 두기만 */
export const opened: any[] = [];
export class Modal {
	containerEl: any; modalEl: any; titleEl: any; contentEl: any;
	keys: Record<string, any> = {};
	scope = { register: (_m: any, key: string, fn: any) => { this.keys[key] = fn; } };
	isOpen = false;
	constructor(public app: any) {
		this.containerEl = document.createElement("div");
		this.modalEl = document.createElement("div");
		this.titleEl = document.createElement("div");
		this.contentEl = document.createElement("div");
		this.containerEl.appendChild(this.modalEl);
		this.modalEl.append(this.titleEl, this.contentEl);
	}
	open() { this.isOpen = true; opened.push(this); (this as any).onOpen?.(); }
	close() { this.isOpen = false; (this as any).onClose?.(); }
}
export class MarkdownView {
	file: any;
	previewMode = { renders: 0, rerender() { this.renders++; } };
	constructor(public containerEl: any, path: string) { this.file = { path }; }
}
export type App = any;
export type Editor = any;
export const notices: string[] = [];
export class Notice { constructor(m: string) { notices.push(m); } }
export const Platform = { isDesktopApp: false };

/** 편집기 흉내: 글 한 덩어리, 커서는 끝 */
export function fakeEditor(text: string) {
	return {
		text,
		getCursor() { const ls = this.text.split("\n"); return { line: ls.length - 1, ch: ls[ls.length - 1].length }; },
		getLine(n: number) { return this.text.split("\n")[n] ?? ""; },
		replaceSelection(t: string) { this.text += t; },
	};
}
export type MarkdownPostProcessorContext = any;

/** 볼트에 사진 몇 장만 있는 척 */
export function fakeApp(paths: (string | [string, Uint8Array])[], views: MarkdownView[] = []) {
	const all: TAbstractFile[] = [];
	const bytes = new Map<string, Uint8Array>();
	for (const p of paths) {
		if (typeof p === "string") all.push(new TFile(p));
		else { all.push(new TFile(p[0])); bytes.set(p[0], p[1]); }
	}
	const frontmatter: Record<string, any> = {};
	return {
		vault: {
			getAbstractFileByPath: (p: string) => all.find((f) => f.path === p) ?? null,
			getResourcePath: (f: TFile) => "app://vault/" + f.path,
			getFiles: () => all.filter((f) => f instanceof TFile),
			create: async (p: string, d: string) => { all.push(new TFile(p, d)); },
			createFolder: async (p: string) => { all.push(new TFolder(p)); },
			createBinary: async (p: string, b: ArrayBuffer) => { all.push(new TFile(p)); bytes.set(p, new Uint8Array(b)); },
			readBinary: async (f: TFile) => (bytes.get(f.path) ?? new Uint8Array()).slice().buffer,
			handlers: {} as Record<string, any>,
			on(name: string, fn: any) { this.handlers[name] = fn; return { name }; },
		},
		frontmatter,
		metadataCache: {
			getFirstLinkpathDest: (link: string) => all.find((f) => f instanceof TFile && (f.path === link || f.name === link)) ?? null,
			getFileCache: (f: TFile) => (frontmatter[f.path] ? { frontmatter: frontmatter[f.path] } : null),
		},
		workspace: { getLeavesOfType: () => views.map((view) => ({ view })) },
		files: all,
	};
}
