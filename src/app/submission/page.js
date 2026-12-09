import { EditorContent } from "@/components/editor/EditorContent";
import { getEditorParagraphPlainText } from "@/lib/editorjs/getEditorParagraphPlainText";
import { getSubmissionText } from "@/lib/info/getSiteInfo";
import { buildPageMetadata } from "@/lib/seo/buildPageMetadata";
import { truncatePlainText } from "@/lib/text/truncatePlainText";
import styles from "@/app/submission/page.module.css";
import proseStyles from "@/app/submission/submissionEditorProse.module.css";

export const revalidate = 60;

export async function generateMetadata() {
  const submissionText = await getSubmissionText();
  const description = truncatePlainText(
    getEditorParagraphPlainText(submissionText)
  );

  return buildPageMetadata({
    title: "투고",
    description,
    path: "/submission",
  });
}

export default async function SubmissionPage() {
  const submissionText = await getSubmissionText();

  return (
    <main className={styles.main}>
      <div className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.title}>투고 안내</h1>
        </header>
        {submissionText ? (
          <EditorContent
            contents={submissionText}
            compact
            proseStyles={proseStyles}
          />
        ) : (
          <p className="caption gray-65">표시할 내용이 없습니다.</p>
        )}
      </div>
    </main>
  );
}
