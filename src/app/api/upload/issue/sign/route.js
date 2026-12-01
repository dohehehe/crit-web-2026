import { jsonError, jsonOk } from "@/lib/api/response";
import { requireAdminApi } from "@/lib/auth/requireAdminApi";
import {
  buildIncomingIssuePath,
  buildIssueStoragePath,
  isIncomingIssuePath,
} from "@/lib/issueUpload/buildStoragePath";
import {
  ISSUE_FILE_BUCKET,
  ISSUE_FILE_MAX_BYTES,
} from "@/lib/issueUpload/constants";
import { createAdminClient } from "@/lib/supabase/admin";

const PDF_SIGNATURE_LENGTH = 5;

function declaredSize(value) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return null;
  }

  return value;
}

export async function POST(request) {
  const authError = await requireAdminApi();
  if (authError) {
    return authError;
  }

  try {
    const body = await request.json();
    const storagePath = buildIssueStoragePath(body?.name);
    const size = declaredSize(body?.size);

    if (!storagePath || size === null) {
      return jsonError("요청 형식이 올바르지 않습니다.", 400);
    }

    if (size < PDF_SIGNATURE_LENGTH) {
      return jsonError("PDF 파일만 업로드할 수 있습니다.", 400);
    }

    if (size > ISSUE_FILE_MAX_BYTES) {
      return jsonError("PDF 파일은 50MB를 넘을 수 없습니다.", 400);
    }

    const supabase = createAdminClient();
    const bucket = supabase.storage.from(ISSUE_FILE_BUCKET);
    const { data: alreadyThere } = await bucket.exists(storagePath);

    if (alreadyThere) {
      return jsonError("같은 이름의 PDF가 이미 있습니다.", 400);
    }

    const path = buildIncomingIssuePath();
    const { data, error } = await bucket.createSignedUploadUrl(path);

    if (error || !data?.token || !isIncomingIssuePath(path)) {
      return jsonError(
        error?.message ?? "업로드 경로를 만들지 못했습니다.",
        400
      );
    }

    return jsonOk({
      path,
      token: data.token,
      bucket: ISSUE_FILE_BUCKET,
    });
  } catch (error) {
    return jsonError(error.message, error.status ?? 500);
  }
}
