export function getCoverImageUrl(value) {
  if (typeof value === "string") {
    return value.trim() || null;
  }

  if (value && typeof value === "object" && typeof value.url === "string") {
    return value.url.trim() || null;
  }

  return null;
}

export function getCoverAuthorId(value) {
  if (!value || typeof value !== "object" || typeof value.author_id !== "string") {
    return "";
  }

  return value.author_id.trim();
}

export function parseCoverImage(value) {
  return {
    url: getCoverImageUrl(value) ?? "",
    captionKr: typeof value?.caption_kr === "string" ? value.caption_kr : "",
    authorId: getCoverAuthorId(value),
  };
}

export function serializeCoverImage({ url, captionKr = "", authorId = "" }) {
  const trimmedUrl = url?.trim() ?? "";

  if (!trimmedUrl) {
    return null;
  }

  return {
    url: trimmedUrl,
    caption_kr: captionKr.trim(),
    author_id: authorId.trim() || null,
  };
}
