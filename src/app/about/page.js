import Link from "next/link";
import { AboutSectionNav } from "@/app/about/AboutSectionNav";
import { EditorContent } from "@/components/editor/EditorContent";
import { getAuthorsByName } from "@/lib/authors/getAuthors";
import { getEditors } from "@/lib/editors/getEditors";
import { getEditorParagraphPlainText } from "@/lib/editorjs/getEditorParagraphPlainText";
import { getInfoText, getManifestoText } from "@/lib/info/getSiteInfo";
import { getAuthorPath } from "@/lib/routes/authors";
import { buildPageMetadata } from "@/lib/seo/buildPageMetadata";
import { truncatePlainText } from "@/lib/text/truncatePlainText";
import aboutProseStyles from "./aboutEditorProse.module.css";
import editorsProseStyles from "./editorsEditorProse.module.css";
import manifestoProseStyles from "./manifestoEditorProse.module.css";
import styles from "./page.module.css";

export const revalidate = 60;

export async function generateMetadata() {
  const infoText = await getInfoText();
  const description = truncatePlainText(getEditorParagraphPlainText(infoText));

  return buildPageMetadata({
    title: "크릿 소개",
    description,
    path: "/about",
  });
}

function editorHeading(editor) {
  return editor.name || editor.nameEn;
}

export default async function AboutPage() {
  const [infoText, manifestoText, editors, authors] = await Promise.all([
    getInfoText(),
    getManifestoText(),
    getEditors(),
    getAuthorsByName(),
  ]);
  const visibleEditors = editors.filter((editor) => editorHeading(editor));
  const hasIntro = Boolean(infoText || manifestoText);
  const hasAuthors = authors.length > 0;

  return (
    <main className={styles.main}>
      <article className={styles.article}>
        <div className={styles.asideSpacer} />
        {infoText ? (
          <section
            className={`${styles.contents}${manifestoText ? ` ${styles.contentsBeforeManifesto}` : ""}`}
          >
            <EditorContent contents={infoText} proseStyles={aboutProseStyles} />
          </section>
        ) : null}
      </article>

      <div className={styles.contentContainer}>
        <AboutSectionNav className={styles.aside}>
          <ul className={styles.asideList}>
            {manifestoText ? (
              <li className={styles.asideItem}>
                <a href="#about-manifesto" className={styles.asideLink}>
                  Crit.Manifesto
                </a>
              </li>
            ) : null}
            {visibleEditors.length > 0 ? (
              <li className={styles.asideItem}>
                <a href="#about-editors" className={styles.asideLink}>
                  Editors
                </a>
              </li>
            ) : null}
            {hasAuthors ? (
              <li className={styles.asideItem}>
                <a href="#about-authors" className={styles.asideLink}>
                  Contributors
                </a>
              </li>
            ) : null}
          </ul>
        </AboutSectionNav>

        <article className={styles.contentArticle}>
          {manifestoText ? (
            <section
              id="about-manifesto"
              className={`${styles.section} ${styles.manifesto}${visibleEditors.length === 0 && !hasAuthors ? ` ${styles.manifestoLast}` : ""}`}
              aria-labelledby="about-manifesto-heading"
            >
              <h2
                id="about-manifesto-heading"
                className={`${styles.sectionTitle} ${styles.manifestoTitle}`}
              >
                Crit.Manifesto
              </h2>
              <EditorContent
                contents={manifestoText}
                proseStyles={manifestoProseStyles}
              />
            </section>
          ) : null}

          {visibleEditors.length > 0 ? (
            <section
              id="about-editors"
              className={`${styles.section} ${styles.editors}${hasIntro ? "" : ` ${styles.editorsFirst}`}`}
              aria-labelledby="about-editors-heading"
            >
              <h2
                id="about-editors-heading"
                className={`${styles.sectionTitle} ${styles.editorsTitle}`}
              >
                Editors
              </h2>
              <ul className={styles.editorList}>
                {visibleEditors.map((editor) => {
                  const heading = editorHeading(editor);

                  return (
                    <li key={editor.id} className={styles.editor}>
                      <h3 className={styles.editorName}>
                        {editor.linkUrl ? (
                          <a
                            href={editor.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.editorNameLink}
                          >
                            {heading}
                          </a>
                        ) : (
                          heading
                        )}
                      </h3>
                      {editor.description ? (
                        <EditorContent
                          contents={editor.description}
                          proseStyles={editorsProseStyles}
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {hasAuthors ? (
            <section
              id="about-authors"
              className={`${styles.section} ${styles.authors}${hasIntro || visibleEditors.length > 0 ? "" : ` ${styles.authorsFirst}`}`}
              aria-labelledby="about-authors-heading"
            >
              <h2
                id="about-authors-heading"
                className={`${styles.sectionTitle} ${styles.authorsTitle}`}
              >
                Contributors
              </h2>
              <ul className={styles.authorList}>
                {authors.map((author) => (
                  <li key={author.id}>
                    <Link
                      href={getAuthorPath(author)}
                      className={styles.authorLink}
                    >
                      {author.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section
            className={styles.creditsSection}
            aria-labelledby="about-credits-heading"
          >
            <h2 id="about-credits-heading" className={styles.creditsTitle}>
              Credits
            </h2>
            <ul className={styles.creditsList}>
              <li className={styles.creditsItem}>
                <a
                  href="https://frontdoor.kr/"
                  target="_blank"
                  title="Design: front-door"
                >
                  Design: front-door
                </a>
              </li>
              <li className={styles.creditsItem}>
                <a
                  href="https://www.instagram.com/dheeeep"
                  target="_blank"
                  title="Web Development: Dohee Kwak"
                >
                  Web Development: Dohee Kwak
                </a>
              </li>
            </ul>
          </section>
        </article>
      </div>

      {!hasIntro && visibleEditors.length === 0 && !hasAuthors ? (
        <p className={`${styles.empty} caption gray-65`}>
          표시할 소개가 없습니다.
        </p>
      ) : null}
    </main>
  );
}
