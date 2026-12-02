const KEPT_FONT_FAMILIES = [
  { token: "Noto Serif KR", family: '"Noto Serif KR", serif' },
  { token: "Libre Caslon Text", family: '"Libre Caslon Text", serif' },
];

const TAG_PATTERN = /^<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^<>]*\/?>$/;

function keptFontFamily(token) {
  const style = /style\s*=\s*(["'])([\s\S]*?)\1/i.exec(token);
  const value = style?.[2] ?? "";
  const match = KEPT_FONT_FAMILIES.find((item) => value.includes(item.token));

  return match?.family ?? null;
}

function isFootnoteSup(token) {
  return /data-tune\s*=\s*["']footnotes["']/i.test(token);
}

export function normalizeHeadingHtml(html) {
  if (!html) {
    return "";
  }

  const value = String(html);
  let result = "";
  let index = 0;
  let footnoteDepth = 0;
  const fontFamilies = [];

  while (index < value.length) {
    const open = value.indexOf("<", index);

    if (open === -1) {
      result += value.slice(index);
      break;
    }

    result += value.slice(index, open);
    const close = value.indexOf(">", open + 1);

    if (close === -1) {
      result += value.slice(open);
      break;
    }

    const token = value.slice(open, close + 1);
    const match = TAG_PATTERN.exec(token);
    index = close + 1;

    if (!match) {
      continue;
    }

    const name = match[1].toLowerCase();
    const isClose = token.startsWith("</");

    if (name === "sup" && !isClose && isFootnoteSup(token)) {
      footnoteDepth += 1;
      result += token;
      continue;
    }

    if (name === "sup" && isClose && footnoteDepth > 0) {
      footnoteDepth -= 1;
      result += "</sup>";
      continue;
    }

    if (footnoteDepth > 0) {
      continue;
    }

    if (name === "br") {
      result += "<br>";
      continue;
    }

    if (name === "span" || name === "font") {
      if (isClose) {
        if (fontFamilies.pop()) {
          result += "</span>";
        }

        continue;
      }

      const family = keptFontFamily(token);
      fontFamilies.push(family);

      if (family) {
        result += `<span style='font-family: ${family}'>`;
      }
    }
  }

  return result;
}

export function isFixedHeadingElement(node) {
  const element = node instanceof Element ? node : node?.parentElement;

  return Boolean(element?.closest("h2, h3"));
}
