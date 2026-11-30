import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  ImagePlus,
  Copy,
  Check,
  RotateCw,
  Trash2,
  AlertCircle,
  ZoomIn,
  X,
} from "lucide-react";
import type { IdolSubscription, ScreenshotTranslationResult } from "../types";

interface ChatTranslatorProps {
  selectedIdol: IdolSubscription | null;
}

export const ChatTranslator: React.FC<ChatTranslatorProps> = ({ selectedIdol }) => {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>("image/png");
  const [userContext, setUserContext] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScreenshotTranslationResult | null>(null);
  const [copiedFull, setCopiedFull] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const translateImage = useCallback(
    async (dataUrl: string, mime: string, contextOverride?: string) => {
      setIsLoading(true);
      setError(null);
      setResult(null);

      try {
        const res = await fetch("/api/translate-screenshot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType: mime,
            idolName: selectedIdol?.nickname || "",
            userContext: contextOverride !== undefined ? contextOverride : userContext,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "翻譯失敗，請稍後再試。");
        }
        setResult(data as ScreenshotTranslationResult);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "翻譯過程發生錯誤。";
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [selectedIdol?.nickname, userContext]
  );

  const processFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        setError("請上傳圖片檔案（PNG、JPG、WEBP）。");
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        setError("圖片檔案過大，請上傳 12MB 以內的截圖。");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const mime = file.type || "image/png";
        setImageDataUrl(dataUrl);
        setImageMimeType(mime);
        translateImage(dataUrl, mime);
      };
      reader.readAsDataURL(file);
    },
    [translateImage]
  );

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            processFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [processFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleClear = () => {
    setImageDataUrl(null);
    setResult(null);
    setError(null);
    setIsLightboxOpen(false);
  };

  const handleCopyFull = async () => {
    if (!result?.fullCombinedTranslation) return;
    try {
      await navigator.clipboard.writeText(result.fullCombinedTranslation);
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 2000);
    } catch {
      setError("無法存取剪貼簿，請手動選取文字複製。");
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <header className="space-y-1.5">
        <h1 className="text-2xl lg:text-[28px] font-bold tracking-tight text-[#111827] [text-wrap:balance]">
          想知道你家偶像對你說什麼嗎
        </h1>
        <p className="text-sm text-[#667085] leading-relaxed">
          上傳 Bubble 或 Weverse DM 聊天室截圖，自動辨識韓文原文並翻成道地台灣繁體中文，不漏掉任何語氣與飯圈梗。
          {selectedIdol && (
            <span className="text-[var(--accent-text)] font-medium ml-2">
              目前對象：{selectedIdol.nickname} · {selectedIdol.platform}
            </span>
          )}
        </p>
      </header>

      {/* Upload Section */}
      <section aria-label="上傳聊天室截圖" className="space-y-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="sr-only"
          id="screenshot-upload-input"
        />

        {!imageDataUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-xl border border-dashed transition-colors cursor-pointer bg-white px-6 py-10 text-center focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
              isDragging
                ? "border-[var(--accent)] bg-[var(--accent-tint)]"
                : "border-[#CBD5E1] hover:border-[var(--accent)]"
            }`}
          >
            <div className="mx-auto w-11 h-11 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center mb-3.5">
              <ImagePlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="text-base font-semibold text-[#111827] mb-1">
              上傳聊天室截圖
            </div>
            <p className="text-xs text-[#667085]">
              點擊選擇截圖、拖曳圖片至此，或直接按 Ctrl+V / Cmd+V 貼上
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#E4E7EC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="relative group w-16 h-16 shrink-0 rounded-lg overflow-hidden border border-[#E4E7EC] bg-[#F8F9FB] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                title="點擊放大檢視截圖"
              >
                <img
                  src={imageDataUrl}
                  alt="已上傳的聊天室截圖"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <ZoomIn className="w-4 h-4" />
                </span>
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold text-[#111827] truncate">
                  已載入聊天室截圖
                </p>
                <input
                  type="text"
                  value={userContext}
                  onChange={(e) => setUserContext(e.target.value)}
                  placeholder="補充背景（選填，例如：剛結束安可場、Bubble 暱稱是小熊）"
                  className="w-full max-w-md px-2.5 py-1 text-xs bg-[#F8F9FB] border border-[#E4E7EC] rounded-md text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="px-3 py-2 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] hover:bg-[#F8F9FB] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                更換截圖
              </button>
              <button
                type="button"
                onClick={() => translateImage(imageDataUrl, imageMimeType)}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <RotateCw
                  className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{isLoading ? "翻譯中..." : "重新翻譯"}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={isLoading}
                aria-label="清除截圖"
                className="p-2 text-[#667085] hover:text-[#DC2626] rounded-lg transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Translation Results Section */}
      <section aria-label="翻譯結果" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-[#111827]">翻譯結果</h2>
            {result?.platform && (
              <span className="text-xs text-[#667085]">
                <span aria-hidden="true">· </span>
                {result.platform}
              </span>
            )}
          </div>

          {result?.fullCombinedTranslation && (
            <button
              type="button"
              onClick={handleCopyFull}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] hover:bg-[#F8F9FB] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {copiedFull ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                  <span className="text-[#16A34A]">已複製譯文</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>複製完整譯文</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-xl min-h-[280px] flex flex-col">
          {/* Error State */}
          {error && (
            <div
              role="alert"
              className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#FEE4E2] bg-[#FEF3F2] rounded-t-xl"
            >
              <div className="flex items-start gap-2.5 text-[#B42318]">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-sm">{error}</p>
              </div>
              {imageDataUrl && (
                <button
                  type="button"
                  onClick={() => translateImage(imageDataUrl, imageMimeType)}
                  className="px-3 py-1.5 text-xs font-medium text-[#B42318] bg-white border border-[#FDA29B] rounded-md hover:bg-[#FEF3F2] whitespace-nowrap shrink-0"
                >
                  再試一次
                </button>
              )}
            </div>
          )}

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="p-6 space-y-6 animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-32 bg-[#F1F3F7] rounded" />
                <div className="h-4 w-full bg-[#F1F3F7] rounded" />
                <div className="h-4 w-4/5 bg-[#F1F3F7] rounded" />
              </div>
              <div className="border-t border-[#F1F3F7] pt-5 space-y-4">
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-[#F1F3F7] rounded" />
                  <div className="h-4 w-2/3 bg-[#F1F3F7] rounded" />
                  <div className="h-4 w-3/4 bg-[var(--accent-soft)] rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-20 bg-[#F1F3F7] rounded" />
                  <div className="h-4 w-1/2 bg-[#F1F3F7] rounded" />
                  <div className="h-4 w-5/6 bg-[var(--accent-soft)] rounded" />
                </div>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !result && !error && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-[#344054] mb-1">
                上傳截圖後，翻譯結果會即時顯示在這裡
              </p>
              <p className="text-xs text-[#667085] max-w-md leading-relaxed">
                支援逐則韓文原文對照、台灣追星自然口吻譯文，以及內建翻譯常翻錯的撒嬌尾音與韓文縮寫解析。
              </p>
            </div>
          )}

          {/* Populated Results */}
          {!isLoading && result && (
            <div className="divide-y divide-[#E4E7EC]">
              {/* Overall Summary & Connected Reading */}
              <div className="p-6 space-y-3 bg-[#F8F9FB]/60 rounded-t-xl">
                {result.overallSummary && (
                  <p className="text-xs font-medium text-[#475467]">
                    語氣總覽：{result.overallSummary}
                  </p>
                )}
                {result.fullCombinedTranslation && (
                  <p className="text-[15px] leading-relaxed text-[#111827] font-medium whitespace-pre-line">
                    {result.fullCombinedTranslation}
                  </p>
                )}
              </div>

              {/* Line-by-Line Messages */}
              {result.messages.length > 0 && (
                <div className="divide-y divide-[#F1F3F7]">
                  {result.messages.map((msg, idx) => {
                    const senderLabel =
                      msg.sender === "idol"
                        ? selectedIdol?.nickname || "偶像"
                        : msg.sender === "fan"
                        ? "我"
                        : "系統訊息";

                    return (
                      <div key={idx} className="p-5 sm:px-6 space-y-2">
                        <div className="flex items-center gap-2 text-xs text-[#667085]">
                          <span
                            className={`font-semibold ${
                              msg.sender === "idol"
                                ? "text-[var(--accent-text)]"
                                : msg.sender === "fan"
                                ? "text-[#344054]"
                                : "text-[#667085]"
                            }`}
                          >
                            {senderLabel}
                          </span>
                          {msg.timestamp && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {msg.timestamp}
                              </span>
                            </>
                          )}
                        </div>

                        <p
                          lang="ko"
                          className="text-sm text-[#475467] leading-relaxed"
                        >
                          {msg.koreanText}
                        </p>

                        <p className="text-[15px] font-medium text-[#111827] leading-relaxed">
                          {msg.chineseTranslation}
                        </p>

                        {msg.nuanceNote && msg.nuanceNote.trim() !== "" && (
                          <p className="text-xs text-[#475467] bg-[#F8F9FB] px-3 py-2 rounded-lg border border-[#E4E7EC]">
                            <span className="font-semibold text-[var(--accent-text)]">
                              語氣補充：
                            </span>
                            {msg.nuanceNote}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Screenshot Lightbox Modal */}
      {isLightboxOpen && imageDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setIsLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="放大檢視聊天室截圖"
        >
          <div
            className="relative max-w-2xl max-h-[90vh] bg-white rounded-xl p-2 overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              aria-label="關閉預覽"
              className="absolute top-3 right-3 p-1.5 bg-white/90 text-[#111827] rounded-lg border border-[#E4E7EC] hover:bg-white"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={imageDataUrl}
              alt="放大的聊天室截圖"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
};
