"use client";

import { useEffect, useRef, useState } from "react";
import {
  normalizeCaptionHref,
  sanitizeCaptionHtml,
} from "@/lib/posts/captionHtml";
import styles from "@/components/admin/shared/caption/CaptionInput.module.css";

function isNodeInside(root, node) {
  if (!root || !node) {
    return false;
  }

  return node === root || root.contains(node);
}

function closestTag(node, root, selector) {
  const element =
    node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
  const found = element?.closest?.(selector);

  if (!found || found === root || !root.contains(found)) {
    return null;
  }

  return found;
}

export function CaptionInput({
  value = "",
  onChange,
  ariaLabel,
  disabled = false,
}) {
  const rootRef = useRef(null);
  const editorRef = useRef(null);
  const linkInputRef = useRef(null);
  const savedRangeRef = useRef(null);
  const [italicActive, setItalicActive] = useState(false);
  const [linkActive, setLinkActive] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkHref, setLinkHref] = useState("");
  const [linkError, setLinkError] = useState("");
  const [editingLink, setEditingLink] = useState(false);

  useEffect(() => {
    const editor = editorRef.current;
    const root = rootRef.current;

    if (!editor || !root || root.contains(document.activeElement)) {
      return;
    }

    const next = sanitizeCaptionHtml(value);

    if (editor.innerHTML !== next) {
      editor.innerHTML = next;
    }
  }, [value]);

  useEffect(() => {
    if (!linkOpen) {
      return;
    }

    linkInputRef.current?.focus();
  }, [linkOpen]);

  useEffect(() => {
    const editor = editorRef.current;

    if (!editor) {
      return undefined;
    }

    const onSelectionChange = () => {
      const selection = window.getSelection();

      if (
        !selection ||
        !selection.anchorNode ||
        !isNodeInside(editor, selection.anchorNode)
      ) {
        setItalicActive(false);
        setLinkActive(false);
        return;
      }

      setItalicActive(
        document.queryCommandState("italic") ||
          Boolean(closestTag(selection.anchorNode, editor, "i, em")),
      );
      setLinkActive(Boolean(closestTag(selection.anchorNode, editor, "a")));
    };

    document.addEventListener("selectionchange", onSelectionChange);

    return () => {
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, []);

  function emit() {
    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    const html = editor.innerHTML === "<br>" ? "" : editor.innerHTML;
    onChange(html);
  }

  function rememberSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();

    if (!editor || !selection || selection.rangeCount === 0) {
      return null;
    }

    const range = selection.getRangeAt(0);

    if (
      !isNodeInside(editor, range.startContainer) ||
      !isNodeInside(editor, range.endContainer)
    ) {
      return null;
    }

    const saved = range.cloneRange();
    savedRangeRef.current = saved;
    return saved;
  }

  function restoreSelection() {
    const editor = editorRef.current;
    const range = savedRangeRef.current;
    const selection = window.getSelection();

    if (!editor || !range || !selection) {
      return false;
    }

    editor.focus();
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  }

  function toggleItalic() {
    const editor = editorRef.current;

    if (!editor || disabled) {
      return;
    }

    editor.focus();
    const selection = window.getSelection();

    if (
      !selection ||
      selection.rangeCount === 0 ||
      !isNodeInside(editor, selection.anchorNode)
    ) {
      return;
    }

    document.execCommand("styleWithCSS", false, false);
    document.execCommand("italic");
    setItalicActive(
      document.queryCommandState("italic") ||
        Boolean(closestTag(selection.anchorNode, editor, "i, em")),
    );
    emit();
  }

  function openLink() {
    if (disabled) {
      return;
    }

    const editor = editorRef.current;
    const range = rememberSelection();
    const anchor = range ? closestTag(range.startContainer, editor, "a") : null;

    setLinkHref(anchor?.getAttribute("href") ?? "");
    setLinkError("");
    setEditingLink(Boolean(anchor));
    setLinkOpen(true);
  }

  function applyLink() {
    const href = normalizeCaptionHref(linkHref);

    if (!href) {
      setLinkError("올바른 주소를 입력해 주세요.");
      return;
    }

    const editor = editorRef.current;

    if (!editor || !restoreSelection()) {
      setLinkError("캡션에서 글자를 선택한 뒤 적용해 주세요.");
      return;
    }

    const range = savedRangeRef.current;
    const anchor = closestTag(range.startContainer, editor, "a");

    if (anchor && (range.collapsed || anchor.contains(range.endContainer))) {
      anchor.setAttribute("href", href);
    } else if (!range.collapsed && range.toString().trim()) {
      const link = document.createElement("a");
      link.setAttribute("href", href);
      link.appendChild(range.extractContents());
      range.insertNode(link);
      savedRangeRef.current = range;
    } else {
      setLinkError("링크를 넣을 글자를 선택한 뒤 적용해 주세요.");
      return;
    }

    setLinkError("");
    setLinkOpen(false);
    emit();
  }

  function removeLink() {
    const editor = editorRef.current;
    const range = savedRangeRef.current;
    const anchor = range ? closestTag(range.startContainer, editor, "a") : null;

    if (!anchor) {
      return;
    }

    const parent = anchor.parentNode;

    while (anchor.firstChild) {
      parent.insertBefore(anchor.firstChild, anchor);
    }

    parent.removeChild(anchor);
    setLinkOpen(false);
    emit();
    editor?.focus();
  }

  function handlePaste(event) {
    event.preventDefault();
    const html = event.clipboardData?.getData("text/html") ?? "";
    const text = event.clipboardData?.getData("text/plain") ?? "";
    const clean = (html && sanitizeCaptionHtml(html)) || sanitizeCaptionHtml(text);

    if (!clean) {
      return;
    }

    const editor = editorRef.current;
    editor?.focus();
    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);

    if (!isNodeInside(editor, range.startContainer)) {
      return;
    }

    range.deleteContents();
    const template = document.createElement("template");
    template.innerHTML = clean;
    const fragment = template.content;
    const last = fragment.lastChild;
    range.insertNode(fragment);

    if (last) {
      const caret = document.createRange();
      caret.setStartAfter(last);
      caret.collapse(true);
      selection.removeAllRanges();
      selection.addRange(caret);
    }

    emit();
  }

  function handleBlur(event) {
    if (rootRef.current?.contains(event.relatedTarget)) {
      return;
    }

    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    const clean = sanitizeCaptionHtml(editor.innerHTML);

    if (editor.innerHTML !== clean) {
      editor.innerHTML = clean;
    }

    onChange(clean);
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <div className={styles.toolbar} role="toolbar" aria-label={ariaLabel}>
        <button
          type="button"
          className={`${styles.toolButton} caption`}
          aria-pressed={italicActive}
          aria-label="이탤릭"
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={toggleItalic}
        >
          <span className={styles.italicLabel}>I</span>
        </button>
        <button
          type="button"
          className={`${styles.toolButton} caption`}
          aria-pressed={linkOpen || linkActive}
          aria-label="링크"
          disabled={disabled}
          onMouseDown={(event) => {
            event.preventDefault();
            rememberSelection();
          }}
          onClick={openLink}
        >
          링크
        </button>
      </div>
      <div
        ref={editorRef}
        className={styles.editor}
        contentEditable={!disabled}
        role="textbox"
        aria-multiline="false"
        aria-label={ariaLabel}
        suppressContentEditableWarning
        onInput={emit}
        onPaste={handlePaste}
        onBlur={handleBlur}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
          }
        }}
      />
      {linkOpen ? (
        <div className={styles.linkRow}>
          <input
            ref={linkInputRef}
            className={styles.linkInput}
            type="text"
            inputMode="url"
            aria-label="링크 주소"
            placeholder="https://"
            value={linkHref}
            disabled={disabled}
            onChange={(event) => {
              setLinkHref(event.target.value);
              setLinkError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }

              if (event.key === "Escape") {
                event.preventDefault();
                setLinkOpen(false);
              }
            }}
          />
          <button
            type="button"
            className={`${styles.toolButton} caption`}
            onClick={applyLink}
            disabled={disabled}
          >
            적용
          </button>
          <button
            type="button"
            className={`${styles.toolButton} caption`}
            onClick={removeLink}
            disabled={disabled || !editingLink}
          >
            해제
          </button>
          <button
            type="button"
            className={`${styles.toolButton} caption`}
            onClick={() => setLinkOpen(false)}
          >
            취소
          </button>
          {linkError ? (
            <p className={`${styles.error} caption`}>{linkError}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
