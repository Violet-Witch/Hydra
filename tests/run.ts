// 히드라 테스트: 순수 함수, 그려지는 모양, 노트·미믹·키메라에서 바꾸기
// 실행: npm test
import { parseHTML } from "linkedom";

const page = parseHTML("<!doctype html><html><body></body></html>");
const g: any = globalThis;
g.window = page.window;
g.document = page.document;
for (const k of ["HTMLElement", "Element", "Node", "Event", "MouseEvent"]) if (!(k in g)) g[k] = (page.window as any)[k] ?? (page as any)[k];
// 옵시디언이 요소에 붙여 주는 손쉬운 메서드
const proto: any = (page.window as any).HTMLElement?.prototype ?? Object.getPrototypeOf(page.document.createElement("div"));
proto.empty = function () { while (this.firstChild) this.removeChild(this.firstChild); };
proto.addClass = function (...c: string[]) { this.classList.add(...c); };
proto.toggleClass = function (c: string, on: boolean) { this.classList.toggle(c, on); };

(async () => {
	const obs: any = await import("obsidian");
	const P = await import("../src/photos");
	const C = await import("../src/carousel");
	const M = await import("../src/main");
	const Hydra = M.default;
	const { MarkdownView, Setting, drawn, fakeApp, fakeEditor, icons, notices, opened } = obs;
	const Pk = await import("../src/pick");

	let failed = 0;
	function check(name: string, ok: boolean, detail: unknown = "") {
		console.log(`${ok ? "  ok " : "  !! "} ${name}${!ok && detail !== "" ? `\n      ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
		if (!ok) failed++;
	}
	const html = (s: string) => {
		const d = document.createElement("div");
		d.innerHTML = s;
		return d;
	};
	const click = (e: any) => e.dispatchEvent(new (page.window as any).Event("click", { bubbles: true }));
	const embed = (src: string) => `<span class="internal-embed" src="${src}"></span>`;

	console.log("설정");
	{
		const d = P.defaults();
		check("기본값: 셋 다 켜짐·콜라주", P.TARGETS.every((t) => d.targets[t.id].on && d.targets[t.id].view === "collage"));
		check("기본 콜라주 칸 수 4", d.collageMax === 4);
		const s = P.loadSettings({ targets: { mimic: { on: false, view: "single" }, files: { view: "이상한 값" } }, collageMax: 7, fileScope: ["일기", 3, " "] });
		check("저장된 값 읽기", !s.targets.mimic.on && s.targets.mimic.view === "single");
		check("모르는 보기 방식은 기본값", s.targets.files.view === "collage");
		check("고를 수 없는 칸 수는 기본값", s.collageMax === 4);
		check("적용할 곳의 이상한 값은 버림", JSON.stringify(s.fileScope) === '["일기"]', s.fileScope);
		check("빈 설정", P.loadSettings(null).collageMax === 4);
		check("기본 정렬 왼쪽·너비 보통", d.align === "left" && d.width === "normal");
		const aw = P.loadSettings({ align: "center", width: "full" });
		check("정렬·너비 읽기", aw.align === "center" && aw.width === "full", aw);
		const bad = P.loadSettings({ align: "위", width: 900 });
		check("모르는 정렬·너비는 기본값", bad.align === "left" && bad.width === "normal", bad);
	}

	console.log("적용할 곳");
	{
		check("폴더 안 (하위 포함)", P.inScope(["일기"], "일기/2026/12월.md"));
		check("이름만 같은 다른 폴더는 아님", !P.inScope(["일기"], "일기장/a.md"));
		check("고른 노트 그 자체", P.inScope(["여행/바다.md"], "여행/바다.md"));
		check("아무것도 안 골랐으면 아무 데도 아님", !P.inScope([], "a.md"));
		check("요약", P.scopeSummary(["일기", "여행/바다.md", "사진"]) === "폴더 2개, 파일 1개", P.scopeSummary(["일기", "여행/바다.md", "사진"]));
		check("빈 요약", P.scopeSummary([]) === "고른 곳 없음");
		check("켜고 끄기", JSON.stringify(P.toggleScope(P.toggleScope([], "a", true), "a", false)) === "[]");
		check("이름이 바뀌면 따라감: 폴더, 안쪽 노트, 비슷한 이름은 그대로", JSON.stringify(P.renameInScope(["일기", "일기/a.md", "일기장", "여행/바다.md"], "일기", "글")) === JSON.stringify(["글", "글/a.md", "일기장", "여행/바다.md"]));
		check("노트 이름이 바뀌어도 따라감", JSON.stringify(P.renameInScope(["여행/바다.md"], "여행/바다.md", "여행/산.md")) === JSON.stringify(["여행/산.md"]));
		check("지우면 그 자리와 안쪽만 빠짐", JSON.stringify(P.dropFromScope(["일기", "일기/a.md", "일기장", "여행/바다.md"], "일기")) === JSON.stringify(["일기장", "여행/바다.md"]));
	}

	console.log("사진 줄 묶기");
	{
		const runs = P.photoRuns([["text"], ["photo"], ["photo", "space", "photo"], ["text"], ["photo"], ["text"], ["photo"], ["photo"]]);
		check("이어진 사진 줄만, 두 장 이상", JSON.stringify(runs) === JSON.stringify([{ start: 1, end: 2, count: 3 }, { start: 6, end: 7, count: 2 }]), runs);
		check("글자 섞인 줄은 사진 줄 아님", P.photoCount(["photo", "text"]) === 0);
		check("한 줄에 두 장이면 그 줄만으로 묶음", P.photoRuns([["photo", "photo"]]).length === 1);
		check("빈칸만 있는 줄은 끊김", P.photoRuns([["photo"], ["space"], ["photo"]]).length === 0);
	}

	console.log("사진 덩어리 (글자와 같은 줄도)");
	{
		const eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
		const g1 = P.photoGroups([["text", "space", "photo", "space", "photo", "space", "text"]]);
		check("글자 사이 사진 두 장", eq(g1, [{ start: 0, first: 2, end: 0, last: 4, count: 2 }]), g1);
		const g2 = P.photoGroups([["text", "photo"], ["photo"], ["photo", "text"]]);
		check("줄 끝 사진 + 사진 줄 + 줄 앞 사진은 한 덩어리", eq(g2, [{ start: 0, first: 1, end: 2, last: 0, count: 3 }]), g2);
		check("글자가 끼면 끊김", P.photoGroups([["photo", "text", "photo"]]).length === 0);
		check("빈 줄이 끼면 끊김", P.photoGroups([["photo"], ["space"], ["photo"]]).length === 0);
		check("한 장부터 고를 수 있음", P.photoGroups([["text", "photo"]], 1).length === 1);
	}

	console.log("콜라주 칸");
	{
		const eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
		check("두 장", eq(P.collageLayout(2, 4), { rows: [2], shown: 2, more: 0 }));
		check("세 장", eq(P.collageLayout(3, 4).rows, [3]));
		check("일곱 장, 4칸", eq(P.collageLayout(7, 4), { rows: [2, 2], shown: 4, more: 3 }), P.collageLayout(7, 4));
		check("다섯 장, 9칸", eq(P.collageLayout(5, 9).rows, [2, 3]));
		check("열두 장, 9칸", eq(P.collageLayout(12, 9), { rows: [3, 3, 3], shown: 9, more: 3 }));
		check("넘기기는 끝에서 멈춤", P.step(0, -1, 3) === 0 && P.step(2, 1, 3) === 2 && P.step(1, 1, 3) === 2);
		check("숫자 글자", P.counter(0, 10) === "1 / 10");
		check("링크 경로에서 크기 떼기", P.linkPath("a.png|300") === "a.png");
		check("사진 이름", P.photoName("폴더/my%20pic.png") === "my pic");
	}

	const pics = (n: number) => Array.from({ length: n }, (_, i) => ({ url: `app://p${i + 1}.png`, name: `p${i + 1}` }));

	console.log("콜라주 모양");
	{
		let openedAt = -1;
		const c = C.renderCollage(pics(7), 4, (i) => (openedAt = i));
		check("칸 네 개", c.querySelectorAll(".hydra-cell").length === 4);
		check("줄 둘", c.querySelectorAll(".hydra-row").length === 2);
		check("마지막 칸에 +3", c.querySelector(".hydra-cell:last-child .hydra-more")?.textContent === "+3" && c.querySelectorAll(".hydra-more").length === 1);
		click(c.querySelectorAll(".hydra-cell")[1]);
		check("두 번째 칸을 누르면 두 번째부터", openedAt === 1, openedAt);
		const few = C.renderCollage(pics(3), 4, () => {});
		check("+n은 넘칠 때만", few.querySelectorAll(".hydra-more").length === 0);
		const miss = C.renderCollage([{ url: null, name: "없는 사진" }, ...pics(1)], 4, () => {});
		check("못 찾은 사진은 이름 상자", miss.querySelector(".is-missing .hydra-missing-name")?.textContent === "없는 사진");
	}

	console.log("한 장씩 모양");
	{
		const s = C.renderSingle(pics(3), () => {});
		const count = () => s.querySelector(".hydra-count")?.textContent;
		const [prev, next] = Array.from(s.querySelectorAll<HTMLButtonElement>(".hydra-nav-arrow"));
		check("처음은 1 / 3", count() === "1 / 3");
		check("처음엔 이전 단추가 꺼짐", prev.disabled && !next.disabled);
		click(next);
		check("다음을 누르면 2 / 3", count() === "2 / 3" && s.querySelector("img")?.getAttribute("src") === "app://p2.png", count());
		click(next);
		check("끝에선 다음 단추가 꺼짐", count() === "3 / 3" && next.disabled);
		const r = C.renderPhotos(pics(3), "single", 4, () => {});
		check("보기 방식대로", r.classList.contains("hydra-single") && r.getAttribute("data-count") === "3");
	}

	console.log("두 번 눌러도 편집 화면으로 안 넘어감");
	{
		const seen: string[] = [];
		const wrap = page.document.createElement("div");
		for (const t of ["click", "dblclick", "mousedown", "pointerdown", "pointerup", "touchstart", "touchend"]) wrap.addEventListener(t, () => seen.push(t));
		const fire = (e: any, t: string) => e.dispatchEvent(new (page.window as any).Event(t, { bubbles: true, cancelable: true }));
		let opens = 0;
		const r = C.renderPhotos(pics(3), "collage", 4, () => opens++);
		wrap.appendChild(r);
		const cell = r.querySelector(".hydra-cell");
		for (const t of ["mousedown", "pointerdown", "pointerup", "click", "dblclick", "touchstart", "touchend"]) fire(cell, t);
		check("사진 상자 밖으로 누름이 안 나감", seen.length === 0, seen);
		const k = C.renderPhotos(pics(3), "collage", 4, () => {}, false);
		wrap.appendChild(k);
		fire(k.querySelector(".hydra-cell"), "touchstart");
		fire(k.querySelector(".hydra-cell"), "dblclick");
		check("키메라용은 손가락 누름을 말풍선까지 보냄", JSON.stringify(seen) === '["touchstart"]', seen);
	}

	console.log("크게 보는 창");
	{
		const v: any = new C.Viewer({}, pics(3), 1);
		v.open();
		const count = () => v.contentEl.querySelector(".hydra-viewer-count")?.textContent;
		check("누른 사진부터", count() === "2 / 3", count());
		v.keys.ArrowRight();
		check("→ 키로 넘김", count() === "3 / 3");
		v.keys.ArrowRight();
		check("끝에서 더 안 감", count() === "3 / 3");
		v.keys.ArrowLeft();
		check("← 키로 돌아감", count() === "2 / 3");
		const one: any = new C.Viewer({}, pics(1), 0);
		one.open();
		check("한 장이면 숫자·화살표 숨김", one.contentEl.querySelector(".hydra-viewer-count")?.textContent === "" && one.contentEl.querySelector(".hydra-viewer-arrow.is-hidden"));
	}

	console.log("모바일 누르기");
	{
		const realNow = Date.now;
		let now = 1_000_000;
		Date.now = () => now;
		const ptr = (e: any, type: string, x = 10, y = 10) => {
			const ev: any = new (page.window as any).Event(type, { bubbles: true });
			Object.defineProperty(ev, "clientX", { value: x });
			Object.defineProperty(ev, "clientY", { value: y });
			Object.defineProperty(ev, "button", { value: 0 });
			e.dispatchEvent(ev);
		};
		const tap = (e: any, x = 10, y = 10, ms = 80) => { ptr(e, "pointerdown"); now += ms; ptr(e, "pointerup", x, y); };
		let opens: number[] = [];
		const c = C.renderCollage(pics(3), 4, (i) => opens.push(i));
		const cell = c.querySelectorAll(".hydra-cell")[2];
		tap(cell);
		check("콜라주: 손가락을 떼면 click을 기다리지 않고 바로 열림", JSON.stringify(opens) === "[2]", opens);
		now += 50;
		click(cell);
		check("뒤따라온 click으로 두 번 열리지 않음", opens.length === 1, opens);
		now += 1000;
		click(cell);
		check("키보드처럼 click만 와도 열림", opens.length === 2, opens);
		opens = [];
		now += 1000;
		tap(cell, 10, 60);
		check("스크롤하려고 끌면 안 열림", opens.length === 0);
		tap(cell, 10, 10, 700);
		check("길게 누르면 (키메라 말풍선 메뉴) 안 열림", opens.length === 0);
		ptr(cell, "pointerdown");
		ptr(cell, "pointercancel");
		ptr(cell, "pointerup");
		check("화면이 터치를 가져가면 안 열림", opens.length === 0);

		let single = -1;
		const sv = C.renderSingle(pics(3), (i) => (single = i));
		const stage = sv.querySelector(".hydra-stage");
		tap(stage, 10, 10);
		check("한 장씩: 누르면 열림", single === 0, single);
		single = -1;
		tap(stage, -60, 12);
		check("한 장씩: 밀면 넘기고 안 열림", single === -1 && sv.querySelector(".hydra-count")?.textContent === "2 / 3");

		const v: any = new C.Viewer({}, pics(3), 0);
		let closed = 0;
		const realClose = v.close.bind(v);
		v.close = () => { closed++; realClose(); };
		v.open();
		const vs = v.contentEl.querySelector(".hydra-viewer-stage");
		now += 100;
		click(vs);
		check("창이 열리자마자 따라온 click으로는 안 닫힘", closed === 0);
		now += 1000;
		click(vs);
		check("조금 뒤 사진 바깥을 누르면 닫힘", closed === 1);
		Date.now = realNow;
	}

	const photoFiles = ["사진/a.png", "사진/b.jpg", "사진/c.webp"];
	async function make(data: any = null, views: any[] = []) {
		const pl: any = new Hydra(fakeApp(photoFiles, views));
		pl.data = data;
		await pl.onload();
		return pl;
	}

	console.log("플러그인 연결");
	{
		const pl = await make();
		check("리본 아이콘", pl.ribbon[0]?.icon === M.ICON_ID && !!icons[M.ICON_ID]);
		check("사용법 명령", pl.commands.some((c: any) => c.name === "사용법 노트 만들기"));
		check("노트 처리기 하나", pl.postProcessors.length === 1);
		const path = await pl.makeGuide();
		check("사용법 노트 만들기", path === "히드라 사용법.md" && pl.app.files.some((f: any) => f.path === path));
		check("같은 이름이 있으면 번호", (await pl.makeGuide()) === "히드라 사용법 2.md");
		const gt = (await import("../src/guide")).guideText();
		check("사용법: 사진 넣기·가져오기, 편집 화면, 글자 섞인 줄", gt.includes("## 사진 넣기·가져오기") && gt.includes("라이브 프리뷰") && gt.includes("글자, 사진 덩어리, 글자 차례로") && !gt.includes("편집 모드에서는 적은 글자 그대로"));
		check("사용법: 키메라 이름 뒤 한 칸 주의", gt.includes("> [!warning] 키메라 노트에 사진을 직접 적을 때") && gt.includes("`이름:![[사진.png]]`"));
	}

	console.log("사진 넣기");
	{
		const f = (path: string, t: number) => ({ path, name: path.replace(/^.*\//, ""), stat: { ctime: t, mtime: t } });
		const files = [f("사진/여행/바다.jpg", 3), f("사진/고양이.png", 5), f("노트.md", 9), f("짤/웃김.gif", 1), f(".trash/숨김.png", 8), f("사진/여행/산.webp", 7)];
		const names = (l: any[]) => l.map((x) => x.name).join(",");
		check("그림만, 최근 것부터, 숨은 폴더는 빼고", names(P.photoChoices(files, "", "")) === "산.webp,고양이.png,바다.jpg,웃김.gif", names(P.photoChoices(files, "", "")));
		check("폴더로 좁히면 안쪽 폴더까지", names(P.photoChoices(files, "사진", "")) === "산.webp,고양이.png,바다.jpg");
		check("이름으로 찾기 (대소문자 상관없이)", names(P.photoChoices([...files, f("A/Cat.PNG", 0)], "", "cat")) === "Cat.PNG");
		check("폴더 목록은 위쪽 폴더도", JSON.stringify(P.photoFolders(files)) === '["사진","사진/여행","짤"]', P.photoFolders(files));
		let picks: string[] = [];
		for (const p of ["a", "b", "c"]) picks = P.togglePick(picks, p);
		picks = P.togglePick(picks, "b");
		check("다시 누르면 빠지고 뒤 번호가 당겨짐", JSON.stringify(picks) === '["a","c"]');
		check("빠졌던 사진을 다시 누르면 맨 뒤", JSON.stringify(P.togglePick(picks, "b")) === '["a","c","b"]');

		const pl = await make();
		const app = pl.app;
		app.files.push(new obs.TFile("사진/여행/바다.jpg"), new obs.TFile("사진/고양이.png"));
		const ed = fakeEditor("앞");
		const m = new Pk.PhotoPickModal(app, "노트.md", (lines: string[]) => pl.putLines(ed, "노트.md", lines));
		m.picks = ["사진/여행/바다.jpg", "사진/고양이.png"];
		check("링크 설정을 못 읽으면 경로 그대로 사진 줄", JSON.stringify(m.lines()) === '["![[사진/여행/바다.jpg]]","![[사진/고양이.png]]"]', m.lines());
		app.fileManager = { generateMarkdownLink: (file: any) => `[[${file.name}]]` };
		m.insert();
		check("넣기: 고른 순서대로 줄마다, 줄 중간이면 줄 바꿔서", ed.text === "앞\n![[바다.jpg]]\n![[고양이.png]]", ed.text);
		app.fileManager = { generateMarkdownLink: (file: any) => `![](${file.name})` };
		check("이미 느낌표가 붙은 링크는 그대로", m.lines()[0] === "![](바다.jpg)");
		app.fileManager = { generateMarkdownLink: (file: any) => `[[${file.name}]]` };
		// 키메라 카톡 노트: "이름: "까지만 적었으면 그 줄에 이어서
		app.frontmatter["카톡.md"] = { "chimaera-count": 3 };
		app.files.push(new obs.TFile("카톡.md"));
		const e2 = fakeEditor("나: ");
		pl.putLines(e2, "카톡.md", ["![[a.png]]", "![[b.png]]"]);
		check("키메라: 이름 뒤에 바로 이어 써서 그 사람의 사진 메시지", e2.text === "나: ![[a.png]]\n![[b.png]]", e2.text);
		const e3 = fakeEditor("나:");
		pl.putLines(e3, "카톡.md", ["![[a.png]]"]);
		check("키메라: 이름 뒤 빈칸이 없으면 한 칸 띄움", e3.text === "나: ![[a.png]]", e3.text);
		const e4 = fakeEditor("나: 이거 봐");
		pl.putLines(e4, "카톡.md", ["![[a.png]]"]);
		check("키메라: 말을 적은 줄이면 줄을 바꿈", e4.text === "나: 이거 봐\n![[a.png]]", e4.text);
		const e5 = fakeEditor("메모: ");
		pl.putLines(e5, "노트.md", ["![[a.png]]"]);
		check("일반 노트는 이름처럼 보여도 줄을 바꿈", e5.text === "메모: \n![[a.png]]", e5.text);
		const e6 = fakeEditor("");
		pl.putLines(e6, "노트.md", ["![[a.png]]"]);
		check("빈 줄이면 그 자리에", e6.text === "![[a.png]]", e6.text);
	}

	console.log("사진 가져오기");
	{
		const pl = await make();
		pl.app.files.push(new obs.TFile("사진/가져옴/바다.jpg"));
		await pl.app.vault.createBinary("사진/가져옴/바다.jpg", new Uint8Array([1, 2]).buffer);
		pl.app.files.splice(pl.app.files.length - 1, 1);
		notices.length = 0;
		await pl.pickAndImportPhotos();
		check("폴더를 안 정했으면 알림만", notices[0] === "설정에서 사진 가져올 폴더를 먼저 정합니다.", notices);
		pl.settings.photoFolder = "사진/가져옴";
		const r = await pl.importPhotos([
			new File([new Uint8Array([9])], "바다.jpg", { type: "image/jpeg" }),
			new File([new Uint8Array([1, 2])], "바다.jpg", { type: "image/jpeg" }),
			new File([new Uint8Array([3])], "IMG_0001.HEIC", { type: "image/heic" }),
			new File([new Uint8Array([4])], "image", { type: "image/png" }),
			new File([new Uint8Array([5])], "메모.txt", { type: "text/plain" }),
		]);
		check("이름이 겹치면 번호, 내용까지 같으면 있는 파일, 이름 없이 오면 형식으로 확장자", JSON.stringify(r.saved) === '["사진/가져옴/바다 2.jpg","사진/가져옴/바다.jpg","사진/가져옴/image.png"]', r);
		check("그림이 아닌 파일·모르는 형식은 건너뜀", r.skipped === 2, r);
		check("확장자 알아보기", P.imageExtOf({ name: "a.JPEG", type: "" }) === "jpeg" && P.imageExtOf({ name: "blob", type: "image/jpeg" }) === "jpg" && P.imageExtOf({ name: "a.pdf", type: "" }) === "");
		const ed = fakeEditor("앞");
		pl.app.fileManager = { generateMarkdownLink: (file: any) => `[[${file.name}]]` };
		notices.length = 0;
		await pl.importFromDevice([new File([new Uint8Array([7])], "산.png", { type: "image/png" }), new File([new Uint8Array([8])], "강.png", { type: "image/png" })], ed, "노트.md");
		check("편집 중이면 가져온 사진을 고른 순서대로 커서 자리에 한 묶음", ed.text === "앞\n![[산.png]]\n![[강.png]]", ed.text);
		check("알림에 노트에도 넣었다고", notices[0] === "사진 2장을 사진/가져옴 폴더에 넣었습니다. 노트에도 넣었습니다.", notices);
		notices.length = 0;
		const n = pl.app.files.length;
		await pl.importFromDevice([new File([new Uint8Array([6])], "들.png", { type: "image/png" })], null);
		check("편집 중이 아니면(설정 버튼) 저장만", pl.app.files.length === n + 1 && notices[0] === "사진 1장을 사진/가져옴 폴더에 넣었습니다.", notices);
		// 폴더 이름이 바뀌거나 지워지면 따라감
		const vault: any = pl.app.vault;
		check("명령 두 개", ["사진 넣기", "사진 가져오기"].every((x) => pl.commands.some((c: any) => c.name === x)), pl.commands.map((c: any) => c.name));
		pl.settings.photoFolder = "사진/가져옴";
		vault.handlers.rename({ path: "그림" }, "사진");
		check("폴더 이름이 바뀌면 사진 가져올 폴더도", pl.settings.photoFolder === "그림/가져옴", pl.settings.photoFolder);
		vault.handlers.delete({ path: "그림" });
		check("폴더를 지우면 비움", pl.settings.photoFolder === "", pl.settings.photoFolder);
		const s0 = P.loadSettings({ photoFolder: "/a/b/", hidePhotoFolder: true });
		check("저장된 사진 폴더 읽기", s0.photoFolder === "a/b" && s0.hidePhotoFolder === true, s0);
		check("사진 폴더 기본값", P.defaults().photoFolder === "" && P.defaults().hidePhotoFolder === false);
	}

	console.log("일반 노트");
	{
		const pl = await make({ fileScope: ["여행"] });
		const run = (body: string, path = "여행/바다.md", fm: any = {}) => {
			const el = html(`<p>${body}</p>`);
			pl.postProcessors[0](el, { sourcePath: path, frontmatter: fm });
			return el;
		};
		const el = run(`바다에 다녀왔습니다.<br>\n${embed("a.png")}<br>\n${embed("b.jpg|300")}<br>\n${embed("c.webp")}`);
		const box = el.querySelector(".hydra");
		check("이어진 사진 셋을 한 덩어리로", !!box && box.getAttribute("data-count") === "3", el.innerHTML);
		check("볼트 사진 주소로", box?.querySelector("img")?.getAttribute("src") === "app://vault/사진/a.png", box?.innerHTML);
		check("원래 임베드는 사라짐", !el.querySelector(".internal-embed"));
		check("앞 글은 남음", el.textContent?.includes("바다에 다녀왔습니다."));
		check("사이 줄바꿈 정리", el.querySelectorAll("br").length === 0, el.innerHTML);
		check("일반 노트 표시", box?.classList.contains("is-files"));
		check("일반 노트에 정렬·너비 표시", box?.getAttribute("data-align") === "left" && box?.getAttribute("data-width") === "normal");
		pl.settings.align = "right";
		pl.settings.width = "large";
		const moved = run(`${embed("a.png")}<br>\n${embed("b.jpg")}`).querySelector(".hydra");
		check("정렬·너비를 바꾸면 따라감", moved?.getAttribute("data-align") === "right" && moved?.getAttribute("data-width") === "large");
		pl.settings.align = "left";
		pl.settings.width = "normal";

		const mixed = run(`${embed("a.png")}<br>\n귀엽다 ${embed("b.jpg")}<br>\n${embed("c.webp")}`);
		check("글자가 끼면 그 앞뒤로 나뉨 (한 장은 그대로)", mixed.querySelectorAll(".hydra").length === 1 && mixed.querySelector(".hydra")?.getAttribute("data-count") === "2" && mixed.querySelectorAll(".internal-embed").length === 1, mixed.innerHTML);
		const same = run(`앞 글 ${embed("a.png")} ${embed("b.jpg")} 뒤 글`);
		const kids = Array.from(same.firstElementChild!.childNodes).map((n: any) => n.nodeType === 3 ? n.textContent.trim() : n.className).filter((x: string) => x);
		check("같은 줄: 글자 → 사진 덩어리 → 글자 차례", JSON.stringify(kids) === JSON.stringify(["앞 글", "hydra hydra-collage is-files", "뒤 글"]), kids);
		const after = run(`${embed("a.png")}<br>\n${embed("b.jpg")} 귀엽다<br>\n다음 줄`);
		check("사진 뒤에 이어 쓴 글자는 남고 그 줄 끝 줄바꿈도 남음", after.querySelector(".hydra")?.getAttribute("data-count") === "2" && after.textContent?.includes("귀엽다") && after.querySelectorAll("br").length === 1, after.innerHTML);
		const one = run(`${embed("a.png")}<br>\n글`);
		check("한 장은 그대로", !one.querySelector(".hydra") && !!one.querySelector(".internal-embed"));
		const side = run(`${embed("a.png")} ${embed("b.jpg")}`);
		check("한 줄에 띄어 쓴 두 장", side.querySelector(".hydra")?.getAttribute("data-count") === "2");
		const note = run(`[[a.png]]<br>\n${embed("다른 노트")}<br>\n${embed("b.jpg")}`);
		check("노트 임베드는 사진 아님", !note.querySelector(".hydra"));
		const out = run(`${embed("a.png")}<br>\n${embed("b.jpg")}`, "일기/오늘.md");
		check("적용할 곳 밖은 그대로", !out.querySelector(".hydra"));
		const kakao = run(`${embed("a.png")}<br>\n${embed("b.jpg")}`, "여행/톡.md", { "chimaera-count": 3 });
		check("키메라 카톡 노트는 키메라 설정을 따름", !kakao.querySelector(".hydra"));
		const lost = run(`${embed("없음.png")}<br>\n${embed("a.png")}`);
		check("못 찾은 사진도 칸에 이름으로", lost.querySelector(".is-missing .hydra-missing-name")?.textContent === "없음");
		const md = run(`<img src="https://x.y/1.png" alt="하나"><br>\n<img src="https://x.y/2.png">`);
		check("마크다운 그림도 묶음", md.querySelector(".hydra")?.getAttribute("data-count") === "2");

		pl.settings.targets.files.view = "single";
		check("보기 방식을 바꾸면 한 장씩", !!run(`${embed("a.png")}<br>\n${embed("b.jpg")}`).querySelector(".hydra-single"));
		pl.settings.targets.files.on = false;
		check("끄면 그대로", !run(`${embed("a.png")}<br>\n${embed("b.jpg")}`).querySelector(".hydra"));
	}

	console.log("미믹");
	{
		const pl = await make();
		const root = html(`<div class="mimic"><div class="mimic-photos"><img class="mimic-photo" src="app://a" data-link="a.png"><img class="mimic-photo" src="app://b" data-link="b.png"><div class="mimic-photo is-missing">없음.png</div></div><div class="mimic-photos"><img class="mimic-photo" src="app://c" data-link="c.png"></div></div>`);
		pl.scan(root);
		const [two, one] = Array.from(root.querySelectorAll(".mimic-photos"));
		check("사진 덩어리를 콜라주로", two.classList.contains("has-hydra") && two.querySelector(".hydra")?.getAttribute("data-count") === "3", two.outerHTML);
		check("미믹 표시", two.querySelector(".hydra")?.classList.contains("is-mimic"));
		check("말풍선 안은 정렬·너비를 안 받음", !two.querySelector(".hydra")?.hasAttribute("data-align"));
		check("못 찾은 사진 이름", two.querySelector(".hydra-missing-name")?.textContent === "없음");
		check("한 장짜리는 그대로", !one.querySelector(".hydra"));
		pl.scan(root);
		check("두 번 바꾸지 않음", two.querySelectorAll(".hydra").length === 1);
		const off = await make({ targets: { mimic: { on: false } } });
		const r2 = html(`<div class="mimic-photos"><img src="a"><img src="b"></div>`);
		off.scan(r2);
		check("미믹을 끄면 그대로", !r2.querySelector(".hydra"));
	}

	console.log("키메라");
	{
		const pl = await make();
		const line = (inner: string) => `<span class="chimaera-line">${inner}</span>`;
		const root = html(`<div class="chimaera-chat"><div class="chimaera-msg"><div class="chimaera-bubble">${line(embed("a.png"))}<br>${line(embed("b.jpg"))}</div></div><div class="chimaera-msg"><div class="chimaera-bubble">${line("이거 봐")}<br>${line(embed("a.png"))}<br>${line(embed("c.webp"))}</div></div><div class="chimaera-msg"><div class="chimaera-bubble">${line(embed("a.png"))}</div></div></div><div class="chimaera-chat is-example"><div class="chimaera-bubble">${line(embed("a.png"))}<br>${line(embed("b.jpg"))}</div></div>`);
		pl.scan(root);
		const [b1, b2, b3, ex] = Array.from(root.querySelectorAll(".chimaera-bubble"));
		check("사진만 든 말풍선", b1.querySelector(".hydra")?.getAttribute("data-count") === "2" && b1.classList.contains("is-hydra-only"), b1.outerHTML);
		check("글과 사진이 같이 든 말풍선", b2.querySelector(".hydra")?.getAttribute("data-count") === "2" && !b2.classList.contains("is-hydra-only") && b2.textContent?.includes("이거 봐"), b2.outerHTML);
		check("글 줄 뒤 줄바꿈 정리", b2.querySelectorAll("br").length === 0, b2.innerHTML);
		check("메시지 표시", b1.closest(".chimaera-msg")?.classList.contains("has-hydra"));
		check("한 장도 말풍선 폭에 맞춰 바꿈", b3.querySelector(".hydra")?.getAttribute("data-count") === "1" && b3.classList.contains("is-hydra-only"), b3.outerHTML);
		check("설정 예시는 그대로", !ex.querySelector(".hydra"));
		check("키메라 표시", b1.querySelector(".hydra")?.classList.contains("is-chimaera"));
		{
			// 사진 앞뒤에 글자를 같은 줄에 쓴 말풍선
			const r2 = html(`<div class="chimaera-chat"><div class="chimaera-msg"><div class="chimaera-bubble">${line(`이거 봐 ${embed("a.png")}`)}<br>${line(`${embed("b.jpg")} 귀엽지`)}<br>${line("그치")}</div></div><div class="chimaera-msg"><div class="chimaera-bubble">${line(`앞 ${embed("a.png")} 뒤`)}</div></div></div>`);
			pl.scan(r2);
			const [m1, m2] = Array.from(r2.querySelectorAll(".chimaera-bubble"));
			const h = m1.querySelector(".hydra");
			check("키메라: 줄 끝 사진과 다음 줄 앞 사진이 한 묶음", h?.getAttribute("data-count") === "2" && !m1.querySelector(".internal-embed"), m1.innerHTML);
			check("키메라: 앞 글자·뒤 글자는 그대로, 차례도", /이거 봐[\s\S]*hydra[\s\S]*귀엽지[\s\S]*그치/.test(m1.innerHTML) && !m1.classList.contains("is-hydra-only"), m1.innerHTML);
			check("키메라: 뒤 글자 줄 끝 줄바꿈은 남음", m1.querySelectorAll("br").length === 1, m1.innerHTML);
			check("키메라: 한 줄 안 글자 사이 사진 한 장", m2.querySelector(".hydra")?.getAttribute("data-count") === "1" && /앞[\s\S]*hydra[\s\S]*뒤/.test(m2.innerHTML), m2.innerHTML);
			const r3 = html(`<div class="chimaera-chat"><div class="chimaera-msg"><div class="chimaera-bubble">${line(`${embed("a.png")}${embed("b.jpg")}...!`)}</div></div></div>`);
			pl.scan(r3);
			const m3 = r3.querySelector(".chimaera-bubble")!;
			check("키메라: 띄어 쓰지 않고 붙인 사진도 한 묶음, 뒤 글자 그대로", m3.querySelector(".hydra")?.getAttribute("data-count") === "2" && /hydra[\s\S]*\.\.\.!/.test(m3.innerHTML) && !m3.querySelector(".internal-embed"), m3.innerHTML);
		}
		{
			// 말풍선 자신에 붙은 길게 누르기 메뉴(키메라)는 받고, 그 위로는 안 나감. 글 속 링크는 click으로 열리니 click은 나감
			const got: string[] = [];
			b1.addEventListener("touchstart", () => got.push("bubble"));
			for (const t of ["touchstart", "dblclick", "click"]) root.addEventListener(t, () => got.push(t));
			const fire = (e: any, t: string) => e.dispatchEvent(new (page.window as any).Event(t, { bubbles: true, cancelable: true }));
			fire(b1.querySelector(".hydra-cell"), "touchstart");
			fire(b2.firstChild, "dblclick");
			fire(b2.firstChild, "click");
			check("말풍선: 메뉴는 받고 두 번 누름은 안 나감", JSON.stringify(got) === '["bubble","click"]', got);
		}
		// 사진만 든 말풍선 바탕 지우기가 키메라의 내 말풍선 색(.chimaera-msg.is-mine .chimaera-bubble, 클래스 3개)보다 앞서는지
		const css: string = require("fs").readFileSync(require("path").join(__dirname, "..", "styles.css"), "utf8");
		const rule = /([^{}]*\.is-hydra-only)\s*\{[^}]*background:\s*transparent/.exec(css);
		const classes = (rule?.[1].trim().match(/\.[\w-]+/g) ?? []).length;
		check("사진만 든 말풍선 바탕 지우기가 내 말풍선 색보다 셈", classes >= 4, rule?.[1]);
	}

	console.log("화면에 붙을 때 찾기");
	{
		const MO = (page.window as any).MutationObserver;
		if (MO) {
			g.MutationObserver = MO;
			const pl = await make();
			const box = html(`<div class="mimic-photos"><img src="a"><img src="b"></div>`).firstElementChild!;
			document.body.appendChild(box);
			await new Promise((r) => setTimeout(r, 30));
			check("새로 그려진 미믹 덩어리를 찾아 바꿈", !!box.querySelector(".hydra"), box.outerHTML);
			for (const f of pl.cleanups) f();
			delete g.MutationObserver;
		} else check("화면 감시 (linkedom에 없음, 건너뜀)", true);
	}

	console.log("설정 화면");
	{
		const view = new MarkdownView(document.createElement("div"), "a.md");
		const pl = await make(null, [view]);
		drawn.length = 0;
		pl.tab.display();
		const heads = drawn.filter((s: any) => s.heading).map((s: any) => s.name);
		check("곳마다 칸", JSON.stringify(heads) === JSON.stringify(["키메라", "미믹", "일반 노트", "콜라주", "사진 넣기·가져오기", "사용법"]), heads);
		check("보기 방식 셋", drawn.filter((s: any) => s.name === "보기 방식").length === 3);
		check("적용할 곳은 일반 노트에만", drawn.filter((s: any) => s.name === "적용할 곳").length === 1 && drawn.find((s: any) => s.name === "적용할 곳").desc === "고른 곳 없음");
		const viewRow = drawn.filter((s: any) => s.name === "보기 방식")[1];
		await viewRow.parts[0].change("single");
		check("바꾸면 저장", pl.data.targets.mimic.view === "single");
		check("바꾸면 열린 노트를 다시 그림", view.previewMode.renders === 1);
		const cap = drawn.find((s: any) => s.name === "보일 칸 수");
		const alignRow = drawn.find((s: any) => s.name === "정렬");
		check("정렬 고르기", JSON.stringify(alignRow?.parts[0].options.map((o: any) => o[1])) === '["왼쪽","가운데","오른쪽"]');
		await alignRow.parts[0].change("center");
		check("정렬 바꾸면 저장", pl.data.align === "center");
		const widthRow = drawn.find((s: any) => s.name === "너비");
		check("너비 고르기", JSON.stringify(widthRow?.parts[0].options.map((o: any) => o[1])) === '["작게","보통","크게","노트 폭에 맞춤"]');
		await widthRow.parts[0].change("full");
		check("너비 바꾸면 저장", pl.data.width === "full");
		check("칸 수 고르기", JSON.stringify(cap.parts[0].options.map((o: any) => o[1])) === '["4칸","6칸","9칸"]');
		const pf = drawn.find((r: any) => r.name === "사진 가져올 폴더");
		check("사진 가져올 폴더 칸과 가져오기 버튼", !!pf && pf.parts[0].kind === "text" && pf.parts[1]?.kind === "button" && pf.parts[1].text === "가져오기");
		await pf.parts[0].change("/사진/가져온 사진/");
		check("사진 가져올 폴더 앞뒤 / 정리해서 저장", pl.settings.photoFolder === "사진/가져온 사진" && pl.data.photoFolder === "사진/가져온 사진");
		const hideF = drawn.find((r: any) => r.name === "탐색기에서 사진 가져올 폴더 숨기기");
		check("사진 가져올 폴더 숨기기: 처음엔 꺼짐", !!hideF && hideF.parts[0].value === false);
		pl.styleEl = { textContent: "" };
		await hideF.parts[0].change(true);
		check("켜면 저장되고 그 폴더 숨기기 CSS", pl.data.hidePhotoFolder === true && pl.styleEl.textContent.includes('data-path="사진/가져온 사진"'), pl.styleEl.textContent);
		await hideF.parts[0].change(false);
		check("끄면 CSS 없음", pl.styleEl.textContent === "");
		check("설정 글에 반말 없음", drawn.every((s: any) => !/[해야]요\b|거야|할게|해줘/.test(s.name + s.desc)));
	}

	console.log("\n편집 화면(라이브 프리뷰)");
	{
		const tg = (t: string) => P.textGroups(t).map((g: any) => ({ s: t.slice(g.from, g.to), links: g.links, block: g.block }));
		const a = "![[a.png]]", b = "![[b.png]]", c = "![[c.png]]";
		let r = tg(`${a}\n${b}`);
		check("사진 줄 둘은 줄 전체 한 덩어리", r.length === 1 && r[0].block && r[0].s === `${a}\n${b}` && r[0].links.join() === "a.png,b.png", r);
		check("한 장은 그대로", tg(a).length === 0);
		check("빈 줄이 끼면 끊김", tg(`${a}\n\n${b}`).length === 0);
		r = tg(`앞 ${a} ${b} 뒤`);
		check("같은 줄 글자 사이 사진만", r.length === 1 && !r[0].block && r[0].s === `${a} ${b}`, r);
		r = tg(`앞 ${a}\n${b}\n뒤`);
		check("글 줄 뒤 사진이 다음 줄로 이어지면 사진 부분만 한 덩어리", r.length === 1 && !r[0].block && r[0].s === `${a}\n${b}`, r);
		r = tg(`${a} ${b}\n글\n${c} ![](d%20e.jpg)`);
		check("글 줄이 끼면 앞뒤로 나뉨", r.length === 2 && r[0].block && r[1].block && r[1].links.join() === "c.png,d%20e.jpg", r);
		r = tg("전혜인:![[a.png]]![[b.png]]...!");
		check("띄어 쓰지 않고 붙인 사진도 한 덩어리, 앞뒤 글자는 그대로", r.length === 1 && r[0].s === "![[a.png]]![[b.png]]" && r[0].links.join() === "a.png,b.png" && !r[0].block, r);
		check("사진이 아닌 임베드는 글자", tg(`${a}\n![[노트]]\n${b}`).length === 0);
		check("크기 붙인 링크도", tg("![[a.png|200]] ![[b.png#x]]")[0]?.links.join() === "a.png,b.png");
		check("코드 블록 안은 안 바꿈", tg("```\n" + `${a}\n${b}` + "\n```").length === 0);
		check("코드 블록 뒤는 다시 찾음", tg("~~~\nx\n~~~\n" + `${a} ${b}`).length === 1);
		check("앞머리 안은 안 바꿈", tg(`---\nx: ${a} ${b}\n---\n${a}`).length === 0);
		check("글 속 코드는 사진 아님", tg("`![[a.png]]` `![[b.png]]`").length === 0);
		r = tg(`글 ~~~\n${a}\n글\n\n${b}\n${c}\n\n글`);
		check("긴 글 속에서도 자리가 맞음", r.length === 1 && r[0].s === `${b}\n${c}`, r);
		check("안 닫힌 앞머리·코드 블록은 끝까지 안 바꿈", tg(`---\n${a} ${b}`).length === 0 && tg(`\`\`\`\n${a}\n~~~\n${b} ${c}`).length === 0);
		check("인용·목록·제목 줄은 안 바꿈", tg(`> ${a} ${b}\n- ${a} ${b}\n# ${a} ${b}`).length === 0);

		const { EditorState, EditorSelection } = await import("@codemirror/state");
		const { EditorView } = await import("@codemirror/view");
		const L = await import("../src/live");
		const app2 = fakeApp(["a.png", "b.png", "노트.md", "카톡.md", "밖/노트.md"]);
		const pl: any = new Hydra(app2);
		await pl.onload();
		pl.settings.targets.files.on = true;
		pl.settings.fileScope = ["노트.md", "카톡.md"];
		app2.frontmatter["카톡.md"] = { "chimaera-count": 1 };
		check("편집 화면 확장을 등록함", pl.extensions.length === 1);
		const mk = (doc: string, path: string, lp = true, cursor = 0) => EditorState.create({
			doc,
			selection: EditorSelection.cursor(cursor),
			extensions: [obs.editorInfoField.init(() => ({ file: { path } })), obs.editorLivePreviewField.init(() => lp), pl.extensions[0]],
		});
		const decos = (st: any) => {
			const out: any[] = [];
			for (const d of st.facet(EditorView.decorations)) {
				const set = typeof d === "function" ? d(null) : d;
				set.between(0, st.doc.length, (from: number, to: number, v: any) => { out.push({ from, to, w: v.spec.widget, block: !!v.spec.block }); });
			}
			return out;
		};
		const doc = `글\n${a}\n${b}`;
		let ds = decos(mk(doc, "노트.md"));
		check("적용할 곳 노트: 사진 줄을 사진 화면으로", ds.length === 1 && ds[0].block && doc.slice(ds[0].from, ds[0].to) === `${a}\n${b}`, ds.map((d) => [d.from, d.to]));
		const dom = ds[0]?.w.toDOM();
		check("그린 것은 일반 노트 사진 화면", !!dom && dom.classList.contains("hydra") && dom.classList.contains("is-files") && dom.classList.contains("hydra-live") && dom.querySelectorAll("img").length === 2);
		check("사진 화면 누름은 편집기가 안 받음", ds[0]?.w.ignoreEvent() === true);
		check("커서가 그 줄에 있으면 글 그대로", decos(mk(doc, "노트.md", true, doc.length)).length === 0);
		let st = mk(doc, "노트.md", true, doc.length);
		st = st.update({ selection: EditorSelection.cursor(0) }).state;
		check("커서가 나가면 다시 사진 화면", decos(st).length === 1);
		check("소스 모드에선 안 바꿈", decos(mk(doc, "노트.md", false)).length === 0);
		check("적용할 곳 밖 노트는 안 바꿈", decos(mk(doc, "밖/노트.md")).length === 0);
		const chat = "민지: 봐 ![[a.png]]\n나: 좋다";
		ds = decos(mk(chat, "카톡.md", true, chat.length));
		const cd = ds[0]?.w.toDOM();
		check("키메라 카톡 노트: 한 장도 키메라 설정으로 바꿈", ds.length === 1 && chat.slice(ds[0].from, ds[0].to) === "![[a.png]]" && !!cd && cd.classList.contains("is-chimaera"), ds.map((d) => [d.from, d.to]));
		pl.settings.targets.chimaera.on = false;
		check("키메라를 끄면 키메라 카톡 노트는 안 바꿈", decos(mk(chat, "카톡.md", true, chat.length)).length === 0);
		pl.settings.targets.chimaera.on = true;
		check("일반 노트를 꺼도 키메라 카톡 노트는 키메라 설정을 따름", (() => { pl.settings.targets.files.on = false; const n = decos(mk(chat, "카톡.md", true, chat.length)).length; pl.settings.targets.files.on = true; return n === 1; })());
		st = mk(doc, "노트.md");
		pl.settings.targets.files.on = false;
		st = st.update({ effects: L.refreshLive.of(null) }).state;
		check("일반 노트를 끄고 다시 그리라 하면 사라짐", decos(st).length === 0);
		pl.settings.targets.files.on = true;
		st = st.update({ changes: { from: 0, insert: "x" } }).state;
		check("글을 고치면 다시 찾음", decos(st).length === 1);
		{
			// 커서만 옮기면 글을 다시 훑지 않음
			const far = "글\n글 둘\n\n" + doc;
			let s2 = mk(far, "노트.md");
			const set = () => s2.facet(EditorView.decorations)[0];
			const first = set();
			const proto: any = Object.getPrototypeOf(s2.doc);
			const orig = proto.toString;
			let reads = 0;
			proto.toString = function () { reads++; return orig.call(this); };
			try {
				s2 = s2.update({ selection: EditorSelection.cursor(4) }).state;
				check("사진 밖에서 커서만 옮기면 다시 안 찾고 그린 것도 그대로", reads === 0 && set() === first, reads);
				s2 = s2.update({ selection: EditorSelection.cursor(far.length) }).state;
				check("사진 줄에 들어가면 다시 안 찾고도 글로 보임", reads === 0 && decos(s2).length === 0, reads);
				s2 = s2.update({ selection: EditorSelection.cursor(0) }).state;
				check("나오면 다시 사진 화면", reads === 0 && decos(s2).length === 1, reads);
				s2 = s2.update({ changes: { from: 0, insert: "앞줄\n" } }).state;
				const d2 = decos(s2);
				check("앞에 글을 넣으면 자리가 따라감", reads > 0 && d2.length === 1 && orig.call(s2.doc).slice(d2[0].from, d2[0].to) === `${a}\n${b}`, d2.map((d) => [d.from, d.to]));
			} finally {
				proto.toString = orig;
			}
		}
	}

	console.log(failed ? `\n${failed}개 실패` : "\n전부 통과");
	process.exit(failed ? 1 : 0);
})();
