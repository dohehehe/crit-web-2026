import { jsonError, jsonOk } from "@/lib/api/response";
import { requireAdminApi } from "@/lib/auth/requireAdminApi";
import {
  buildIssueStoragePath,
  isIncomingIssuePath,
} from "@/lib/issueUpload/buildStoragePath";
import {
  ISSUE_FILE_BUCKET,
  ISSUE_FILE_MAX_BYTES,
} from "@/lib/issueUpload/constants";
import { createAdminClient } from "@/lib/supabase/admin";

const PDF_SIGNATURE = Buffer.from("%PDF-");

async function hasPdfSignature(bucket, path) {
  const { data, error } = await bucket.download(path).asStream();

  if (error || !data) {
    throw new Error(error?.message ?? "업로드된 PDF를 확인하지 못했습니다.");
  }

  const reader = data.getReader();
  const chunks = [];
  let total = 0;

  try {
    while (total < PDF_SIGNATURE.length) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      chunks.push(Buffer.from(value));
      total += value.byteLength;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  if (total < PDF_SIGNATURE.length) {
    return false;
  }

  return PDF_SIGNATURE.equals(
    Buffer.concat(chunks).subarray(0, PDF_SIGNATURE.length)
  );
}

function storedSize(info) {
  const size = Number(info?.size);
  return Number.isFinite(size) ? size : null;
}

function isDuplicateError(error) {
  return /already exists|duplicate/i.test(error?.message ?? "");
}

export async function POST(request) {
  const authError = await requireAdminApi();
  if (authError) {
    return authError;
  }

  let incomingPath = null;
  let supabase = null;

  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return jsonError("요청 형식이 올바르지 않습니다.", 400);
    }

    if (!isIncomingIssuePath(body?.path)) {
      return jsonError("업로드된 PDF를 찾을 수 없습니다.", 400);
    }

    supabase = createAdminClient();
    incomingPath = body.path;

    const storagePath = buildIssueStoragePath(body?.name);

    if (!storagePath) {
      return jsonError("PDF 파일 이름이 올바르지 않습니다.", 400);
    }

    const bucket = supabase.storage.from(ISSUE_FILE_BUCKET);
    const { data: alreadyThere } = await bucket.exists(storagePath);

    if (alreadyThere) {
      return jsonError("같은 이름의 PDF가 이미 있습니다.", 400);
    }

    const { data: info, error: infoError } = await bucket.info(incomingPath);

    if (infoError || !info) {
      return jsonError(
        infoError?.message ?? "업로드된 PDF를 찾을 수 없습니다.",
        400
      );
    }

    const size = storedSize(info);

    if (size === null || size < PDF_SIGNATURE.length) {
      return jsonError("PDF 파일만 업로드할 수 있습니다.", 400);
    }

    if (size > ISSUE_FILE_MAX_BYTES) {
      return jsonError("PDF 파일은 50MB를 넘을 수 없습니다.", 400);
    }

    if (!(await hasPdfSignature(bucket, incomingPath))) {
      return jsonError("PDF 파일만 업로드할 수 있습니다.", 400);
    }

    const { error: moveError } = await bucket.move(incomingPath, storagePath);

    if (moveError) {
      return jsonError(
        isDuplicateError(moveError)
          ? "같은 이름의 PDF가 이미 있습니다."
          : moveError.message,
        400
      );
    }

    incomingPath = null;

    return jsonOk({
      url: storagePath,
      path: storagePath,
    });
  } catch (error) {
    return jsonError(error.message, error.status ?? 500);
  } finally {
    if (supabase && incomingPath) {
      await supabase.storage.from(ISSUE_FILE_BUCKET).remove([incomingPath]);
    }
  }
}
