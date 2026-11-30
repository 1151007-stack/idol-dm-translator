import React, { useState } from "react";
import { Copy, Check, Send, AlertCircle } from "lucide-react";
import type {
  IdolSubscription,
  ReplyTone,
  ReplyTranslationResult,
} from "../types";

interface ReplyTranslatorProps {
  selectedIdol: IdolSubscription | null;
}

const TONE_OPTIONS: { value: ReplyTone; label: string; desc: string }[] = [
  { value: "polite", label: "溫柔敬語", desc: "親切有禮的標準 해요체" },
  { value: "affectionate", label: "親切可愛", desc: "微撒嬌感，適合日常互動" },
  { value: "cheer", label: "簡短應援", desc: "精簡有力，適合字數限制" },
];

export const ReplyTranslator: React.FC<ReplyTranslatorProps> = ({ selectedIdol }) => {
  const [chineseText, setChineseText] = useState("");
  const [tone, setTone] = useState<ReplyTone>("polite");
  const [idolCallName, setIdolCallName] = useState(
    selectedIdol ? selectedIdol.nickname : ""
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReplyTranslationResult | null>(null);
  const [copiedMain, setCopiedMain] = useState(false);
  const [copiedAlt, setCopiedAlt] = useState(false);

  const handleTranslate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chineseText.trim()) {
      setError("請輸入想對偶像說的中文內容。");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/translate-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chineseText: chineseText.trim(),
          tone,
          idolCallName: idolCallName.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "翻譯失敗，請稍後再試。");
      }
      setResult(data as ReplyTranslationResult);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "翻譯過程發生錯誤。";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string, which: "main" | "alt") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "main") {
        setCopiedMain(true);
        setTimeout(() => setCopiedMain(false), 2000);
      } else {
        setCopiedAlt(true);
        setTimeout(() => setCopiedAlt(false), 2000);
      }
    } catch {
      setError("無法存取剪貼簿，請手動選取文字複製。");
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <header className="space-y-1.5">
        <h1 className="text-2xl lg:text-[28px] font-bold tracking-tight text-[#111827] [text-wrap:balance]">
          將你想說的話翻譯
        </h1>
        <p className="text-sm text-[#667085] leading-relaxed">
          輸入想對偶像說的中文，幫你轉換成自然道地、不造成語氣誤會的韓文，一鍵複製貼上到 Bubble 或 Weverse DM。
        </p>
      </header>

      {/* Input Composer */}
      <form
        onSubmit={handleTranslate}
        className="bg-white border border-[#E4E7EC] rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Tone Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#344054]">
              訊息語氣
            </span>
            <div
              role="group"
              aria-label="訊息語氣"
              className="inline-flex items-center gap-1 p-1 bg-[#F1F3F7] rounded-lg"
            >
              {TONE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTone(option.value)}
                  title={option.desc}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    tone === option.value
                      ? "bg-white text-[#111827] shadow-xs"
                      : "text-[#667085] hover:text-[#111827]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Idol Calling Name */}
          <div className="sm:w-60 space-y-1.5">
            <label
              htmlFor="idol-call-name"
              className="block text-xs font-medium text-[#344054]"
            >
              對偶像的稱呼（選填）
            </label>
            <input
              id="idol-call-name"
              type="text"
              value={idolCallName}
              onChange={(e) => setIdolCallName(e.target.value)}
              placeholder="例如：오빠 / 언니 / 名字"
              maxLength={24}
              className="w-full px-3 py-1.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        {/* Chinese Input Textarea */}
        <div className="space-y-2">
          <label
            htmlFor="chinese-reply-input"
            className="block text-xs font-medium text-[#344054]"
          >
            想說的中文內容
          </label>
          <textarea
            id="chinese-reply-input"
            rows={4}
            value={chineseText}
            onChange={(e) => setChineseText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                handleTranslate();
              }
            }}
            maxLength={1200}
            placeholder="例如：今天天氣變冷了，出門記得穿暖一點！不管做什麼我都一直在這裡支持你喔。"
            className="w-full px-3.5 py-3 text-[15px] leading-relaxed bg-[#F8F9FB] border border-[#D0D5DD] rounded-lg text-[#111827] placeholder:text-[#98A2B3] focus:bg-white focus:outline-none focus:border-[var(--accent)] resize-y"
          />
          <div className="flex items-center justify-between text-xs text-[#667085]">
            <span>按 Ctrl+Enter / Cmd+Enter 快速翻譯</span>
            <span className="font-mono tabular-nums">
              {chineseText.length} / 1200
            </span>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading || !chineseText.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{isLoading ? "翻譯中..." : "翻譯成韓文"}</span>
          </button>
        </div>
      </form>

      {/* Output Section */}
      <section aria-label="韓文翻譯結果" className="space-y-3">
        <h2 className="text-base font-semibold text-[#111827]">韓文翻譯結果</h2>

        <div className="bg-white border border-[#E4E7EC] rounded-xl min-h-[200px] flex flex-col">
          {error && (
            <div
              role="alert"
              className="p-5 flex items-center gap-2.5 text-sm text-[#B42318] bg-[#FEF3F2] border-b border-[#FEE4E2] rounded-t-xl"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {isLoading && (
            <div className="p-6 space-y-4 animate-pulse">
              <div className="h-6 w-3/4 bg-[var(--accent-soft)] rounded" />
              <div className="h-4 w-1/2 bg-[#F1F3F7] rounded" />
              <div className="h-4 w-2/3 bg-[#F1F3F7] rounded" />
            </div>
          )}

          {!isLoading && !result && !error && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-[#344054] mb-1">
                準備好把心意傳達給偶像了嗎
              </p>
              <p className="text-xs text-[#667085] max-w-md leading-relaxed">
                翻譯完成後會附上「語意回譯確認」，讓你在複製傳送前完全放心沒有翻錯意思。
              </p>
            </div>
          )}

          {!isLoading && result && (
            <div className="divide-y divide-[#E4E7EC]">
              {/* Primary Korean Result + Copy Button */}
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <p
                    lang="ko"
                    className="text-lg font-medium text-[#111827] leading-relaxed select-all"
                  >
                    {result.koreanText}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(result.koreanText, "main")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      copiedMain
                        ? "bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]"
                        : "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)] hover:bg-[var(--accent-soft-hover)]"
                    }`}
                  >
                    {copiedMain ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>已複製</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>複製</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Back Translation & Explanation */}
                <div className="pt-2 space-y-2 text-sm">
                  <p className="text-[#344054]">
                    <span className="font-semibold text-[#111827]">
                      語意回譯確認：
                    </span>
                    {result.backTranslation}
                  </p>
                  {result.explanation && (
                    <p className="text-xs text-[#667085] leading-relaxed">
                      <span className="font-semibold text-[#475467]">
                        語氣說明：
                      </span>
                      {result.explanation}
                    </p>
                  )}
                </div>
              </div>

              {/* Alternative Option */}
              {result.alternativeKorean && (
                <div className="px-6 py-4 bg-[#F8F9FB] rounded-b-xl flex items-center justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-xs font-medium text-[#667085]">
                      另一種說法（備選）
                    </span>
                    <p
                      lang="ko"
                      className="text-sm font-medium text-[#111827] leading-relaxed select-all"
                    >
                      {result.alternativeKorean}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(result.alternativeKorean, "alt")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] hover:bg-[#F8F9FB] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedAlt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                        <span className="text-[#16A34A]">已複製</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>複製</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
