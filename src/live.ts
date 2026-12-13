import { EditorState, Prec, RangeSetBuilder, StateEffect, StateField } from "@codemirror/state";
import { Decoration, DecorationSet, EditorView, WidgetType } from "@codemirror/view";
import { editorInfoField, editorLivePreviewField } from "obsidian";
import { Target, textGroups } from "./photos";

/** 설정이 바뀌면 편집 화면도 다시 그리라는 신호 */
export const refreshLive = StateEffect.define<null>();

export interface LiveHost {
	/** 이 노트의 편집 화면에 어느 곳 설정으로 사진 묶음을 그릴지 (키메라 카톡 노트는 키메라, 적용할 곳 안 노트는 일반 노트). 안 그리면 null */
	target(path: string): Target | null;
	/** 사진 링크들 → 사진 화면 */
	draw(links: string[], path: string, target: Target): HTMLElement;
	/** 사진 화면 모양을 바꾸는 설정 (바뀌면 다시 그림) */
	look(): string;
}

class PhotosWidget extends WidgetType {
	constructor(private host: LiveHost, readonly links: string[], readonly path: string, readonly target: Target, readonly key: string) {
		super();
	}
	eq(o: PhotosWidget) {
		return o.key === this.key && o.path === this.path && o.target === this.target && o.links.join("\n") === this.links.join("\n");
	}
	toDOM() {
		const el = this.host.draw(this.links, this.path, this.target);
		el.classList.add("hydra-live");
		return el;
	}
	// 사진 상자 안 누름은 편집기가 받지 않음 (넘기기·크게 보기가 되고 커서가 안 옮겨짐)
	ignoreEvent() {
		return true;
	}
}

function build(state: EditorState, host: LiveHost): DecorationSet {
	if (!state.field(editorLivePreviewField as any, false)) return Decoration.none;
	const info: any = state.field(editorInfoField as any, false);
	const path: string = info?.file?.path ?? "";
	const target = path ? host.target(path) : null;
	if (!target) return Decoration.none;
	const key = host.look();
	const b = new RangeSetBuilder<Decoration>();
	// 키메라 말풍선은 읽기 모드처럼 한 장도 바꿈
	for (const g of textGroups(state.doc.toString(), target === "chimaera" ? 1 : 2)) {
		// 커서가 그 줄들에 있으면 글 그대로 (고칠 수 있게)
		const lo = state.doc.lineAt(g.from).from;
		const hi = state.doc.lineAt(g.to).to;
		if (state.selection.ranges.some((r) => r.from <= hi && r.to >= lo)) continue;
		b.add(g.from, g.to, Decoration.replace({ widget: new PhotosWidget(host, g.links, path, target, key), block: g.block }));
	}
	return b.finish();
}

/** 편집 화면(라이브 프리뷰)에서 이어진 사진을 콜라주·한 장씩 보기로 */
export function liveExtension(host: LiveHost) {
	const field = StateField.define<DecorationSet>({
		create: (s) => build(s, host),
		update: (v, tr) => {
			const lp = (s: EditorState) => s.field(editorLivePreviewField as any, false);
			if (tr.docChanged || tr.selection || tr.effects.some((e) => e.is(refreshLive)) || lp(tr.startState) !== lp(tr.state)) return build(tr.state, host);
			return v;
		},
		provide: (f) => EditorView.decorations.from(f),
	});
	return Prec.highest(field);
}
