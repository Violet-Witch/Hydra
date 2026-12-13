// 히드라: 사진 넣기 창, 기기 사진 고르기 (1.2.0)
import { App, Editor, Modal, Platform, TFile } from "obsidian";
import { photoChoices, photoFolders, togglePick } from "./photos";

/** 볼트 사진 한 장의 사진 줄. 링크 모양은 옵시디언 설정(위키 링크·마크다운 링크, 경로 모양)을 따름 */
export function photoLine(app: App, path: string, sourcePath: string): string {
	const fm: any = (app as any).fileManager;
	const f = app.vault.getAbstractFileByPath(path);
	const link = f instanceof TFile && fm?.generateMarkdownLink ? fm.generateMarkdownLink(f, sourcePath) : `[[${path}]]`;
	return link.startsWith("!") ? link : "!" + link;
}

/**
 * 사진 넣기: 볼트 사진을 작은 그림으로 최근 것부터 보여 주고, 누른 순서대로 번호를 붙여
 * 넣기를 누르면 그 순서대로 사진 줄을 넘겨줌 (이어진 사진 줄이라 한 묶음이 됨)
 */
export class PhotoPickModal extends Modal {
	static PAGE = 60;
	picks: string[] = [];
	private folder = "";
	private query = "";
	private shown = PhotoPickModal.PAGE;
	private gridEl!: HTMLElement;
	private moreEl!: HTMLElement;
	private countEl!: HTMLElement;
	private insertBtn!: HTMLButtonElement;
	private tiles = new Map<string, HTMLElement>();

	constructor(app: App, private sourcePath: string, private put: (lines: string[]) => void) {
		super(app);
	}

	onOpen() {
		this.titleEl.setText("사진 넣기");
		this.modalEl.addClass("hydra-pick-modal");
		const bar = this.contentEl.createDiv({ cls: "hydra-pick-bar" });
		const search = bar.createEl("input", { type: "search", cls: "hydra-pick-search", attr: { placeholder: "파일 이름 찾기" } }) as HTMLInputElement;
		search.addEventListener("input", () => {
			this.query = search.value;
			this.shown = PhotoPickModal.PAGE;
			this.render();
		});
		const select = bar.createEl("select", { cls: "dropdown hydra-pick-folder" }) as HTMLSelectElement;
		select.createEl("option", { text: "모든 폴더", attr: { value: "" } });
		for (const d of photoFolders(this.app.vault.getFiles())) select.createEl("option", { text: d, attr: { value: d } });
		select.addEventListener("change", () => {
			this.folder = select.value;
			this.shown = PhotoPickModal.PAGE;
			this.render();
		});
		this.gridEl = this.contentEl.createDiv({ cls: "hydra-pick-grid" });
		this.moreEl = this.contentEl.createDiv({ cls: "hydra-pick-more" });
		const foot = this.contentEl.createDiv({ cls: "hydra-pick-foot" });
		this.countEl = foot.createSpan({ cls: "hydra-pick-count" });
		const clear = foot.createEl("button", { text: "비우기" });
		clear.onclick = () => {
			this.picks = [];
			this.marks();
		};
		this.insertBtn = foot.createEl("button", { cls: "mod-cta", text: "넣기" }) as HTMLButtonElement;
		this.insertBtn.onclick = () => this.insert();
		this.render();
	}

	private render() {
		this.gridEl.empty();
		this.moreEl.empty();
		this.tiles.clear();
		const list = photoChoices(this.app.vault.getFiles(), this.folder, this.query);
		if (!list.length) this.gridEl.createDiv({ cls: "hydra-pick-empty", text: this.query || this.folder ? "찾는 사진이 없습니다." : "볼트에 사진이 없습니다." });
		for (const f of list.slice(0, this.shown)) {
			const tile = this.gridEl.createDiv({ cls: "hydra-pick-tile", attr: { title: f.path } });
			const img = tile.createEl("img", { attr: { loading: "lazy", alt: f.name } }) as HTMLImageElement;
			img.src = this.app.vault.getResourcePath(f);
			tile.createSpan({ cls: "hydra-pick-num" });
			tile.onclick = () => {
				this.picks = togglePick(this.picks, f.path);
				this.marks();
			};
			this.tiles.set(f.path, tile);
		}
		if (list.length > this.shown) {
			const more = this.moreEl.createEl("button", { text: `더 보기 (${list.length - this.shown}장 더 있습니다)` });
			more.onclick = () => {
				this.shown += PhotoPickModal.PAGE;
				this.render();
			};
		}
		this.marks();
	}

	/** 고른 사진에 번호. 그림은 다시 그리지 않음 */
	private marks() {
		for (const [path, tile] of this.tiles) {
			const n = this.picks.indexOf(path) + 1;
			tile.toggleClass("is-picked", n > 0);
			(tile.querySelector(".hydra-pick-num") as HTMLElement | null)?.setText(n ? String(n) : "");
		}
		this.countEl?.setText(this.picks.length ? `${this.picks.length}장 골랐습니다` : "넣을 사진을 누릅니다");
		if (this.insertBtn) this.insertBtn.disabled = !this.picks.length;
	}

	/** 고른 순서대로 사진 줄 */
	lines(): string[] {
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
}

/**
 * 여러 개를 한 번에 고를 수 있는 기기 사진 고르기 창.
 * 컴퓨터는 옵시디언(Electron) 자체 열기 창을 씀: 페이지의 <input type=file> 창이 어떤 PC에서는 로딩만 돌고 안 열려서.
 * 그 창을 못 쓰면(폰 등) 사진만 받는 <input type=file>이라 보통 갤러리가 뜸
 */
export async function pickPhotoFiles(): Promise<File[]> {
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

const PICK_EXT = ["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "svg"];
const MIME: Record<string, string> = {
	png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp", svg: "image/svg+xml",
};

/** 컴퓨터 앱의 열기 창으로 고르고 파일로 읽음. 그 창을 쓸 수 없으면 null, 취소하면 [] */
async function pickNative(): Promise<File[] | null> {
	if (!Platform?.isDesktopApp) return null;
	let remote: any, fs: any, path: any;
	try {
		const req = (window as any).require;
		remote = req("@electron/remote");
		fs = req("fs");
		path = req("path");
	} catch {
		return null;
	}
	if (!remote?.dialog?.showOpenDialog || !fs?.promises) return null;
	let res: { canceled: boolean; filePaths: string[] };
	try {
		const owner = remote.BrowserWindow?.getFocusedWindow?.() ?? remote.getCurrentWindow();
		res = await remote.dialog.showOpenDialog(owner, {
			properties: ["openFile", "multiSelections"],
			filters: [{ name: "사진", extensions: PICK_EXT }, { name: "모든 파일", extensions: ["*"] }],
		});
	} catch {
		return null;
	}
	if (res.canceled || !res.filePaths?.length) return [];
	const out: File[] = [];
	for (const p of res.filePaths) {
		const buf: Uint8Array = await fs.promises.readFile(p);
		const name: string = path.basename(p);
		const ext = name.split(".").pop()?.toLowerCase() ?? "";
		out.push(new File([buf as BlobPart], name, { type: MIME[ext] ?? "" }));
	}
	return out;
}

