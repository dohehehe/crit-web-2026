"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdminQuery } from "@/hooks/use-admin-query";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useImageUpload } from "@/hooks/useImageUpload";
import { contentsSectionHref } from "@/lib/admin/admin-routes";
import {
  parseCoverImage,
  serializeCoverImage,
} from "@/lib/issues/coverImage";
import { IssuePdfLink } from "@/components/issues/IssuePdfLink";
import {
  ISSUE_FILE_BUCKET,
  ISSUE_FILE_FOLDER,
} from "@/lib/issueUpload/constants";
import { issueFileName, parseIssueStoragePath } from "@/lib/issueUpload/fileRef";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { normalizeBlocks } from "@/lib/editorjs/normalizeBlocks";
import { fetchIssuePreviewRelated } from "@/lib/admin/fetchIssuePreviewRelated";
import {
  buildIssuePreviewRecord,
  writePostPreviewRecord,
} from "@/lib/admin/postPreview";
import { findOrCreateAuthor } from "@/lib/authors/findOrCreateAuthor";
import { AuthorInput } from "@/components/admin/shared/author/AuthorInput";
import EditorClient from "@/components/admin/shared/editor/EditorClient";
import styles from "@/components/admin/contents/issue-form.module.css";

const ISSUE_SELECT =
  "id,title,slug,issue_number,description,cover_img,file_url,is_active";

function parseDescription(description) {
  const blocks = normalizeBlocks(description);

  if (blocks.length === 0) {
    return null;
  }

  return { blocks };
}

function serializeEditorContent(savedData) {
  const blocks = normalizeBlocks(savedData);

  if (blocks.length === 0) {
    return null;
  }

  return { blocks };
}

function emptyForm() {
  return {
    title: "",
    slug: "",
    issue_number: "",
    cover_img: "",
    cover_caption_kr: "",
    file_url: "",
    is_active: false,
  };
}

function issueFilePathFromInput(value) {
  const trimmed = value.trim();

  if (!trimmed) {
    return { path: null, error: null };
  }

  const path = parseIssueStoragePath(trimmed);

  if (!path) {
    return {
      path: null,
      error: "Copy relative link로 복사한 issue/파일명.pdf 주소를 넣어 주세요.",
    };
  }

  return { path, error: null };
}

function issueStorageDashboardUrl() {
  const { url } = getPublicSupabaseEnv();

  try {
    const ref = new URL(url).hostname.split(".")[0];

    if (!ref) {
      return null;
    }

    const dashboardUrl = new URL(
      `https://supabase.com/dashboard/project/${ref}/storage/files/buckets/${ISSUE_FILE_BUCKET}`
    );
    dashboardUrl.searchParams.set("path", ISSUE_FILE_FOLDER);
    return dashboardUrl.toString();
  } catch {
    return null;
  }
}

function issueToForm(issue) {
  const cover = parseCoverImage(issue.cover_img);

  return {
    title: issue.title ?? "",
    slug: issue.slug ?? "",
    issue_number: issue.issue_number ?? "",
    cover_img: cover.url,
    cover_caption_kr: cover.captionKr,
    file_url: issue.file_url ?? "",
    is_active: Boolean(issue.is_active),
  };
}

function IssueFormFields({
  mode,
  issueId,
  initialValues,
  initialDescription,
  initialCoverAuthor,
  coverAuthorLoadError,
  listHref,
}) {
  const router = useRouter();
  const editorRef = useRef(null);
  const coverInputRef = useRef(null);
  const isEdit = mode === "edit";

  const {
    mutate: createIssue,
    isLoading: isCreating,
    error: createError,
  } = useApiMutation("POST");
  const {
    mutate: updateIssue,
    isLoading: isUpdating,
    error: updateError,
  } = useApiMutation("PATCH");
  const { uploadImageToServer } = useImageUpload();

  const [form, setForm] = useState(initialValues);
  const [coverAuthor, setCoverAuthor] = useState(initialCoverAuthor);
  const [editorError, setEditorError] = useState(null);
  const [coverError, setCoverError] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleCoverUpload(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setCoverError(null);
    setIsUploadingCover(true);

    try {
      const result = await uploadImageToServer(file);

      if (result.success && result.file?.url) {
        updateField("cover_img", result.file.url);
        return;
      }

      setCoverError(result.error ?? "커버 이미지 업로드에 실패했습니다.");
    } catch (error) {
      setCoverError(error.message ?? "커버 이미지 업로드에 실패했습니다.");
    } finally {
      setIsUploadingCover(false);
      event.target.value = "";
    }
  }

  function updateCoverAuthor(nextAuthors) {
    setCoverAuthor(nextAuthors.at(-1) ?? null);
  }

  async function resolveCoverAuthorId() {
    const name = coverAuthor?.name?.trim() ?? "";

    if (!name) {
      return null;
    }

    if (coverAuthor.id) {
      return coverAuthor.id;
    }

    return findOrCreateAuthor(name);
  }

  function updateFileUrl(value) {
    setFileError(null);
    updateField("file_url", value);
  }

  async function handlePreview() {
    setEditorError(null);
    setIsPreviewing(true);

    try {
      if (!editorRef.current?.isReady?.()) {
        throw new Error("에디터가 아직 준비되지 않았습니다.");
      }

      const savedData = await editorRef.current.save();
      const contents = serializeEditorContent(savedData);
      const filePath = issueFilePathFromInput(form.file_url);

      if (filePath.error) {
        setFileError(filePath.error);
        return;
      }

      const { posts, otherIssues } = await fetchIssuePreviewRelated({
        issueId: isEdit ? issueId : null,
        issueNumber: form.issue_number,
      });
      const record = buildIssuePreviewRecord({
        form: { ...form, file_url: filePath.path ?? "" },
        contents,
        issueId,
        posts,
        otherIssues,
        coverAuthorId: coverAuthor?.id ?? "",
      });

      writePostPreviewRecord(record);
      window.open("/preview/issue", "_blank", "noopener,noreferrer");
    } catch (error) {
      setEditorError(error.message ?? "미리보기를 열지 못했습니다.");
    } finally {
      setIsPreviewing(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setEditorError(null);

    let description = null;

    try {
      if (!editorRef.current?.isReady?.()) {
        throw new Error("에디터가 아직 준비되지 않았습니다.");
      }

      const savedData = await editorRef.current.save();
      description = serializeEditorContent(savedData);
    } catch (error) {
      setEditorError(error.message ?? "에디터 내용을 저장하지 못했습니다.");
      return;
    }

    const filePath = issueFilePathFromInput(form.file_url);

    if (filePath.error) {
      setFileError(filePath.error);
      return;
    }

    let coverAuthorId = null;

    try {
      coverAuthorId = await resolveCoverAuthorId();
    } catch (error) {
      setCoverError(error.message ?? "기여자를 저장하지 못했습니다.");
      return;
    }

    const payload = {
      title: form.title.trim() || null,
      slug: form.slug.trim() || null,
      issue_number: form.issue_number.trim() || null,
      description,
      cover_img: serializeCoverImage({
        url: form.cover_img,
        captionKr: form.cover_caption_kr,
        authorId: coverAuthorId ?? "",
      }),
      file_url: filePath.path,
      is_active: form.is_active,
    };

    try {
      if (isEdit) {
        await updateIssue(`issues/${issueId}`, payload);
      } else {
        await createIssue("issues", payload);
      }

      router.push(listHref);
    } catch {
      // mutation error state handles display
    }
  }

  const isSaving = isCreating || isUpdating;
  const isBusy = isSaving || isPreviewing;
  const submitError = createError ?? updateError;
  const storageDashboardUrl = issueStorageDashboardUrl();
  const parsedFilePath = parseIssueStoragePath(form.file_url);

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.section}>
        <h2 className={`${styles.sectionTitle} p-bold`}>기본 정보</h2>

        <label className={styles.field}>
          <span className="caption">Vol. (Issue Number)</span>
          <input
            className={styles.input}
            type="text"
            value={form.issue_number}
            onChange={(event) =>
              updateField("issue_number", event.target.value)
            }
            placeholder="예: 12"
          />
        </label>

        <label className={styles.field}>
          <span className="caption">제목</span>
          <input
            className={styles.input}
            type="text"
            value={form.title}
            onChange={(event) => updateField("title", event.target.value)}
            required
          />
        </label>

        <label className={styles.field}>
          <span className="caption">영문 제목</span>
          <span className="caption gray-65">
            (영문 제목은 주소창의 URL에 사용됩니다.)
          </span>
          <input
            className={styles.input}
            type="text"
            value={form.slug}
            onChange={(event) => updateField("slug", event.target.value)}
          />
        </label>

        <label className={styles.checkboxField}>
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) => updateField("is_active", event.target.checked)}
          />
          <span className="caption">활성 (공개)</span>
        </label>
      </div>

      <div className={styles.section}>
        <h2 className={`${styles.sectionTitle} p-bold`}>콘텐츠</h2>

        <div className={styles.field}>
          <span className="caption">표지 이미지</span>
          <input
            ref={coverInputRef}
            className={styles.hiddenFileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleCoverUpload}
          />
          <button
            type="button"
            className={`${styles.coverButton} caption`}
            onClick={() => coverInputRef.current?.click()}
            disabled={isUploadingCover || isBusy}
          >
            {isUploadingCover
              ? "업로드 중…"
              : form.cover_img
                ? "이미지 변경"
                : "이미지 추가"}
          </button>
          {form.cover_img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={form.cover_img}
              alt="커버 미리보기"
              className={styles.coverPreview}
            />
          ) : null}
          <label className={styles.field}>
            <span className="caption">캡션</span>
            <input
              className={styles.input}
              type="text"
              value={form.cover_caption_kr}
              onChange={(event) =>
                updateField("cover_caption_kr", event.target.value)
              }
              disabled={isBusy}
            />
          </label>
          <div className={styles.field}>
            <span className="caption">연결할 기여자</span>
            <AuthorInput
              value={coverAuthor ? [coverAuthor] : []}
              onChange={updateCoverAuthor}
              disabled={isBusy}
              placeholder="기여자 검색..."
              createGuide="새 기여자는 Enter 두 번으로 등록"
              createGuideDetail="(조합 확정 → 기여자 추가)"
            />
            {coverAuthorLoadError ? (
              <p className={`${styles.error} caption`}>{coverAuthorLoadError}</p>
            ) : null}
          </div>
          {coverError && (
            <p className={`${styles.error} caption`}>{coverError}</p>
          )}
        </div>

        <div className={styles.field}>
          <span className="caption">PDF 파일</span>
          <span className="caption gray-65">
            file 버킷의 issue 폴더에 PDF를 올린 뒤, Copy relative link로 복사한
            issue/파일명.pdf 주소를 붙여넣습니다.
          </span>
          {storageDashboardUrl ? (
            <a
              className={`${styles.coverButton} caption`}
              href={storageDashboardUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Storage에서 올리기
            </a>
          ) : null}
          <input
            className={styles.input}
            type="text"
            value={form.file_url}
            onChange={(event) => updateFileUrl(event.target.value)}
            placeholder="issue/파일명.pdf"
            disabled={isBusy}
          />
          {parsedFilePath ? (
            <div className={styles.fileRow}>
              <IssuePdfLink
                fileUrl={parsedFilePath}
                className={`${styles.fileLink} caption`}
              >
                {issueFileName(parsedFilePath)}
              </IssuePdfLink>
              <button
                type="button"
                className={`${styles.fileRemove} caption`}
                onClick={() => updateFileUrl("")}
                disabled={isBusy}
              >
                제거
              </button>
            </div>
          ) : null}
          {fileError && (
            <p className={`${styles.error} caption`}>{fileError}</p>
          )}
        </div>

        <div className={styles.field}>
          <span className="caption">소개</span>
          <EditorClient ref={editorRef} data={initialDescription} />
          {editorError && (
            <p className={`${styles.error} caption`}>{editorError}</p>
          )}
        </div>
      </div>

      {submitError && (
        <p className={`${styles.error} caption`}>
          저장하지 못했습니다: {submitError.message}
        </p>
      )}

      <div className={styles.actions}>
        <button
          type="submit"
          className={`${styles.submitButton} caption`}
          disabled={isBusy}
        >
          {isSaving ? "저장 중…" : isEdit ? "수정 저장" : "생성"}
        </button>
        <button
          type="button"
          className={`${styles.previewButton} caption`}
          onClick={handlePreview}
          disabled={isBusy}
        >
          {isPreviewing ? "미리보기 여는 중…" : "미리보기"}
        </button>
        <Link
          href={listHref}
          className={`${styles.cancelButton} caption`}
        >
          취소
        </Link>
      </div>
    </form>
  );
}

export function IssueForm({ mode, issueId, sectionId }) {
  const isEdit = mode === "edit";

  const {
    data: issueData,
    isLoading: issueLoading,
    error: issueError,
  } = useAdminQuery(`issues/${issueId}`, {
    params: { select: ISSUE_SELECT },
    enabled: isEdit && Boolean(issueId),
  });

  const coverAuthorId = parseCoverImage(issueData?.cover_img).authorId;
  const {
    data: coverAuthorData,
    error: coverAuthorError,
  } = useAdminQuery(coverAuthorId ? `authors/${coverAuthorId}` : "", {
    params: { select: "id,name" },
    enabled: Boolean(coverAuthorId),
  });
  const coverAuthorPending =
    Boolean(coverAuthorId) && !coverAuthorData && !coverAuthorError;

  if ((isEdit && issueLoading) || coverAuthorPending) {
    return (
      <p className={`${styles.status} caption gray-65`}>이슈 불러오는 중…</p>
    );
  }

  if (isEdit && issueError) {
    return (
      <p className={`${styles.error} caption`}>
        이슈를 불러오지 못했습니다: {issueError.message}
      </p>
    );
  }

  if (isEdit && !issueData) {
    return null;
  }

  const initialValues = isEdit ? issueToForm(issueData) : emptyForm();
  const initialDescription = isEdit
    ? parseDescription(issueData.description)
    : null;
  const initialCoverAuthor = coverAuthorData?.id
    ? {
        id: coverAuthorData.id,
        name: coverAuthorData.name?.trim() || "이름 없음",
      }
    : null;
  const formKey = isEdit ? issueId : "new";

  return (
    <IssueFormFields
      key={formKey}
      mode={mode}
      issueId={issueId}
      initialValues={initialValues}
      initialDescription={initialDescription}
      initialCoverAuthor={initialCoverAuthor}
      coverAuthorLoadError={
        coverAuthorError
          ? `연결된 기여자를 불러오지 못했습니다: ${coverAuthorError.message}`
          : null
      }
      listHref={contentsSectionHref(sectionId)}
    />
  );
}
