"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import usePanZoom from "@/hooks/usePanZoom";

const TOOLBAR_BUTTON_CLASS =
  "min-h-11 min-w-11 rounded-full border border-line-light bg-white/90 px-3 py-1.5 font-sans text-sm text-ink-muted transition hover:bg-white hover:text-ink dark:border-line-dark dark:bg-gray-800/90 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white";

function ImageLightbox({
  src,
  alt,
  naturalWidth,
  naturalHeight,
  onClose,
}: {
  src: string;
  alt: string;
  naturalWidth: number;
  naturalHeight: number;
  onClose: () => void;
}) {
  const {
    containerRef,
    contentRef,
    scale,
    zoomIn,
    zoomOut,
    fitToWidth,
    resetToOriginal,
  } = usePanZoom();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useLayoutEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      trigger?.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    fitToWidth();
  }, [fitToWidth, src]);

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 z-50 m-0 flex h-dvh max-h-none w-screen max-w-none flex-col border-0 bg-ink/90 p-0 backdrop-blur"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex="0"]',
          ),
        );
        const first = controls[0],
          last = controls[controls.length - 1];
        if (!first) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label={alt || "图片预览"}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="truncate font-sans text-sm font-semibold text-white">
          {alt || "图片预览"}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={TOOLBAR_BUTTON_CLASS}
            aria-label="缩小"
            title="缩小"
            onClick={zoomOut}
          >
            −
          </button>
          <span className="min-w-[3.5rem] text-center font-sans text-sm tabular-nums text-white/85">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            className={TOOLBAR_BUTTON_CLASS}
            aria-label="放大"
            title="放大"
            onClick={zoomIn}
          >
            +
          </button>
          <button
            type="button"
            className={TOOLBAR_BUTTON_CLASS}
            aria-label="适配宽度"
            title="适配宽度"
            onClick={fitToWidth}
          >
            适配宽度
          </button>
          <button
            type="button"
            className={TOOLBAR_BUTTON_CLASS}
            aria-label="原始大小"
            title="原始大小"
            onClick={resetToOriginal}
          >
            1:1
          </button>
          <button
            type="button"
            className={TOOLBAR_BUTTON_CLASS}
            aria-label="关闭查看器"
            title="关闭"
            onClick={onClose}
          >
            ×
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative flex-1 cursor-grab select-none overflow-hidden"
      >
        <div
          ref={contentRef}
          className="absolute left-0 top-0 overflow-hidden rounded-md bg-surface-light shadow-editorial dark:bg-surface-dark"
          style={{
            width: `${Math.max(320, naturalWidth)}px`,
            height: `${Math.max(200, naturalHeight)}px`,
            transformOrigin: "0 0",
            willChange: "transform",
          }}
          onClick={(event) => event.stopPropagation()}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="block h-full w-full object-contain"
          />
        </div>
      </div>
    </dialog>
  );
}

export default function ArticleEnhancer() {
  const [activeImage, setActiveImage] = useState<{
    src: string;
    alt: string;
    naturalWidth: number;
    naturalHeight: number;
  } | null>(null);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-post-body]");
    if (!root) return;

    const cleanups: Array<() => void> = [];

    // 1. 为每个代码块工具栏挂载一键复制按钮
    const shells = Array.from(
      root.querySelectorAll<HTMLElement>(".code-block-shell"),
    );
    for (const shell of shells) {
      const bar = shell.querySelector<HTMLElement>(".code-block-bar");
      const code = shell.querySelector<HTMLElement>("pre code");
      if (!bar || !code || bar.querySelector("[data-copy-btn]")) continue;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.copyBtn = "true";
      btn.className = "code-copy-btn";
      btn.textContent = "复制";
      btn.setAttribute("aria-label", "复制代码");

      let timer: number | undefined;
      const handleCopy = () => {
        const text = code.textContent ?? "";
        navigator.clipboard
          ?.writeText(text)
          .then(() => {
            btn.textContent = "已复制";
            btn.dataset.copied = "true";
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
              btn.textContent = "复制";
              delete btn.dataset.copied;
            }, 1600);
          })
          .catch(() => {
            btn.textContent = "请手动复制";
          });
      };

      btn.addEventListener("click", handleCopy);
      bar.appendChild(btn);
      cleanups.push(() => {
        window.clearTimeout(timer);
        btn.removeEventListener("click", handleCopy);
        btn.remove();
      });
    }

    // 2. 为正文图片挂载点击/键盘放大查看器
    const images = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
    for (const img of images) {
      if (img.closest("a")) continue;
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", `放大查看图片：${img.alt || "正文插图"}`);
      img.classList.add("cursor-zoom-in");

      const openViewer = () => {
        setActiveImage({
          src: img.currentSrc || img.src,
          alt: img.alt || "正文插图",
          naturalWidth: img.naturalWidth || 1200,
          naturalHeight: img.naturalHeight || 800,
        });
      };
      const handleKey = (event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openViewer();
        }
      };

      img.addEventListener("click", openViewer);
      img.addEventListener("keydown", handleKey);
      cleanups.push(() => {
        img.removeEventListener("click", openViewer);
        img.removeEventListener("keydown", handleKey);
      });
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  if (!activeImage) return null;

  return (
    <ImageLightbox
      src={activeImage.src}
      alt={activeImage.alt}
      naturalWidth={activeImage.naturalWidth}
      naturalHeight={activeImage.naturalHeight}
      onClose={() => setActiveImage(null)}
    />
  );
}
