import React, { useState } from "react";
import {
  MessageSquareText,
  SendHorizontal,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  CalendarHeart,
  Palette,
} from "lucide-react";
import type { ActiveTab, IdolSubscription, ThemePreset } from "../types";

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  subscriptions: IdolSubscription[];
  selectedIdolId: string | null;
  onSelectIdol: (id: string | null) => void;
  onAddSubscription: (sub: Omit<IdolSubscription, "id">) => void;
  onUpdateSubscription: (sub: IdolSubscription) => void;
  onDeleteSubscription: (id: string) => void;
  themeColor: string;
  themePresets: ThemePreset[];
  onChangeThemeColor: (hex: string) => void;
}

function calculateSubscriptionDays(startDateStr: string): {
  label: string;
  isFuture: boolean;
} {
  if (!startDateStr) return { label: "D+1", isFuture: false };
  const parts = startDateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return { label: "D+1", isFuture: false };
  }
  const [year, month, day] = parts;
  const start = new Date(year, month - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: `D-${Math.abs(diffDays)}`, isFuture: true };
  }
  return { label: `D+${diffDays + 1}`, isFuture: false };
}

function formatDisplayDate(dateStr: string): string {
  return dateStr.replaceAll("-", ".");
}

function getTodayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  subscriptions,
  selectedIdolId,
  onSelectIdol,
  onAddSubscription,
  onUpdateSubscription,
  onDeleteSubscription,
  themeColor,
  themePresets,
  onChangeThemeColor,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [startDate, setStartDate] = useState(getTodayDateInput());
  const [platform, setPlatform] = useState<IdolSubscription["platform"]>("Bubble");
  const [formError, setFormError] = useState("");

  const openAddForm = () => {
    setEditingId(null);
    setNickname("");
    setStartDate(getTodayDateInput());
    setPlatform("Bubble");
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditForm = (sub: IdolSubscription, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(sub.id);
    setNickname(sub.nickname);
    setStartDate(sub.startDate);
    setPlatform(sub.platform);
    setFormError("");
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) {
      setFormError("請輸入偶像暱稱");
      return;
    }
    if (!startDate) {
      setFormError("請選擇訂閱日期");
      return;
    }

    if (editingId) {
      onUpdateSubscription({
        id: editingId,
        nickname: trimmed,
        startDate,
        platform,
      });
    } else {
      onAddSubscription({
        nickname: trimmed,
        startDate,
        platform,
      });
    }
    setIsFormOpen(false);
    setEditingId(null);
    setFormError("");
  };

  const handleCancel = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setFormError("");
  };

  const isCustomColor = !themePresets.some(
    (p) => p.hex.toLowerCase() === themeColor.toLowerCase()
  );

  return (
    <aside className="w-full lg:w-[276px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E4E7EC] flex flex-col">
      {/* Brand Wordmark */}
      <div className="px-5 py-5 border-b border-[#E4E7EC] flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap">
          BubbleNote
        </span>
      </div>

      {/* Primary Mode Switch Navigation */}
      <nav aria-label="主要功能" className="p-3 space-y-1 border-b border-[#E4E7EC]">
        <button
          type="button"
          onClick={() => onSelectTab("chat")}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            activeTab === "chat"
              ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold"
              : "text-[#475467] font-medium hover:bg-[#F8F9FB] hover:text-[#111827]"
          }`}
        >
          <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>聊天室翻譯</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("reply")}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            activeTab === "reply"
              ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold"
              : "text-[#475467] font-medium hover:bg-[#F8F9FB] hover:text-[#111827]"
          }`}
        >
          <SendHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>將你想說的話翻譯</span>
        </button>
      </nav>

      {/* Subscription Days Tracker */}
      <section aria-label="訂閱天數" className="flex-1 flex flex-col p-4 min-h-0">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-[#111827]">訂閱天數</h2>
          {!isFormOpen && (
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--accent-soft)] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新增</span>
            </button>
          )}
        </div>

        {isFormOpen && (
          <form
            onSubmit={handleSubmit}
            className="mb-4 p-3.5 rounded-lg bg-[#F8F9FB] border border-[#E4E7EC] space-y-3"
          >
            <div>
              <label
                htmlFor="idol-nickname"
                className="block text-xs font-medium text-[#344054] mb-1"
              >
                偶像暱稱
              </label>
              <input
                id="idol-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="例如：민규 / 楷燦"
                maxLength={24}
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#D0D5DD] rounded-md text-[#111827] placeholder:text-[#98A2B3] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="idol-start-date"
                className="block text-xs font-medium text-[#344054] mb-1"
              >
                訂閱日期
              </label>
              <input
                id="idol-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#D0D5DD] rounded-md text-[#111827] font-mono tabular-nums focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="idol-platform"
                className="block text-xs font-medium text-[#344054] mb-1"
              >
                平台
              </label>
              <select
                id="idol-platform"
                value={platform}
                onChange={(e) =>
                  setPlatform(e.target.value as IdolSubscription["platform"])
                }
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#D0D5DD] rounded-md text-[#111827] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="Bubble">Bubble</option>
                <option value="Weverse DM">Weverse DM</option>
                <option value="Fromm">Fromm</option>
                <option value="其他">其他</option>
              </select>
            </div>

            {formError && (
              <p className="text-xs text-[#DC2626]" role="alert">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#475467] hover:text-[#111827] rounded-md whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>取消</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>儲存</span>
              </button>
            </div>
          </form>
        )}

        {subscriptions.length === 0 ? (
          <div className="py-6 px-3 text-center border border-dashed border-[#E4E7EC] rounded-lg">
            <CalendarHeart
              className="w-5 h-5 text-[#98A2B3] mx-auto mb-2"
              aria-hidden="true"
            />
            <p className="text-xs text-[#667085] leading-relaxed mb-3">
              尚未新增訂閱紀錄，記錄與愛豆相伴的每一天。
            </p>
            {!isFormOpen && (
              <button
                type="button"
                onClick={openAddForm}
                className="px-3 py-1.5 text-xs font-medium text-[var(--accent-text)] bg-[var(--accent-soft)] hover:bg-[var(--accent-soft-hover)] rounded-md transition-colors whitespace-nowrap"
              >
                新增第一筆訂閱
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#F1F3F7] overflow-y-auto">
            {subscriptions.map((sub) => {
              const { label } = calculateSubscriptionDays(sub.startDate);
              const isSelected = selectedIdolId === sub.id;

              return (
                <div
                  key={sub.id}
                  onClick={() => onSelectIdol(isSelected ? null : sub.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectIdol(isSelected ? null : sub.id);
                    }
                  }}
                  title="點擊可設為目前翻譯對象"
                  className={`group py-3 px-2.5 -mx-2.5 rounded-lg cursor-pointer transition-colors ${
                    isSelected ? "bg-[var(--accent-tint)]" : "hover:bg-[#F8F9FB]"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-sm font-semibold truncate ${
                          isSelected ? "text-[var(--accent-text)]" : "text-[#111827]"
                        }`}
                      >
                        {sub.nickname}
                      </span>
                      {isSelected && (
                        <Check
                          className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0"
                          aria-label="已設為目前對象"
                        />
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-[var(--accent-text)] shrink-0">
                      {label}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-[#667085] truncate">
                      <span>{sub.platform}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDisplayDate(sub.startDate)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEditForm(sub, e)}
                        aria-label={`編輯 ${sub.nickname}`}
                        className="p-1 text-[#667085] hover:text-[#111827] rounded"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSubscription(sub.id);
                        }}
                        aria-label={`刪除 ${sub.nickname}`}
                        className="p-1 text-[#667085] hover:text-[#DC2626] rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {subscriptions.length > 0 && (
          <p className="mt-auto pt-4 text-[11px] text-[#98A2B3] leading-relaxed">
            點擊清單中的偶像，翻譯時會自動帶入對象名稱與語境。
          </p>
        )}
      </section>

      {/* Theme Color Selector */}
      <section
        aria-label="主題顏色"
        className="px-4 py-3.5 border-t border-[#E4E7EC] space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#344054]">主題顏色</span>
          <span className="font-mono text-[11px] text-[#667085] uppercase">
            {themeColor}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {themePresets.map((preset) => {
            const isActive =
              preset.hex.toLowerCase() === themeColor.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeThemeColor(preset.hex)}
                title={preset.name}
                aria-label={`切換主題顏色：${preset.name}`}
                aria-pressed={isActive}
                style={{ backgroundColor: preset.hex }}
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111827] ${
                  isActive
                    ? "ring-2 ring-offset-2 ring-[#111827] scale-105"
                    : "hover:scale-110"
                }`}
              >
                {isActive && (
                  <Check className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                )}
              </button>
            );
          })}

          <label
            title="自訂應援色"
            aria-label="自訂主題顏色"
            className={`relative w-6 h-6 rounded-full border border-[#D0D5DD] flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
              isCustomColor
                ? "ring-2 ring-offset-2 ring-[#111827]"
                : "bg-[#F8F9FB]"
            }`}
            style={isCustomColor ? { backgroundColor: themeColor } : undefined}
          >
            <Palette
              className={`w-3.5 h-3.5 ${
                isCustomColor ? "text-white mix-blend-difference" : "text-[#475467]"
              }`}
              aria-hidden="true"
            />
            <input
              type="color"
              value={themeColor}
              onChange={(e) => onChangeThemeColor(e.target.value)}
              className="sr-only"
            />
          </label>
        </div>
      </section>
    </aside>
  );
};
