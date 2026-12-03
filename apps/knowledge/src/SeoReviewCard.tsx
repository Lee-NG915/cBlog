import { useMemo, useState } from "react";
import {
  evaluateArticleSeo,
  type ArticleSeoReport,
  type PeerArticleCandidate,
  type SeoDimensionStatus,
} from "@cblog/ui/seo-review";
import type { Group, Note } from "./types";
import type { PublishingState } from "./publishing";

function safeParseTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((item) => String(item).trim()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

function statusMark(status: SeoDimensionStatus): string {
  if (status === "pass") return "✓";
  if (status === "warn") return "△";
  return "✕";
}

export function useNoteSeoReport(
  note: Note,
  groups: Group[],
  notes?: Note[],
  publishingState?: PublishingState | null,
): ArticleSeoReport {
  return useMemo(() => {
    const topic = groups.find((g) => g.id === note.topic_id);
    const liveIds = new Set(
      (publishingState?.live ?? []).map((item) => item.id),
    );
    const liveSelf = publishingState?.live.find((item) => item.id === note.id);
    const effectiveSlug = liveSelf?.route
      ? liveSelf.route.split("/").pop() || note.slug
      : note.slug;

    const peerPosts: PeerArticleCandidate[] = (notes ?? [])
      .filter(
        (n) =>
          n.id !== note.id &&
          !n.deleted_at &&
          n.state !== "archived" &&
          (publishingState ? liveIds.has(n.id) : n.visibility === "public"),
      )
      .map((n) => ({
        slug: n.slug || n.id,
        title: n.title,
        href: `/#note=${n.id}`,
        categorySlug: n.topic_id,
        tags: safeParseTags(n.tags),
      }));

    return evaluateArticleSeo({
      title: note.title,
      slug: effectiveSlug,
      excerpt: note.excerpt,
      body: note.body,
      categorySlug: note.topic_id,
      categoryName: topic?.name,
      tags: safeParseTags(note.tags),
      date: note.display_published_at || liveSelf?.publishedAt || null,
      updatedAt: note.content_updated_at || note.updated_at || null,
      peerPosts,
    });
  }, [note, groups, notes, publishingState]);
}

export function SeoReviewCard({
  note,
  groups,
  notes,
  publishingState,
  compact = false,
  onOpenSettings,
  onInsertLink,
  onEditNote,
  onClose,
}: {
  note: Note;
  groups: Group[];
  notes?: Note[];
  publishingState?: PublishingState | null;
  compact?: boolean;
  onOpenSettings?: () => void;
  onInsertLink?: (markdownSnippet: string) => void;
  onEditNote?: () => void;
  onClose?: () => void;
}) {
  const report = useNoteSeoReport(note, groups, notes, publishingState);
  const [copiedHref, setCopiedHref] = useState("");

  function copySnippet(href: string, snippet: string) {
    void navigator.clipboard?.writeText(snippet);
    setCopiedHref(href);
    window.setTimeout(() => {
      setCopiedHref((prev) => (prev === href ? "" : prev));
    }, 1800);
  }

  if (compact) {
    const topActions = report.priorityActions.slice(0, 3);
    return (
      <section className="seo-review-card compact" aria-label="发布前 SEO 审查">
        <div className="seo-card-head">
          <div>
            <strong>发布前 SEO 审查</strong>
            <small>
              净正文 {report.metrics.proseChars} 字 · 二级标题{" "}
              {report.metrics.h2Count} · 站内内链{" "}
              {report.metrics.internalLinkCount}
            </small>
          </div>
          <span className={`seo-score-pill grade-${report.grade}`}>
            {report.score} 分 · {report.gradeLabel}
          </span>
        </div>
        {topActions.length > 0 ? (
          <ul className="seo-compact-actions">
            {topActions.map((item, idx) => (
              <li key={`${item.dimensionId}-${idx}`}>
                <span className={`seo-prio prio-${item.priority}`}>
                  {item.priority === "high"
                    ? "优先"
                    : item.priority === "medium"
                      ? "建议"
                      : "可选"}
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="seo-pass-note">
            标题意图、搜索摘要、目录层级与内链指标均已达标，可直接发布。
          </p>
        )}
        {onEditNote && topActions.length > 0 && (
          <div className="seo-compact-foot">
            <button type="button" className="quiet" onClick={onEditNote}>
              返回编辑器继续优化
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="seo-review-card" aria-label="SEO 审查面板">
      <div className="seo-card-head">
        <div>
          <h2>SEO 审查</h2>
          <small>
            {report.mode === "lifestyle" ? "生活手记轻量口径" : "技术/专题检索口径"}
          </small>
        </div>
        <span className={`seo-score-pill grade-${report.grade}`}>
          {report.score} / 100
        </span>
      </div>

      <p className="seo-grade-summary">
        当前评级：<strong>{report.gradeLabel}</strong>（净正文{" "}
        {report.metrics.proseChars} 字 · H2 {report.metrics.h2Count} 节 · 内链{" "}
        {report.metrics.internalLinkCount} 处）
      </p>

      {!(note.excerpt ?? "").trim() && onOpenSettings && (
        <button
          type="button"
          className="quiet seo-jump-btn"
          onClick={onOpenSettings}
        >
          去「文章设置」填写搜索摘要（+12 分）
        </button>
      )}

      <div className="seo-dim-list">
        {report.dimensions.map((dim) => (
          <div key={dim.id} className={`seo-dim-item status-${dim.status}`}>
            <div className="seo-dim-top">
              <span className="seo-dim-mark" aria-hidden="true">
                {statusMark(dim.status)}
              </span>
              <span className="seo-dim-label">{dim.label}</span>
              <span className="seo-dim-score">
                {dim.score}/{dim.maxScore}
              </span>
            </div>
            <p className="seo-dim-summary">{dim.summary}</p>
            {dim.suggestion && (
              <p className="seo-dim-suggestion">{dim.suggestion}</p>
            )}
          </div>
        ))}
      </div>

      {report.suggestedInternalLinks.length > 0 && (
        <div className="seo-links-box">
          <h3>推荐补充的站内内链</h3>
          <small>仅推荐已上线文章，发布时自动重写为公开博客永久路径。</small>
          {report.suggestedInternalLinks.map((link) => (
            <div key={link.href} className="seo-link-item">
              <div className="seo-link-meta">
                <strong>{link.title}</strong>
                <span>{link.reason}</span>
              </div>
              <div className="seo-link-btns">
                {onInsertLink && (
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => onInsertLink(link.markdownSnippet)}
                  >
                    插入正文
                  </button>
                )}
                <button
                  type="button"
                  className="quiet"
                  onClick={() => copySnippet(link.href, link.markdownSnippet)}
                >
                  {copiedHref === link.href ? "已复制" : "复制"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {onClose && (
        <button type="button" className="quiet" onClick={onClose}>
          收起审查
        </button>
      )}
    </div>
  );
}
