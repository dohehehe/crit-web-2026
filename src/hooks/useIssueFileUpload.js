"use client";

import { useCallback } from "react";
import {
  ISSUE_FILE_MAX_BYTES,
  ISSUE_FILE_MIME,
} from "@/lib/issueUpload/constants";
import { createClient } from "@/lib/supabase/browser";

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d];

function isPdfFile(file) {
  return (
    file.type === ISSUE_FILE_MIME || file.name.toLowerCase().endsWith(".pdf")
  );
}

async function hasPdfSignature(file) {
  if (file.size < PDF_SIGNATURE.length) {
    return false;
  }

  const bytes = new Uint8Array(
    await file.slice(0, PDF_SIGNATURE.length).arrayBuffer()
  );

  return PDF_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

async function readPayload(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function useIssueFileUpload() {
  const uploadIssueFileToServer = useCallback(async (file) => {
    if (!isPdfFile(file) || !(await hasPdfSignature(file))) {
      return {
        success: false,
        error: "PDF 파일만 업로드할 수 있습니다.",
      };
    }

    if (file.size > ISSUE_FILE_MAX_BYTES) {
      return {
        success: false,
        error: "PDF 파일은 50MB를 넘을 수 없습니다.",
      };
    }

    try {
      const signResponse = await fetch("/api/upload/issue/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size }),
      });
      const signPayload = await readPayload(signResponse);

      if (!signResponse.ok || !signPayload?.ok) {
        return {
          success: false,
          error: signPayload?.error ?? "업로드 실패",
        };
      }

      const { path, token, bucket } = signPayload.data ?? {};

      if (!path || !token || !bucket) {
        return {
          success: false,
          error: "업로드 경로를 만들지 못했습니다.",
        };
      }

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .uploadToSignedUrl(path, token, file, {
          contentType: ISSUE_FILE_MIME,
        });

      if (uploadError) {
        return {
          success: false,
          error: uploadError.message ?? "업로드 실패",
        };
      }

      const response = await fetch("/api/upload/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, name: file.name }),
      });
      const payload = await readPayload(response);

      if (!response.ok || !payload?.ok) {
        return {
          success: false,
          error: payload?.error ?? "업로드 실패",
        };
      }

      return {
        success: true,
        file: payload.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message ?? "업로드 실패",
      };
    }
  }, []);

  return { uploadIssueFileToServer };
}
