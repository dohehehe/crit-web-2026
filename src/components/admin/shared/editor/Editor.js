"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { useImageUpload } from "@/hooks/useImageUpload";
import { createEditorImageUploader } from "@/lib/editorjs/createEditorImageUploader";
import { loadGalleryTool } from "@/lib/editorjs/galleryTool";
import {
  loadFootnotesTune,
  scheduleGlobalFootnoteRenumber,
} from "@/lib/editorjs/footnotesTune";
import { normalizeEditorData } from "@/lib/editorjs/normalizeBlocks";
import {
  attachCaptionLineBreaks,
  normalizeCaptionHtml,
} from "@/lib/editorjs/captionBreaks";
import { attachImageOrientation } from "@/lib/editorjs/imageOrientation";
import {
  attachHeadingBoldGuard,
  BoldInlineTool,
} from "@/lib/editorjs/boldInlineTool";
import { attachRichTextPaste } from "@/lib/editorjs/normalizePastedHtml";
import { annotateEditorAnchors } from "@/lib/editorjs/renderEditorHtml";
import {
  TextAlignTool,
  withBlockAlignment,
} from "@/lib/editorjs/textAlign";
import styles from "@/components/admin/shared/editor/Editor.module.css";
import proseStyles from "@/components/editor/editorProse.module.css";

const INLINE_TOOLS = [
  "link",
  "bold",
  "italic",
  "underline",
  "marker",
  "color",
  "textStyle",
];
const TEXT_INLINE_TOOLS = [...INLINE_TOOLS, "alignment"];
const HEADER_INLINE_TOOLS = TEXT_INLINE_TOOLS.filter((tool) => tool !== "bold");

const TEXT_STYLE_FONTS = {
  ko: [
    { label: "한글 산세리프: Pretendard", value: "Pretendard, sans-serif" },
    { label: "한글 세리프: Noto Serif CJK KR", value: '"Noto Serif KR", serif' },
  ],
  en: [
    { label: "영어 산세리프: Pretendard", value: "Pretendard, sans-serif" },
    { label: "영어 세리프: Libre Caslon Text", value: '"Libre Caslon Text", serif' },
  ],
};

const TEXT_COLORS = ["#000000", "#FF6400", "#A6A6A6", "#FFFFFF"];

function toHexColor(color) {
  const value = String(color || "").trim();

  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return value.toUpperCase();
  }

  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);

  if (!match) {
    return "";
  }

  return `#${match
    .slice(1, 4)
    .map((channel) => Number(channel).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

function toColorInputValue(color) {
  return toHexColor(color) || "#FF6400";
}

function uniqueColors(colors) {
  const seen = new Set();
  const list = [];

  for (const color of colors) {
    const hex = toHexColor(color);

    if (!hex || seen.has(hex)) {
      continue;
    }

    seen.add(hex);
    list.push(hex);
  }

  return list;
}

function collectContentColors(root) {
  const content = root?.querySelector(".codex-editor__redactor") ?? root;

  if (!content) {
    return [];
  }

  return [...content.querySelectorAll("font, span, mark")].map(
    (element) => element.style.color,
  );
}

const pickedColorsByEditor = new WeakMap();

function pickedColorsFor(root) {
  if (!root) {
    return [];
  }

  return pickedColorsByEditor.get(root) || [];
}

function editorRootFor(picker) {
  const fromPicker = picker?.closest(".codex-editor");

  if (fromPicker) {
    return fromPicker;
  }

  const node = window.getSelection()?.anchorNode;
  const element = node instanceof Element ? node : node?.parentElement;

  return element?.closest(".codex-editor") ?? null;
}

function rememberPickedColor(root, color) {
  const hex = toHexColor(color);

  if (!root || !hex) {
    return;
  }

  pickedColorsByEditor.set(root, uniqueColors([...pickedColorsFor(root), hex]));
}

function usableRange(range) {
  if (!range || range.collapsed) {
    return null;
  }

  if (!range.startContainer.isConnected || !range.endContainer.isConnected) {
    return null;
  }

  return range;
}

function unwrapElement(element) {
  const parent = element.parentNode;

  if (!parent) {
    return;
  }

  while (element.firstChild) {
    parent.insertBefore(element.firstChild, element);
  }

  element.remove();
}

function stripNestedTextColor(fragment) {
  [...fragment.querySelectorAll("font")].reverse().forEach(unwrapElement);

  fragment.querySelectorAll("span, mark").forEach((element) => {
    element.style.removeProperty("color");
    element.removeAttribute("color");

    if (!element.getAttribute("style")?.trim()) {
      element.removeAttribute("style");
    }
  });
}

function createColorTool(Tool) {
  return class extends Tool {
    render() {
      const button = super.render();
      this.savedRange = null;

      button.addEventListener("mousedown", (event) => {
        if (!event.target.closest(".critColorPickerPanel")) {
          const selection = window.getSelection();

          if (selection?.rangeCount && !selection.isCollapsed) {
            this.savedRange = selection.getRangeAt(0).cloneRange();
          }
        }

        if (event.target instanceof HTMLInputElement) {
          return;
        }

        event.preventDefault();
      });

      button.addEventListener("click", (event) => {
        if (event.target.closest(".critColorPickerPanel")) {
          event.stopPropagation();
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        this.clickedOnLeft = false;
        this.togglePanel();
      });

      return button;
    }

    closePanel() {
      this.panel?.classList.remove("isOpen");
    }

    placePanel() {
      const anchor = this.picker?.closest(".ce-popover__container");

      if (!this.panel || !anchor) {
        return;
      }

      const rect = anchor.getBoundingClientRect();
      const width = this.panel.offsetWidth || 120;
      let left = rect.right + 8;

      if (left + width > window.innerWidth - 8) {
        left = Math.max(8, rect.left - width - 8);
      }

      this.panel.style.position = "fixed";
      this.panel.style.top = `${Math.round(rect.top)}px`;
      this.panel.style.left = `${Math.round(left)}px`;
      this.panel.style.right = "auto";
      this.panel.style.bottom = "auto";
    }

    togglePanel() {
      const willOpen = !this.panel?.classList.contains("isOpen");

      if (willOpen) {
        this.syncPalette();
      }

      this.panel?.classList.toggle("isOpen");

      if (willOpen) {
        this.placePanel();
      }
    }

    checkState() {
      const colored = this.selectionColorTag();
      const active = Boolean(colored?.style.color);

      if (this.button && this.iconClasses?.active) {
        this.button.classList.toggle(this.iconClasses.active, active);
      }

      if (!active || this.panel?.classList.contains("isOpen")) {
        return active;
      }

      this.color = colored.style.color;

      if (this.dot) {
        this.dot.style.backgroundColor = this.color;
      }

      const nextInputValue = toColorInputValue(this.color);

      if (this.colorInput && /^#[0-9a-f]{6}$/i.test(nextInputValue)) {
        this.colorInput.value = nextInputValue;
      }

      return active;
    }

    selectionColorTag() {
      const font = this.api.selection.findParentTag(this.parentTag);

      if (font?.style.color) {
        return font;
      }

      const span = this.api.selection.findParentTag("SPAN");

      if (span?.style.color) {
        return span;
      }

      return null;
    }

    rememberColor(color) {
      rememberPickedColor(editorRootFor(this.picker), color);
    }

    syncPalette() {
      if (!this.panel) {
        return;
      }

      const root = editorRootFor(this.picker);
      const colors = uniqueColors([
        ...(this.config.colorCollections || []),
        ...collectContentColors(root),
        ...pickedColorsFor(root),
      ]);

      this.panel.querySelectorAll(".critColorSwatch").forEach((swatch) => {
        swatch.remove();
      });

      for (const color of colors) {
        const swatch = document.createElement("span");
        swatch.className = "critColorSwatch";
        swatch.title = color;
        swatch.style.backgroundColor = color;
        swatch.addEventListener("click", (event) => {
          event.stopPropagation();
          this.applyColor(color);
        });

        if (this.colorInput) {
          this.panel.insertBefore(swatch, this.colorInput);
        } else {
          this.panel.append(swatch);
        }
      }
    }

    applyColor(color) {
      this.clickedOnLeft = false;
      this.color = color;

      if (this.dot) {
        this.dot.style.backgroundColor = color;
      }

      const nextInputValue = toColorInputValue(color);

      if (this.colorInput && /^#[0-9a-f]{6}$/i.test(nextInputValue)) {
        this.colorInput.value = nextInputValue;
      }

      this.closePanel();
      this.clickedOnLeft = false;

      const selection = window.getSelection();
      const range =
        usableRange(this.savedRange) ??
        usableRange(selection?.rangeCount ? selection.getRangeAt(0) : null);

      if (!range) {
        return;
      }

      this.wrapRange(range);
    }

    wrapRange(range) {
      const contents = range.extractContents();
      stripNestedTextColor(contents);

      if (!contents.textContent && !contents.querySelector("br, img")) {
        range.insertNode(contents);
        return;
      }

      const font = document.createElement(this.parentTag);
      font.style.color = this.color;
      font.appendChild(contents);
      range.insertNode(font);

      const selection = window.getSelection();
      const next = document.createRange();
      next.selectNodeContents(font);
      selection?.removeAllRanges();
      selection?.addRange(next);
      this.savedRange = next.cloneRange();
    }

    createRightButton() {
      if (this.picker) {
        return this.picker;
      }

      const picker = document.createElement("div");
      const dot = document.createElement("span");
      const panel = document.createElement("div");

      picker.className = "critColorPicker";
      dot.className = "critColorPickerDot";
      dot.title = "색상 팔레트";
      dot.style.backgroundColor = this.color;
      panel.className = "critColorPickerPanel";
      this.dot = dot;
      this.panel = panel;

      const keepInPicker = (event) => {
        event.stopPropagation();
      };

      panel.addEventListener("click", keepInPicker);

      if (this.config.customPicker) {
        const input = document.createElement("input");
        input.type = "color";
        input.className = "critColorInput";
        input.value = toColorInputValue(this.color);
        input.title = "직접 선택";
        this.colorInput = input;
        input.addEventListener("click", keepInPicker);
        input.addEventListener("input", () => {
          this.color = input.value;
          dot.style.backgroundColor = input.value;
        });
        input.addEventListener("change", (event) => {
          event.stopPropagation();
          this.rememberColor(input.value);
          this.applyColor(input.value);
        });
        panel.append(input);
      }

      this.syncPalette();

      this.onDocumentPointerDown = (event) => {
        if (!panel.classList.contains("isOpen")) {
          return;
        }

        const path = event.composedPath?.() ?? [];

        if (path.includes(picker) || path.includes(this.button)) {
          return;
        }

        this.closePanel();
      };

      document.addEventListener("mousedown", this.onDocumentPointerDown);
      picker.append(dot, panel);
      this.picker = picker;
      return picker;
    }

    clear() {
      if (this.onDocumentPointerDown) {
        document.removeEventListener("mousedown", this.onDocumentPointerDown);
        this.onDocumentPointerDown = null;
      }

      this.panel = null;
      this.dot = null;
      this.colorInput = null;
      super.clear();
    }

    surround() {
      this.clickedOnLeft = false;
    }
  };
}

function createTextStyleTool(Tool) {
  return class extends Tool {
    render() {
      const button = super.render();
      const panel = document.createElement("div");
      const select = document.createElement("select");

      panel.className = "critFontPickerPanel";
      select.id = "text-style-font-family";
      select.className = "critFontPickerSelect";

      for (const font of this.config.fontFamilies || []) {
        const option = document.createElement("option");
        option.value = font.value;
        option.textContent = font.label;
        option.selected = font.value === this.config.defaultFontFamily;
        select.append(option);
      }

      panel.append(select);
      this.panel = panel;
      this.select = select;
      this.savedRange = null;

      const keepSelection = (event) => {
        event.stopPropagation();
      };

      panel.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });
      panel.addEventListener("click", keepSelection);
      select.addEventListener("mousedown", (event) => {
        if (this.savedRange) {
          return;
        }

        const selection = window.getSelection();

        if (selection?.rangeCount && !selection.isCollapsed) {
          this.savedRange = selection.getRangeAt(0).cloneRange();
        }
      });
      select.addEventListener("change", (event) => {
        event.stopPropagation();
        this.restoreSelection();
        this.applyStyleOnUserAction("fontFamily", select.value);
        this.closePanel();
      });

      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        const selection = window.getSelection();

        if (selection?.rangeCount && !selection.isCollapsed) {
          this.savedRange = selection.getRangeAt(0).cloneRange();
        }

        if (!panel.isConnected) {
          button.closest(".codex-editor")?.append(panel);
        }

        this.togglePanel();
      });

      this.onDocumentPointerDown = (event) => {
        if (!panel.classList.contains("isOpen")) {
          return;
        }

        const path = event.composedPath?.() ?? [];

        if (path.includes(panel) || path.includes(button)) {
          return;
        }

        this.closePanel();
      };

      document.addEventListener("mousedown", this.onDocumentPointerDown);
      return button;
    }

    restoreSelection() {
      if (!this.savedRange) {
        return;
      }

      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(this.savedRange);
    }

    placePanel() {
      const toolbar = this.button
        ?.closest(".ce-inline-toolbar")
        ?.querySelector(".ce-popover--inline > .ce-popover__container");

      if (!this.panel || !toolbar) {
        return;
      }

      const rect = toolbar.getBoundingClientRect();
      const colorPanel = document.querySelector(".critColorPickerPanel.isOpen");
      const colorRect = colorPanel?.getBoundingClientRect();
      const width = this.panel.offsetWidth || 260;
      let top = rect.top;
      let left = rect.right + 8;

      if (colorRect && colorRect.width > 0) {
        const besideColor = colorRect.right + 8;

        if (besideColor + width <= window.innerWidth - 8) {
          top = colorRect.top;
          left = besideColor;
        } else {
          top = colorRect.bottom + 8;
          left = colorRect.left;
        }
      }

      if (left + width > window.innerWidth - 8) {
        left = Math.max(8, rect.left - width - 8);
      }

      this.panel.style.top = `${Math.round(top)}px`;
      this.panel.style.left = `${Math.round(left)}px`;
    }

    closePanel() {
      this.panel?.classList.remove("isOpen");
    }

    togglePanel() {
      const willOpen = !this.panel?.classList.contains("isOpen");
      this.panel?.classList.toggle("isOpen", willOpen);

      if (willOpen) {
        this.placePanel();
      }
    }

    checkState(selection) {
      super.checkState(selection);

      const detected = this.detectStyle?.(selection);

      if (this.select && detected?.fontFamily) {
        this.select.value = detected.fontFamily;
      }

      return false;
    }

    clear() {
      if (this.onDocumentPointerDown) {
        document.removeEventListener("mousedown", this.onDocumentPointerDown);
        this.onDocumentPointerDown = null;
      }

      this.panel?.remove();
      this.panel = null;
      this.select = null;
    }

    surround() {}
  };
}

const Editor = forwardRef(function Editor(
  { data, holderId = "editorjs", contentLocale = "ko" },
  ref,
) {
  const editorInstanceRef = useRef(null);
  const initialDataRef = useRef(data);
  const { uploadImageToServer } = useImageUpload();
  const uploadImageRef = useRef(uploadImageToServer);

  uploadImageRef.current = uploadImageToServer;

  useImperativeHandle(ref, () => ({
    save: async () => {
      if (editorInstanceRef.current) {
        return editorInstanceRef.current.save();
      }

      throw new Error("Editor is not ready");
    },
    isReady: () => editorInstanceRef.current !== null,
  }));

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    let editor = null;
    let cancelled = false;
    let removePasteNormalizer = () => { };
    let removeImageOrientation = () => { };
    let removeHeadingBoldGuard = () => { };
    let removeCaptionLineBreaks = () => { };

    const initEditor = async () => {
      try {
        const holder = document.getElementById(holderId);

        if (!holder) {
          console.error("Editor holder not found:", holderId);
          return;
        }

        const [
          { default: EditorJS },
          { default: Embed },
          { default: Header },
          { default: ImageTool },
          { default: List },
          { default: Marker },
          { default: Paragraph },
          { default: Quote },
          { default: Sortable },
          { default: Underline },
          colorModule,
          textStyleModule,
          FootnotesTune,
          GalleryTool,
        ] = await Promise.all([
          import("@editorjs/editorjs"),
          import("@editorjs/embed"),
          import("@editorjs/header"),
          import("@editorjs/image"),
          import("@editorjs/list"),
          import("@editorjs/marker"),
          import("@editorjs/paragraph"),
          import("@editorjs/quote"),
          import("sortablejs"),
          import("@editorjs/underline"),
          import("editorjs-text-color-plugin"),
          import("@skchawala/editorjs-text-style"),
          loadFootnotesTune(),
          loadGalleryTool(),
        ]);

        if (cancelled) {
          return;
        }

        class ImageToolWithCaptionBreaks extends ImageTool {
          static get sanitize() {
            return {
              caption: {
                br: true,
              },
            };
          }

          save() {
            const data = super.save();

            if (data && typeof data.caption === "string") {
              data.caption = normalizeCaptionHtml(data.caption);
            }

            return data;
          }
        }

        const imageUploader = createEditorImageUploader((file) =>
          uploadImageRef.current(file),
        );
        const ColorPlugin = colorModule.default ?? colorModule;
        const ColorTool = createColorTool(ColorPlugin);
        const TextStyleTool = createTextStyleTool(
          textStyleModule.default ?? textStyleModule,
        );

        editor = new EditorJS({
          holder: holderId,
          placeholder: "내용을 입력하세요...",
          tunes: ["footnotes"],
          i18n: {
            messages: {
              toolNames: {
                Image: "단독 이미지",
                Gallery: "이미지 슬라이더",
                Color: "글자색",
                Alignment: "정렬",
                "Text Style": "글꼴",
              },
              tools: {
                image: {
                  "Stretch image": "가로로 채우기",
                },
                gallery: {
                  "Select an Image": "슬라이더 이미지 추가",
                  "Gallery caption": "슬라이더 설명",
                  "Image caption": "이미지 설명",
                },
              },
            },
          },
          tools: {
            paragraph: {
              class: withBlockAlignment(Paragraph),
              inlineToolbar: true,
            },
            header: {
              class: withBlockAlignment(Header),
              inlineToolbar: HEADER_INLINE_TOOLS,
              config: {
                placeholder: "제목을 입력하세요",
                levels: [2, 3, 4],
                defaultLevel: 2,
              },
            },
            quote: {
              class: withBlockAlignment(Quote, { syncData: true }),
              inlineToolbar: true,
              shortcut: 'CMD+SHIFT+O',
              config: {
                quotePlaceholder: '인용문을 입력하세요',
                captionPlaceholder: 'Quote\'s author',
              },
            },
            list: {
              class: withBlockAlignment(List, { wrap: true }),
              inlineToolbar: TEXT_INLINE_TOOLS,
              config: {
                defaultStyle: "ordered",
                maxLevel: 4,
              },
            },
            footnotes: {
              class: FootnotesTune,
              config: {
                placeholder: "각주 내용을 입력하세요",
                shortcut: "CMD+SHIFT+F",
              },
            },
            underline: Underline,
            bold: {
              class: BoldInlineTool,
            },
            marker: Marker,
            color: {
              class: ColorTool,
              config: {
                colorCollections: TEXT_COLORS,
                defaultColor: "#FF6400",
                type: "text",
                customPicker: true,
              },
            },
            alignment: {
              class: TextAlignTool,
            },
            textStyle: {
              class: TextStyleTool,
              config: {
                fontSizeEnabled: false,
                fontFamilyEnabled: true,
                fontFamilies: TEXT_STYLE_FONTS[contentLocale] ?? TEXT_STYLE_FONTS.ko,
                defaultFontFamily: "Pretendard, sans-serif",
              },
            },
            embed: {
              class: Embed,
              inlineToolbar: INLINE_TOOLS,
              config: {
                services: {
                  youtube: true,
                },
              },
            },
            image: {
              class: ImageToolWithCaptionBreaks,
              inlineToolbar: INLINE_TOOLS,
              config: {
                captionPlaceholder: "이미지 설명을 입력하세요",
                buttonContent: "단독 이미지 선택",
                features: {
                  border: false,
                  caption: true,
                  background: false,
                  stretch: true,
                },
                uploader: imageUploader,
              },
            },
            gallery: {
              class: GalleryTool,
              inlineToolbar: INLINE_TOOLS,
              config: {
                sortableJs: Sortable,
                buttonContent: "슬라이더 이미지 추가",
                uploader: imageUploader,
              },
            },
          },
          inlineToolbar: TEXT_INLINE_TOOLS,
          data: normalizeEditorData(initialDataRef.current),
          onChange: (_api, event) => {
            annotateEditorAnchors(holder);

            const events = Array.isArray(event) ? event : [event];
            const shouldRenumber = events.some(({ type }) =>
              ["block-moved", "block-added", "block-removed"].includes(type),
            );

            if (shouldRenumber) {
              scheduleGlobalFootnoteRenumber();
            }
          },
        });

        await editor.isReady;

        if (cancelled) {
          await editor.destroy();
          return;
        }

        editorInstanceRef.current = editor;
        annotateEditorAnchors(holder);
        removePasteNormalizer = attachRichTextPaste(holder);
        removeImageOrientation = attachImageOrientation(holder);
        removeHeadingBoldGuard = attachHeadingBoldGuard(holder);
        removeCaptionLineBreaks = attachCaptionLineBreaks(holder);
      } catch (error) {
        console.error("Editor initialization failed:", error);
      }
    };

    const timer = setTimeout(initEditor, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      removePasteNormalizer();
      removeImageOrientation();
      removeHeadingBoldGuard();
      removeCaptionLineBreaks();

      if (
        editorInstanceRef.current &&
        typeof editorInstanceRef.current.destroy === "function"
      ) {
        try {
          editorInstanceRef.current.destroy();
        } catch (error) {
          console.warn("Editor destroy failed:", error);
        }

        editorInstanceRef.current = null;
      }
    };
  }, [holderId, contentLocale]);

  return (
    <div
      className={`${styles.wrapper} ${proseStyles.root}`}
      data-locale={contentLocale}
    >
      <div
        id={holderId}
        className={styles.holder}
        suppressHydrationWarning
      />
    </div>
  );
});

Editor.displayName = "Editor";

export default Editor;