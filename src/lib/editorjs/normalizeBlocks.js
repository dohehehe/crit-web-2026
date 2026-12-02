import { normalizeHeadingHtml } from "@/lib/editorjs/normalizeHeadingHtml";

function normalizeHeaderBlock(block) {
  if (block?.type !== "header") {
    return block;
  }

  const level = Number(block.data?.level) || 2;

  if (level !== 2 && level !== 3) {
    return block;
  }

  const text = normalizeHeadingHtml(block.data?.text ?? "");

  if (text === (block.data?.text ?? "")) {
    return block;
  }

  return {
    ...block,
    data: {
      ...block.data,
      text,
    },
  };
}

function normalizeBlockList(blocks) {
  return blocks.map(normalizeHeaderBlock);
}

export function normalizeBlocks(contents) {
  if (!contents) {
    return [];
  }

  if (Array.isArray(contents)) {
    return normalizeBlockList(contents);
  }

  if (Array.isArray(contents.blocks)) {
    return normalizeBlockList(contents.blocks);
  }

  if (typeof contents === "object" && contents.body) {
    const text = String(contents.body).trim();

    if (!text) {
      return [];
    }

    return [{ type: "paragraph", data: { text } }];
  }

  return [];
}

export function normalizeEditorData(contents) {
  const blocks = normalizeBlocks(contents);

  if (blocks.length === 0) {
    return undefined;
  }

  return { blocks };
}