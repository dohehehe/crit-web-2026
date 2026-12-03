const CAPTION_SELECTOR = [
  ".image-tool__caption",
  ".image-gallery__caption",
  "[data-gallery-item-caption]",
].join(", ");

const BLOCK_BREAK_TAGS = new Set(["DIV", "P"]);

function flattenCaptionBlocks(root) {
  const next = document.createDocumentFragment();

  for (const child of [...root.childNodes]) {
    if (
      child.nodeType === Node.ELEMENT_NODE &&
      BLOCK_BREAK_TAGS.has(child.tagName)
    ) {
      flattenCaptionBlocks(child);

      if (next.childNodes.length > 0) {
        next.appendChild(document.createElement("br"));
      }

      while (child.firstChild) {
        next.appendChild(child.firstChild);
      }

      continue;
    }

    if (child.nodeType === Node.ELEMENT_NODE) {
      flattenCaptionBlocks(child);
    }

    next.appendChild(child);
  }

  root.replaceChildren(next);
}

export function normalizeCaptionHtml(html) {
  if (!html || typeof html !== "string") {
    return html ?? "";
  }

  if (!/<(div|p)\b/i.test(html) && !/[\r\n]/.test(html)) {
    return html;
  }

  const root = document.createElement("div");
  root.innerHTML = html.replace(/\r\n|\r|\n/g, "<br>");
  flattenCaptionBlocks(root);
  return root.innerHTML;
}

function insertCaptionLineBreak() {
  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return;
  }

  const range = selection.getRangeAt(0);
  range.deleteContents();

  const lineBreak = document.createElement("br");
  range.insertNode(lineBreak);

  if (!lineBreak.nextSibling) {
    lineBreak.after(document.createElement("br"));
  }

  const caret = document.createRange();
  caret.setStartAfter(lineBreak);
  caret.collapse(true);
  selection.removeAllRanges();
  selection.addRange(caret);
}

export function attachCaptionLineBreaks(root) {
  const onKeyDown = (event) => {
    if (event.key !== "Enter" || !event.shiftKey || event.isComposing) {
      return;
    }

    const target =
      event.target instanceof Element
        ? event.target
        : event.target?.parentElement;
    const caption = target?.closest?.(CAPTION_SELECTOR);

    if (!caption || !root.contains(caption)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    insertCaptionLineBreak();
  };

  root.addEventListener("keydown", onKeyDown, true);

  return () => {
    root.removeEventListener("keydown", onKeyDown, true);
  };
}
