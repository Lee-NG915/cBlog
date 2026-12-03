import { SelectField } from "@cblog/ui";
import { useRef, useState, useEffect } from "react";
import CodeMirror, {
  EditorView,
  type ReactCodeMirrorRef,
} from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import {
  ArrowLeft,
  ImagePlus,
  Download,
  Eye,
  Code2,
  Save,
  Settings2,
  UploadCloud,
  EyeOff,
  Sparkles,
} from "lucide-react";
import type { Note, Group } from "./types";
import { BlogStatus } from "./BlogPanel";
import { articleStatus, type PublishingState } from "./publishing";
import { useEditor } from "./useEditor";
import { api, download } from "./api";
import { Markdown } from "./Markdown";
import { toDisplayInput } from "./dates";
import { DisplayDatePicker } from "./DisplayDatePicker";
import { SeoReviewCard, useNoteSeoReport } from "./SeoReviewCard";

const ACCEPTED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const IMAGE_NAME_RE = /\.(png|jpe?g|webp)$/i;

function isSupportedImageFile(file: File): boolean {
  return (
    ACCEPTED_IMAGE_TYPES.has(file.type) ||
    file.type.startsWith("image/") ||
    IMAGE_NAME_RE.test(file.name)
  );
}

function extractImageFiles(
  data: DataTransfer | null,
  options: { fromClipboard?: boolean } = {},
): File[] {
  if (!data) return [];
  if (options.fromClipboard) {
    const plain = data.getData("text/plain").trim();
    if (plain && Array.from(data.types || []).includes("text/html")) {
      return [];
    }
  }
  const direct = Array.from(data.files || []).filter(isSupportedImageFile);
  if (direct.length > 0) return direct;
  const items: File[] = [];
  for (const item of Array.from(data.items || [])) {
    if (item.kind === "file") {
      const file = item.getAsFile();
      if (file && isSupportedImageFile(file)) items.push(file);
    }
  }
  return items;
}

function formatImageAlt(rawName: string): string {
  const cleaned = rawName.replace(/[\[\]\r\n]/g, "").trim();
  if (!cleaned || /^image(\.\w+)?$/i.test(cleaned)) {
    return "截图";
  }
  return cleaned;
}

async function encodeWebpUnderLimit(file: File): Promise<Blob> {
  if (!isSupportedImageFile(file)) {
    throw new Error("请选择或粘贴 PNG、JPEG 或 WebP 图片");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const attempts: Array<{ maxEdge: number; quality: number }> = [
      { maxEdge: 2400, quality: 0.86 },
      { maxEdge: 1920, quality: 0.74 },
      { maxEdge: 1600, quality: 0.64 },
    ];
    for (const { maxEdge, quality } of attempts) {
      const scale = Math.min(
        1,
        maxEdge / Math.max(bitmap.width, bitmap.height),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("图片处理失败"))),
          "image/webp",
          quality,
        ),
      );
      if (blob.size <= 1024 * 1024) {
        return blob;
      }
    }
    throw new Error("压缩后仍超过 1 MiB，请裁剪图片后重试");
  } finally {
    bitmap.close();
  }
}
export function Editor({
  initial,
  groups,
  notes,
  onBack,
  onSaved,
  onPublish,
  onUnpublish,
  publishingState,
  publishingBusy,
  onDirtyCheck,
}: {
  initial: Note;
  groups: Group[];
  notes?: Note[];
  onBack: () => void;
  onSaved: (n: Note) => void;
  onPublish: (note: Note) => void;
  onUnpublish: (note: Note) => void;
  publishingState: PublishingState | null;
  publishingBusy: boolean;
  onDirtyCheck: (check: (() => boolean) | null) => void;
}) {
  const e = useEditor(initial, onSaved),
    [preparing, setPreparing] = useState(false),
    [publishError, setPublishError] = useState(""),
    [preview, setPreview] = useState(false),
    [properties, setProperties] = useState(false),
    [seoOpen, setSeoOpen] = useState(false),
    [uploading, setUploading] = useState(false),
    [imageError, setImageError] = useState(""),
    [server, setServer] = useState<Note | null>(null),
    [merged, setMerged] = useState("");
  const input = useRef<HTMLInputElement>(null),
    editorRef = useRef<ReactCodeMirrorRef>(null),
    viewRef = useRef<EditorView | null>(null);
  const [history, setHistory] = useState<
    { version: number; created_at: string; snapshot: string }[]
  >([]);
  const [tagText, setTagText] = useState<string>(
    JSON.parse(initial.tags).join(", "),
  );
  useEffect(() => {
    onDirtyCheck(e.isDirty);
    return () => onDirtyCheck(null);
  }, []);
  const live = articleStatus(e.note, publishingState).live;
  const seoReport = useNoteSeoReport(e.note, groups, notes, publishingState);
  function insert(before: string, after = "") {
    const view = viewRef.current ?? editorRef.current?.view;
    if (!view) return;
    const { from, to } = view.state.selection.main;
    const selected = view.state.sliceDoc(from, to) || "文字";
    view.dispatch({
      changes: { from, to, insert: before + selected + after },
      selection: {
        anchor: from + before.length,
        head: from + before.length + selected.length,
      },
    });
    view.focus();
  }
  function insertImagesAtCursor(snippets: string[]) {
    if (snippets.length === 0) return;
    const combined = snippets.join("\n\n");
    const view = viewRef.current ?? editorRef.current?.view;
    if (view) {
      const { from, to } = view.state.selection.main;
      const doc = view.state.doc.toString();
      const before = doc.slice(Math.max(0, from - 2), from);
      const after = doc.slice(to, Math.min(doc.length, to + 2));
      const prefix =
        from === 0
          ? ""
          : before.endsWith("\n\n")
            ? ""
            : before.endsWith("\n")
              ? "\n"
              : "\n\n";
      const suffix =
        after.startsWith("\n\n")
          ? ""
          : after.startsWith("\n")
            ? "\n"
            : "\n\n";
      const text = `${prefix}${combined}${suffix}`;
      view.dispatch({
        changes: { from, to, insert: text },
        selection: { anchor: from + prefix.length + combined.length },
      });
      view.focus();
      return;
    }
    const currentBody = e.note.body;
    const prefix = !currentBody
      ? ""
      : currentBody.endsWith("\n\n")
        ? ""
        : currentBody.endsWith("\n")
          ? "\n"
          : "\n\n";
    e.change({ body: `${currentBody}${prefix}${combined}\n` });
  }
  async function uploadFiles(files: File[]) {
    if (files.length === 0 || uploading) return;
    setUploading(true);
    setImageError("");
    try {
      const uploadedSnippets: string[] = [];
      for (const file of files) {
        const blob = await encodeWebpUnderLimit(file);
        const r = await api<{ data: { id: string } }>("/assets", {
          method: "POST",
          headers: { "Content-Type": blob.type },
          body: blob,
        });
        uploadedSnippets.push(
          `![${formatImageAlt(file.name)}](/api/v1/assets/${r.data.id})`,
        );
      }
      insertImagesAtCursor(uploadedSnippets);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "上传失败");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }
  const uploadFilesRef = useRef(uploadFiles);
  uploadFilesRef.current = uploadFiles;
  const mediaHandlers = useRef(
    EditorView.domEventHandlers({
      paste(event) {
        const files = extractImageFiles(event.clipboardData, {
          fromClipboard: true,
        });
        if (files.length === 0) return false;
        event.preventDefault();
        void uploadFilesRef.current(files);
        return true;
      },
      drop(event) {
        const files = extractImageFiles(event.dataTransfer);
        if (files.length === 0) return false;
        event.preventDefault();
        void uploadFilesRef.current(files);
        return true;
      },
    }),
  ).current;

  function handleEditorPaste(event: React.ClipboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented) return;
    const files = extractImageFiles(event.clipboardData, {
      fromClipboard: true,
    });
    if (files.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    void uploadFiles(files);
  }
  function handleEditorDrop(event: React.DragEvent<HTMLDivElement>) {
    if (event.defaultPrevented) return;
    const files = extractImageFiles(event.dataTransfer);
    if (files.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    void uploadFiles(files);
  }
  function leave() {
    if (
      e.isDirty() &&
      !confirm("还有本机草稿未同步，离开后会保留在此设备。确定返回吗？")
    )
      return;
    onBack();
  }
  return (
    <section className="editor-page">
      <div className="editor-bar">
        <button
          className="icon-button"
          onClick={leave}
          aria-label="返回笔记列表"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="save-label" role="status">
          {e.status}
        </div>
        <button onClick={() => void e.save()} className="quiet">
          <Save size={17} />
          <span>保存</span>
        </button>
        <button
          className="primary"
          disabled={
            preparing ||
            uploading ||
            !e.ready ||
            publishingBusy ||
            articleStatus(e.note, publishingState).collectionPrivate ||
            !publishingState?.enabled ||
            e.note.state === "archived"
          }
          onClick={() => {
            setPreparing(true);
            setPublishError("");
            void e
              .flush()
              .then((note) => {
                if (!note.topic_id) {
                  setProperties(true);
                  throw new Error("请先在文章设置中选择分类，再发布。");
                }
                if (!note.body.trim())
                  throw new Error("请先写入正文，再发布。");
                onPublish(note);
              })
              .catch((err) => setPublishError(err.message))
              .finally(() => setPreparing(false));
          }}
        >
          <UploadCloud size={16} />
          {preparing ? "正在保存…" : live ? "更新博客" : "发布文章"}
        </button>
        {live && (
          <button
            className="quiet"
            disabled={preparing || publishingBusy || !e.ready}
            onClick={() => {
              setPreparing(true);
              setPublishError("");
              void e
                .flush()
                .then(onUnpublish)
                .catch((err) => setPublishError(err.message))
                .finally(() => setPreparing(false));
            }}
          >
            <EyeOff size={16} />
            从博客下线
          </button>
        )}
        <button
          className="quiet"
          onClick={() => {
            const next = !seoOpen;
            setSeoOpen(next);
            if (next) setProperties(false);
          }}
          aria-label="SEO 审查"
          aria-expanded={seoOpen}
        >
          <Sparkles size={16} />
          SEO 审查 · {seoReport.score} 分
        </button>
        <button
          className="quiet"
          onClick={() => {
            const next = !properties;
            setProperties(next);
            if (next) setSeoOpen(false);
          }}
          aria-label="文章设置"
          aria-expanded={properties}
        >
          <Settings2 size={18} />
          文章设置
        </button>
      </div>
      <div className="editor-publication">
        <BlogStatus note={e.note} state={publishingState} />
        <small>自动保存到后台；发布、更新和下线需要单独操作。</small>
      </div>
      {articleStatus(e.note, publishingState).failed && (
        <p className="error editor-operation-error" role="status">
          {articleStatus(e.note, publishingState).job?.detail}{" "}
          可在“博客发布”查看操作记录并重试。
        </p>
      )}
      {publishError && (
        <p role="alert" className="error">
          {publishError}
        </p>
      )}
      {e.conflict && (
        <div className="warning">
          <strong>检测到版本冲突，本机内容未被覆盖。</strong>
          <button
            onClick={() =>
              void e.merge().then((n) => {
                setServer(n);
                setMerged(e.note.body);
              })
            }
          >
            查看差异并合并
          </button>
          <button onClick={() => download(e.note.title + ".md", e.note.body)}>
            导出本机稿
          </button>
        </div>
      )}
      {server && (
        <div className="merge-panel">
          <h2>人工合并</h2>
          <p>
            服务器版本 {server.version}。对照右侧内容，编辑下方合并稿后提交。
          </p>
          <details>
            <summary>查看服务器正文</summary>
            <pre>{server.body}</pre>
          </details>
          <textarea
            value={merged}
            onChange={(v) => setMerged(v.target.value)}
            aria-label="合并后的正文"
          />
          <button
            className="primary"
            onClick={() => {
              e.acceptMerge(server.version, merged);
              setServer(null);
            }}
          >
            以合并稿继续保存
          </button>
          <button onClick={() => setServer(null)}>取消</button>
        </div>
      )}
      <div
        className={
          "editor-grid " + (properties || seoOpen ? "with-properties" : "")
        }
      >
        <div className="writing">
          <input
            className="title-input"
            aria-label="笔记标题"
            placeholder="给这篇笔记一个名字"
            value={e.note.title}
            onChange={(v) => e.change({ title: v.target.value })}
          />
          <div className="editor-tools">
            <div className="segmented">
              <button
                className={!preview ? "selected" : ""}
                aria-pressed={!preview}
                onClick={() => setPreview(false)}
              >
                <Code2 size={16} /> Markdown
              </button>
              <button
                className={preview ? "selected" : ""}
                aria-pressed={preview}
                onClick={() => setPreview(true)}
              >
                <Eye size={16} /> 阅读预览
              </button>
            </div>
            <div className="toolbar-right">
              <input
                ref={input}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(v) => {
                  const files = Array.from(v.target.files || []);
                  if (files.length > 0) void uploadFiles(files);
                }}
              />
              <button
                aria-label="上传图片"
                title="选择图片，或在编辑器中直接 Ctrl/⌘+V 粘贴截图"
                disabled={uploading}
                onClick={() => input.current?.click()}
              >
                <ImagePlus size={18} />
                <span>{uploading ? "上传中…" : "插入图片"}</span>
              </button>
              <button
                aria-label="导出 Markdown"
                onClick={() => download(e.note.title + ".md", e.note.body)}
              >
                <Download size={18} />
              </button>
            </div>
          </div>
          {imageError && (
            <p className="error" role="alert">
              {imageError}
            </p>
          )}
          {!preview && (
            <div className="format-toolbar" aria-label="Markdown 格式工具">
              <button onClick={() => insert("## ")} title="二级标题">
                标题
              </button>
              <button onClick={() => insert("**", "**")} title="加粗">
                <strong>B</strong>
              </button>
              <button onClick={() => insert("*", "*")} title="斜体">
                <em>I</em>
              </button>
              <button onClick={() => insert("- ")}>列表</button>
              <button onClick={() => insert("> ")}>引用</button>
              <button onClick={() => insert("[", "](https://)")}>链接</button>
              <button onClick={() => insert("`", "`")}>代码</button>
              <button
                onClick={() =>
                  insert("\n| 列一 | 列二 |\n| --- | --- |\n| ", " | 内容 |\n")
                }
              >
                表格
              </button>
            </div>
          )}
          {!e.ready ? (
            <p>正在恢复本机草稿…</p>
          ) : preview ? (
            <Markdown body={e.note.body} />
          ) : (
            <div
              onPaste={handleEditorPaste}
              onDrop={handleEditorDrop}
              onDragOver={(event) => {
                if (
                  Array.from(event.dataTransfer?.types || []).includes("Files")
                ) {
                  event.preventDefault();
                }
              }}
            >
              <CodeMirror
                ref={editorRef}
                value={e.note.body}
                extensions={[markdown(), mediaHandlers]}
                onChange={(body) => e.change({ body })}
                onCreateEditor={(view) => {
                  viewRef.current = view;
                }}
                minHeight="60vh"
                basicSetup={{
                  lineNumbers: false,
                  foldGutter: false,
                  highlightActiveLine: false,
                }}
                aria-label="Markdown 正文"
              />
            </div>
          )}
          <div className="editor-foot">
            <span>{e.note.body.length.toLocaleString()} 字符</span>
            <span>草稿自动保存 · 支持粘贴/拖拽图片 · Markdown 可导出</span>
          </div>
        </div>
        {properties && (
          <aside className="properties">
            <h2>文章设置</h2>
            <button
              className="quiet"
              disabled={e.note.version === 0}
              onClick={() =>
                void api<{ data: typeof history }>(
                  "/notes/" + e.note.id + "/revisions",
                )
                  .then((r) => setHistory(r.data))
                  .catch((err) => setImageError(err.message))
              }
            >
              查看最近版本
            </button>
            {history.length > 0 && (
              <details open>
                <summary>最近 {history.length} 个版本</summary>
                {history.map((r) => (
                  <div className="revision-row" key={r.version}>
                    <span>v{r.version}</span>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            "将此版本正文恢复为当前草稿？当前云端版本仍保留在历史中。",
                          )
                        ) {
                          e.change({ body: JSON.parse(r.snapshot).body });
                          setHistory([]);
                        }
                      }}
                    >
                      恢复正文
                    </button>
                  </div>
                ))}
              </details>
            )}
            <label>
              分类
              <SelectField
                value={e.note.topic_id || ""}
                onValueChange={(v) => e.change({ topic_id: v || null })}
              >
                <option value="">收件箱 · 待整理</option>
                {groups
                  .filter((g) => g.kind === "topic")
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {groups.find((p) => p.id === g.parent_id)?.name} /{" "}
                      {g.name}
                    </option>
                  ))}
              </SelectField>
            </label>
            <label>
              标签（用逗号分隔）
              <input
                value={tagText}
                onChange={(v) => setTagText(v.target.value)}
                onBlur={() =>
                  e.change({
                    tags: JSON.stringify(
                      tagText
                        .split(/[,，]/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    ),
                  })
                }
              />
            </label>
            <label>
              搜索摘要（可选）
              <textarea
                rows={3}
                maxLength={320}
                placeholder="留空则发布时取正文前段作为页面描述"
                value={e.note.excerpt ?? ""}
                onChange={(event) =>
                  e.change({ excerpt: event.target.value || null })
                }
              />
            </label>
            <small>
              标题 {e.note.title.trim().length}/60 字 · 摘要{" "}
              {(e.note.excerpt ?? "").trim().length}/160 字（用于搜索引擎与分享卡片描述）。
            </small>
            <DisplayDatePicker value={e.note.display_published_at} onChange={value=>e.change({display_published_at:value})}/>
            <small id="display-date-help">
              按 UTC+8 设置，用于博客显示与排序；留空沿用首次发布时间。
              保存后点击“{live ? "更新博客" : "发布文章"}”生效，不是定时发布。
              后续编辑时间自动记录在文章末尾，不会覆盖发布时间。
            </small>
            {e.note.display_published_at && (
              <button className="quiet" onClick={() => e.change({ display_published_at: null })}>
                恢复首次发布时间
              </button>
            )}
            {live?.publishedAt && (
              <small>首次发布时间：{toDisplayInput(live.publishedAt).replace("T", " ")}（UTC+8）</small>
            )}
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(e.note.featured)}
                onChange={(event) =>
                  e.change({ featured: event.target.checked ? 1 : 0 })
                }
              />
              <span>设为博客首页置顶</span>
            </label>
            <small>
              勾选并发布后，会优先排在公开博客首页「置顶手记」区（最多展示 3 篇）。
            </small>
            <button className="quiet" onClick={() => setProperties(false)}>
              收起设置
            </button>
          </aside>
        )}
        {seoOpen && (
          <aside className="properties seo-drawer">
            <SeoReviewCard
              note={e.note}
              groups={groups}
              notes={notes}
              publishingState={publishingState}
              onOpenSettings={() => {
                setSeoOpen(false);
                setProperties(true);
              }}
              onInsertLink={(snippet) => insertImagesAtCursor([snippet])}
              onClose={() => setSeoOpen(false)}
            />
          </aside>
        )}
      </div>
    </section>
  );
}
