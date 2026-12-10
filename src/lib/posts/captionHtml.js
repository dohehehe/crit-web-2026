import {
  editorHtmlToPlainText,
  renderEditorHtml,
} from "@/lib/editorjs/renderEditorHtml";

const TAG_PATTERN = /^<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)\/?>$/;
const HREF_PATTERN =
  /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;
const BLOCK_TAGS = new Set([
  "br",
  "div",
  "p",
  "li",
  "ul",
  "ol",
  "blockquote",
  "tr",
  "section",
  "figure",
  "figcaption",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
]);

function decodeHref(value) {
  return value.replace(
    /&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/gi,
    (entity, body) => {
      const lower = body.toLowerCase();

      if (lower === "amp") return "&";
      if (lower === "lt") return "<";
      if (lower === "gt") return ">";
      if (lower === "quot") return '"';
      if (lower === "apos") return "'";

      const hex = lower.startsWith("#x");
      const code = hex
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10);

      if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) {
        return entity;
      }

      return String.fromCodePoint(code);
    },
  );
}

function escapeAttr(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function readHref(attrs) {
  const match = HREF_PATTERN.exec(attrs ?? "");

  if (!match) {
    return "";
  }

  return decodeHref((match[1] ?? match[2] ?? match[3] ?? "").trim());
}

export function isSafeCaptionHref(href) {
  const value = String(href ?? "").trim();

  if (!value || /[\u0000-\u001F\s<>"']/.test(value)) {
    return false;
  }

  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }

  return /^(https?:|mailto:|tel:)/i.test(value);
}

export function normalizeCaptionHref(input) {
  const value = String(input ?? "").trim();

  if (!value) {
    return "";
  }

  if (isSafeCaptionHref(value)) {
    return value;
  }

  if (/^[a-z0-9.-]+\.[a-z]{2,}([/?#].*)?$/i.test(value)) {
    const withProtocol = `https://${value}`;
    return isSafeCaptionHref(withProtocol) ? withProtocol : "";
  }

  return "";
}

function isItalicSpan(tag, attrs) {
  return tag === "span" && /font-style\s*:\s*(italic|oblique)/i.test(attrs ?? "");
}

function rebuildCaptionHtml(html) {
  const value = String(html ?? "");
  let result = "";
  let index = 0;
  let unsafeAnchorDepth = 0;
  const spanStack = [];

  const appendText = (text) => {
    result += text.replace(/\u00A0/g, " ").replace(/&nbsp;/gi, " ");
  };

  const appendBreak = () => {
    if (result.length > 0 && !/\s$/.test(result)) {
      result += " ";
    }
  };

  while (index < value.length) {
    const open = value.indexOf("<", index);

    if (open === -1) {
      appendText(value.slice(index));
      break;
    }

    appendText(value.slice(index, open));
    const close = value.indexOf(">", open + 1);

    if (close === -1) {
      appendText(value.slice(open));
      break;
    }

    const token = value.slice(open, close + 1);
    index = close + 1;

    if (token.startsWith("<!")) {
      continue;
    }

    const match = TAG_PATTERN.exec(token);

    if (!match) {
      appendText(token);
      continue;
    }

    const rawName = match[1].toLowerCase();
    const attrs = match[2] ?? "";
    const closing = token.startsWith("</");

    if (closing) {
      if (rawName === "span") {
        if (spanStack.pop() === "i") {
          result += "</i>";
        }
        continue;
      }

      if (rawName === "a") {
        if (unsafeAnchorDepth > 0) {
          unsafeAnchorDepth -= 1;
        } else {
          result += "</a>";
        }
        continue;
      }

      if (rawName === "i" || rawName === "em") {
        result += `</${rawName}>`;
        continue;
      }

      if (BLOCK_TAGS.has(rawName)) {
        appendBreak();
      }

      continue;
    }

    if (rawName === "span") {
      if (isItalicSpan(rawName, attrs)) {
        spanStack.push("i");
        result += "<i>";
      } else {
        spanStack.push("skip");
      }
      continue;
    }

    if (rawName === "i" || rawName === "em") {
      result += `<${rawName}>`;
      continue;
    }

    if (rawName === "a") {
      const href = readHref(attrs);

      if (unsafeAnchorDepth > 0 || !isSafeCaptionHref(href)) {
        unsafeAnchorDepth += 1;
      } else {
        result += `<a href="${escapeAttr(href)}">`;
      }
      continue;
    }

    if (BLOCK_TAGS.has(rawName)) {
      appendBreak();
    }
  }

  return result.replace(/[ \t]{2,}/g, " ").trim();
}

export function renderCaptionHtml(html) {
  if (!html) {
    return "";
  }

  return renderEditorHtml(rebuildCaptionHtml(html));
}

export function sanitizeCaptionHtml(html) {
  const rendered = renderCaptionHtml(html);

  if (!editorHtmlToPlainText(rendered)) {
    return "";
  }

  return rendered;
}
