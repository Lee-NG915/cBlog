import { resolveOptimizedPublicImage } from "./utils";

/** Avoid repeating an automatically extracted opening paragraph above the body.
 * Presentation only: metadata, Markdown, and publication identity stay intact. */
export function distinctExcerpt(
  body: string,
  excerpt?: string,
): string | undefined {
  if (!excerpt) return undefined;
  const normalize = (s: string) => s.replace(/[#*`>\[\]\s]/g, "").toLowerCase();
  const lead = normalize(body).slice(0, 260);
  const summary = normalize(excerpt).slice(0, 80);
  return summary.length >= 35 && lead.includes(summary) ? undefined : excerpt;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeEntities(encoded: string): string {
  return encoded
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_m, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10)),
    )
    .replace(/&amp;/g, "&");
}

const HIGHLIGHT_LANGS = new Set([
  "js",
  "jsx",
  "ts",
  "tsx",
  "javascript",
  "typescript",
  "json",
  "bash",
  "sh",
  "zsh",
  "shell",
  "py",
  "python",
  "sql",
  "css",
  "html",
  "yaml",
  "yml",
  "toml",
  "go",
  "rust",
  "liquid",
]);

const TOKEN_PATTERN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?<=^|\s)#[^\n]*)|(`(?:\\[\s\S]|[^\\`])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(import|export|from|const|let|var|function|async|await|return|if|else|for|while|switch|case|break|continue|try|catch|finally|throw|new|class|interface|type|extends|implements|readonly|typeof|keyof|as|in|of|def|elif|True|False|None|true|false|null|undefined|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|JOIN|LEFT|INNER|ON|CREATE|TABLE|ALTER|DROP|AND|OR|NOT|EXISTS|ORDER|BY|LIMIT)\b|\b(\d+(?:\.\d+)?)\b/gm;

function highlightCode(rawCode: string, lang: string): string {
  const normalized = lang.toLowerCase();
  if (!normalized || !HIGHLIGHT_LANGS.has(normalized)) {
    return escapeHtml(rawCode);
  }
  let cursor = 0;
  let out = "";
  TOKEN_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_PATTERN.exec(rawCode)) !== null) {
    if (match.index > cursor) {
      out += escapeHtml(rawCode.slice(cursor, match.index));
    }
    const [full, comment, str, kw, num] = match;
    const cls = comment
      ? "tok-comment"
      : str
        ? "tok-string"
        : kw
          ? "tok-keyword"
          : num
            ? "tok-number"
            : "";
    out += cls
      ? `<span class="${cls}">${escapeHtml(full)}</span>`
      : escapeHtml(full);
    cursor = match.index + full.length;
  }
  if (cursor < rawCode.length) {
    out += escapeHtml(rawCode.slice(cursor));
  }
  return out;
}

function enhanceCodeBlocks(html: string): string {
  return html.replace(
    /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g,
    (_match, rawLang: string | undefined, inner: string) => {
      const lang = (rawLang || "").trim();
      const decoded = decodeEntities(inner);
      const highlighted = highlightCode(decoded, lang);
      const label = lang ? lang.toLowerCase() : "text";
      const codeClass = lang ? ` class="language-${escapeHtml(lang)}"` : "";
      return [
        `<div class="code-block-shell" data-code-lang="${escapeHtml(label)}">`,
        `<div class="code-block-bar"><span class="code-block-lang">${escapeHtml(label)}</span></div>`,
        `<pre tabindex="0" aria-label="代码块"><code${codeClass}>${highlighted}</code></pre>`,
        `</div>`,
      ].join("");
    },
  );
}

/** Keep the page title unique, optimize public image paths, and enhance code/table blocks. */
export function readingHtml(html: string): string {
  return enhanceCodeBlocks(
    html
      .replace(/<h1(\s[^>]*)?>/g, "<h2$1>")
      .replace(/<\/h1>/g, "</h2>")
      .replace(/<img([^>]*)\ssrc="([^"]+)"/g, (_m, attrs: string, src: string) => {
        const optimized = resolveOptimizedPublicImage(src);
        return `<img${attrs} src="${optimized}" decoding="async"`;
      }),
  ).replace(/<table>/g, '<table tabindex="0">');
}
