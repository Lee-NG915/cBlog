"use client";
import { SelectField } from "@cblog/ui";
import {
  evaluateArticleSeo,
  type PeerArticleCandidate,
  type SeoDimensionStatus,
} from "@cblog/ui/seo-review";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PostMeta } from "@cblog/core";
import MarkdownEditor from "@/components/MarkdownEditor";
import { fetchJson } from "@/lib/api";
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes-guard";

/**
 * 详情响应：id 可能是数字或 uuid 字符串；pg 模式没有 filePath；
 * version 用于乐观并发控制（pg 模式提供）。
 */
type PostDetail = Omit<PostMeta, "id" | "filePath"> & {
  id: number | string;
  filePath?: string;
  content: string;
  version?: number;
};

interface CategoryOption {
  id: number | string;
  slug: string;
  name: string;
  description: string;
  postCount: number;
}

/** fetchJson 只暴露 message：按 message 识别乐观锁冲突（409） */
function isVersionConflict(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return message.includes("版本") || message.includes("VERSION_CONFLICT");
}

const STATUS_LABELS: Record<PostMeta["status"], string> = {
  draft: "草稿",
  published: "已发布",
  archived: "已归档",
};

/** 状态机：当前状态 → 可执行操作 */
const STATUS_ACTIONS: Record<
  PostMeta["status"],
  { label: string; next: PostMeta["status"] }[]
> = {
  draft: [{ label: "发布", next: "published" }],
  published: [
    { label: "转草稿", next: "draft" },
    { label: "归档", next: "archived" },
  ],
  archived: [
    { label: "恢复为草稿", next: "draft" },
    { label: "直接发布", next: "published" },
  ],
};

export default function PostEditorPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const postId = params.id;

  const [post, setPost] = useState<PostDetail | null>(null);
  const [assetUrlMap, setAssetUrlMap] = useState<
    Record<string, string> | undefined
  >(undefined);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);

  // 表单字段
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [content, setContent] = useState("");

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusChanging, setStatusChanging] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [savedHint, setSavedHint] = useState(false);
  const [peerPosts, setPeerPosts] = useState<PeerArticleCandidate[]>([]);
  const [seoPanelOpen, setSeoPanelOpen] = useState(false);
  const [publishReviewOpen, setPublishReviewOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState("");

  const dirtyRef = useRef(false);
  const savedHintTimerRef = useRef<number | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useUnsavedChangesGuard(dirty);

  const loadPost = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent) setLoading(true);
      setError("");
      setConflict(false);
      try {
        const data = await fetchJson<{
          post: PostDetail;
          assetUrlMap?: Record<string, string>;
        }>(`/api/v1/admin/posts/${postId}`);
        const detail = data.post;
        setPost(detail);
        setAssetUrlMap(data.assetUrlMap);
        setTitle(detail.title);
        setDate(detail.date);
        setUpdatedAt(detail.updatedAt ?? "");
        setExcerpt(detail.excerpt);
        setTagsText(detail.tags.join(", "));
        setCoverImage(detail.coverImage ?? "");
        setCategorySlug(detail.categorySlug);
        setContent(detail.content);
        setDirty(false);
      } catch (err) {
        setPost(null);
        setError(err instanceof Error ? err.message : "文章加载失败");
      } finally {
        setLoading(false);
      }
    },
    [postId]
  );

  useEffect(() => {
    void loadPost();
  }, [loadPost]);

  useEffect(() => {
    fetchJson<{ categories: CategoryOption[] }>("/api/v1/admin/categories")
      .then((data) => setCategories(data.categories))
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "分类加载失败")
      );
  }, []);

  useEffect(() => {
    fetchJson<{ posts: PostMeta[] }>("/api/v1/admin/posts?status=published")
      .then((data) => {
        if (!Array.isArray(data?.posts)) return;
        setPeerPosts(
          data.posts.map((item) => ({
            slug: item.slug,
            title: item.title,
            categorySlug: item.categorySlug,
            tags: item.tags,
          }))
        );
      })
      .catch(() => {
        // 相关文章内链推荐失败不阻塞正文编辑
      });
  }, []);

  const seoReport = useMemo(() => {
    const parsedTags = tagsText
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean);
    const activeCategory = categories.find(
      (item) => item.slug === categorySlug
    );
    return evaluateArticleSeo({
      title,
      slug: post?.slug ?? null,
      excerpt,
      body: content,
      categorySlug,
      categoryName: activeCategory?.name ?? null,
      tags: parsedTags,
      date,
      updatedAt: updatedAt.trim() === "" ? null : updatedAt.trim(),
      coverImage: coverImage.trim() === "" ? null : coverImage.trim(),
      peerPosts,
    });
  }, [
    title,
    post?.slug,
    excerpt,
    content,
    categorySlug,
    categories,
    tagsText,
    date,
    updatedAt,
    coverImage,
    peerPosts,
  ]);

  const handleSave = useCallback(async () => {
    if (!post || saving) return;
    setSaving(true);
    setError("");
    setConflict(false);
    try {
      await fetchJson<{ ok: boolean }>(`/api/v1/admin/posts/${String(post.id)}`, {
        method: "PUT",
        body: JSON.stringify({
          title,
          date,
          updatedAt: updatedAt.trim() === "" ? null : updatedAt.trim(),
          excerpt,
          tags: tagsText
            .split(/[,，]/)
            .map((tag) => tag.trim())
            .filter(Boolean),
          coverImage: coverImage.trim() === "" ? null : coverImage.trim(),
          categorySlug,
          content,
          ...(post.version !== undefined
            ? { expectedVersion: post.version }
            : {}),
        }),
      });
      setDirty(false);
      setSavedHint(true);
      if (savedHintTimerRef.current !== null) {
        window.clearTimeout(savedHintTimerRef.current);
      }
      savedHintTimerRef.current = window.setTimeout(
        () => setSavedHint(false),
        2000
      );
      // 重新 GET 拿最新 version（避免下次保存被乐观锁拒绝）
      await loadPost({ silent: true });
    } catch (err) {
      if (isVersionConflict(err)) {
        setConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "保存失败");
      }
    } finally {
      setSaving(false);
    }
  }, [
    post,
    saving,
    title,
    date,
    updatedAt,
    excerpt,
    tagsText,
    coverImage,
    categorySlug,
    content,
    loadPost,
  ]);

  const saveRef = useRef(handleSave);
  useEffect(() => {
    saveRef.current = handleSave;
  }, [handleSave]);

  // Cmd/Ctrl+S 保存
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveRef.current();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (savedHintTimerRef.current !== null) {
        window.clearTimeout(savedHintTimerRef.current);
      }
    };
  }, []);

  async function executeStatusChange(next: PostMeta["status"]) {
    if (!post || statusChanging) return;
    setStatusChanging(true);
    setError("");
    setConflict(false);
    try {
      await fetchJson<{ ok: boolean }>(
        `/api/v1/admin/posts/${String(post.id)}/status`,
        {
          method: "POST",
          body: JSON.stringify({
            status: next,
            ...(post.version !== undefined
              ? { expectedVersion: post.version }
              : {}),
          }),
        }
      );
      await loadPost();
    } catch (err) {
      if (isVersionConflict(err)) {
        setConflict(true);
      } else {
        setError(err instanceof Error ? err.message : "状态更新失败");
      }
    } finally {
      setStatusChanging(false);
    }
  }

  function handleStatusChange(next: PostMeta["status"]) {
    if (!post || statusChanging) return;
    if (
      dirtyRef.current &&
      !window.confirm("当前有未保存的修改，切换状态将重新加载并丢失修改，是否继续？")
    ) {
      return;
    }
    if (next === "published") {
      setPublishReviewOpen(true);
      return;
    }
    void executeStatusChange(next);
  }

  function copyLinkSnippet(slug: string, snippet: string) {
    void navigator.clipboard?.writeText(snippet);
    setCopiedSlug(slug);
    window.setTimeout(() => {
      setCopiedSlug((prev) => (prev === slug ? "" : prev));
    }, 1800);
  }

  function appendInternalLink(snippet: string) {
    const suffix = content.endsWith("\n") || content.length === 0 ? "" : "\n";
    setContent(`${content}${suffix}\n延伸阅读：${snippet}\n`);
    setDirty(true);
  }

  async function handleDelete() {
    if (!post) return;
    if (!window.confirm("确认删除？文件将移入回收站")) return;
    setError("");
    try {
      await fetchJson<{ ok: boolean }>(
        `/api/v1/admin/posts/${String(post.id)}`,
        {
          method: "DELETE",
        }
      );
      setDirty(false);
      dirtyRef.current = false;
      router.push("/posts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    }
  }

  async function handleCoverUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !post) return;
    setCoverUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      // pg 模式没有 filePath，接口会忽略该字段
      if (post.filePath) {
        formData.append("filePath", post.filePath);
      }
      const { src } = await fetchJson<{ src: string }>(
        "/api/v1/admin/images",
        {
          method: "POST",
          body: formData,
        }
      );
      setCoverImage(src);
      setDirty(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "封面上传失败");
    } finally {
      setCoverUploading(false);
    }
  }

  if (loading) {
    return <p className="py-8 text-sm text-slate-400">加载中...</p>;
  }

  if (!post) {
    return (
      <div>
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
          {error || "文章不存在"}
        </div>
        <Link href="/posts" className="btn">
          ← 返回列表
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link href="/posts" className="btn shrink-0">
          ← 返回列表
        </Link>
        <input
          className="input min-w-40 flex-1 text-xl font-bold"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setDirty(true);
          }}
          placeholder="文章标题"
          aria-label="文章标题"
        />
        <span className={`badge badge-${post.status} shrink-0`}>
          {STATUS_LABELS[post.status]}
        </span>
        <button
          type="button"
          className="btn shrink-0"
          aria-expanded={seoPanelOpen}
          onClick={() => setSeoPanelOpen((prev) => !prev)}
        >
          SEO 审查 · {seoReport.score} 分
        </button>
        {STATUS_ACTIONS[post.status].map((action) => (
          <button
            key={action.label}
            type="button"
            className="btn shrink-0"
            disabled={statusChanging}
            onClick={() => handleStatusChange(action.next)}
          >
            {action.label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-primary shrink-0"
          disabled={saving}
          onClick={() => void handleSave()}
        >
          {saving ? "保存中..." : "保存"}
        </button>
        <button
          type="button"
          className="btn btn-danger shrink-0"
          onClick={() => void handleDelete()}
        >
          删除
        </button>
      </div>

      {conflict && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border-2 border-amber-400 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <span>内容已在其他会话被修改，请刷新后重试</span>
          <button
            type="button"
            className="btn shrink-0"
            onClick={() => void loadPost()}
          >
            刷新
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-6">
        <MarkdownEditor
          value={content}
          onChange={(nextValue) => {
            setContent(nextValue);
            setDirty(true);
          }}
          uploadFilePath={post.filePath}
          assetUrlMap={assetUrlMap}
        />

        <div className="space-y-4">
          <div className="card space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  SEO 审查
                </h2>
                <p className="text-xs text-slate-500">
                  {seoReport.mode === "lifestyle"
                    ? "生活手记轻量口径"
                    : "技术/专题检索口径"}{" "}
                  · {seoReport.gradeLabel}
                </p>
              </div>
              <button
                type="button"
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  seoReport.grade === "excellent"
                    ? "bg-emerald-50 text-emerald-700"
                    : seoReport.grade === "good"
                      ? "bg-sky-50 text-sky-700"
                      : "bg-amber-50 text-amber-700"
                }`}
                onClick={() => setSeoPanelOpen((prev) => !prev)}
              >
                {seoReport.score}/100 · {seoPanelOpen ? "收起" : "展开"}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              净正文 {seoReport.metrics.proseChars} 字 · H2{" "}
              {seoReport.metrics.h2Count} 节 · 内链{" "}
              {seoReport.metrics.internalLinkCount} 处
            </p>
            {seoPanelOpen && (
              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                {seoReport.dimensions.map((dim) => {
                  const mark: Record<SeoDimensionStatus, string> = {
                    pass: "✓",
                    warn: "△",
                    fail: "✕",
                  };
                  const tone: Record<SeoDimensionStatus, string> = {
                    pass: "text-emerald-600",
                    warn: "text-sky-600",
                    fail: "text-amber-600",
                  };
                  return (
                    <div
                      key={dim.id}
                      className="rounded-md border border-slate-100 bg-slate-50/70 p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 font-medium text-slate-800">
                        <span>
                          <span className={`mr-1.5 ${tone[dim.status]}`}>
                            {mark[dim.status]}
                          </span>
                          {dim.label}
                        </span>
                        <span className="tabular-nums text-slate-500">
                          {dim.score}/{dim.maxScore}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{dim.summary}</p>
                      {dim.suggestion ? (
                        <p className="mt-1 text-slate-500">{dim.suggestion}</p>
                      ) : null}
                    </div>
                  );
                })}
                {seoReport.suggestedInternalLinks.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-2.5">
                    <p className="text-xs font-semibold text-slate-700">
                      推荐补充的站内内链
                    </p>
                    {seoReport.suggestedInternalLinks.map((link) => (
                      <div
                        key={link.slug}
                        className="rounded-md border border-slate-100 bg-white p-2 text-xs"
                      >
                        <p className="font-medium text-slate-800">
                          {link.title}
                        </p>
                        <p className="mt-0.5 text-slate-400">{link.reason}</p>
                        <div className="mt-1.5 flex gap-2">
                          <button
                            type="button"
                            className="btn px-2 py-1 text-xs"
                            onClick={() =>
                              appendInternalLink(link.markdownSnippet)
                            }
                          >
                            追加到文末
                          </button>
                          <button
                            type="button"
                            className="btn px-2 py-1 text-xs"
                            onClick={() =>
                              copyLinkSnippet(link.slug, link.markdownSnippet)
                            }
                          >
                            {copiedSlug === link.slug ? "已复制" : "复制"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="card space-y-4">
          <div>
            <label className="label" htmlFor="post-date">
              日期
            </label>
            <input
              id="post-date"
              className="input"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setDirty(true);
              }}
              placeholder="YYYY-MM-DD"
            />
          </div>
          <div>
            <label className="label" htmlFor="post-updated-at">
              更新时间（可空）
            </label>
            <input
              id="post-updated-at"
              className="input"
              value={updatedAt}
              onChange={(event) => {
                setUpdatedAt(event.target.value);
                setDirty(true);
              }}
              placeholder="留空表示未设置"
            />
            {updatedAt.trim() &&
            date.trim() &&
            new Date(updatedAt).getTime() < new Date(date).getTime() ? (
              <p className="mt-1 text-xs text-amber-700">
                提示：更新时间早于发布日期，公开页结构化数据会自动对齐为发布日期。
              </p>
            ) : null}
          </div>
          <div>
            <label className="label" htmlFor="post-excerpt">
              摘要（搜索描述 · {excerpt.trim().length}/160 字）
            </label>
            <textarea
              id="post-excerpt"
              className="input h-24 resize-y"
              value={excerpt}
              onChange={(event) => {
                setExcerpt(event.target.value);
                setDirty(true);
              }}
              placeholder="建议 80–155 字，用于搜索结果摘要与分享卡片"
            />
            <p className="mt-1 text-xs text-slate-500">
              标题 {title.trim().length}/60 字
              {title.trim().length > 60 ? "（偏长，搜索结果可能截断）" : ""}
            </p>
          </div>
          <div>
            <label className="label" htmlFor="post-tags">
              标签（逗号分隔）
            </label>
            <input
              id="post-tags"
              className="input"
              value={tagsText}
              onChange={(event) => {
                setTagsText(event.target.value);
                setDirty(true);
              }}
              placeholder="如：nextjs, sqlite"
            />
          </div>
          <div>
            <label className="label" htmlFor="post-cover">
              封面
            </label>
            <div className="flex gap-2">
              <input
                id="post-cover"
                className="input flex-1"
                value={coverImage}
                onChange={(event) => {
                  setCoverImage(event.target.value);
                  setDirty(true);
                }}
                placeholder="./assets/cover.png"
              />
              <button
                type="button"
                className="btn shrink-0"
                disabled={coverUploading}
                onClick={() => coverInputRef.current?.click()}
              >
                {coverUploading ? "上传中..." : "上传封面"}
              </button>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => void handleCoverUpload(event)}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="post-category">
              分类
            </label>
            <SelectField
              id="post-category"
              className="input"
              value={categorySlug}
              onValueChange={(event) => {
                setCategorySlug(event);
                setDirty(true);
              }}
            >
              {categories.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-400">
            <p className="break-all">slug：{post.slug}</p>
            {post.filePath ? (
              <p className="break-all">filePath：{post.filePath}</p>
            ) : null}
          </div>
          </div>
        </div>
      </div>

      {publishReviewOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-seo-dialog-title"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="publish-seo-dialog-title"
                  className="text-lg font-bold text-slate-900"
                >
                  发布前 SEO 审查
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  净正文 {seoReport.metrics.proseChars} 字 · 二级标题{" "}
                  {seoReport.metrics.h2Count} 节 · 站内内链{" "}
                  {seoReport.metrics.internalLinkCount} 处
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                  seoReport.grade === "excellent"
                    ? "bg-emerald-50 text-emerald-700"
                    : seoReport.grade === "good"
                      ? "bg-sky-50 text-sky-700"
                      : "bg-amber-50 text-amber-700"
                }`}
              >
                {seoReport.score} 分 · {seoReport.gradeLabel}
              </span>
            </div>

            {seoReport.priorityActions.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {seoReport.priorityActions.slice(0, 4).map((item, idx) => (
                  <li
                    key={`${item.dimensionId}-${idx}`}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center gap-2 font-semibold text-slate-800">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          item.priority === "high"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-sky-100 text-sky-800"
                        }`}
                      >
                        {item.priority === "high" ? "优先" : "建议"}
                      </span>
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-600">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50/70 p-3 text-xs text-emerald-800">
                标题意图、搜索摘要、目录层级与站内内链均已达标，可直接发布。
              </p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                className="btn"
                disabled={statusChanging}
                onClick={() => {
                  setPublishReviewOpen(false);
                  setSeoPanelOpen(true);
                }}
              >
                返回继续优化
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={statusChanging}
                onClick={() => {
                  setPublishReviewOpen(false);
                  void executeStatusChange("published");
                }}
              >
                {statusChanging ? "发布中..." : "确认发布"}
              </button>
            </div>
          </div>
        </div>
      )}

      {savedHint && (
        <div className="fixed bottom-6 right-6 z-20 rounded-md bg-emerald-600 px-3 py-2 text-sm text-white shadow-lg">
          已保存
        </div>
      )}
    </div>
  );
}
