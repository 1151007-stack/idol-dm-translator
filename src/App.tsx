import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { ChatTranslator } from "./components/ChatTranslator";
import { ReplyTranslator } from "./components/ReplyTranslator";
import type { ActiveTab, IdolSubscription, ThemePreset } from "./types";

const STORAGE_KEY = "bubblenote_subscriptions_v1";
const SELECTED_IDOL_KEY = "bubblenote_selected_idol_v1";
const THEME_COLOR_KEY = "bubblenote_theme_color_v1";

export const THEME_PRESETS: ThemePreset[] = [
  { id: "cobalt", name: "星夜鈷藍", hex: "#3B5BDB" },
  { id: "rose", name: "應援玫瑰粉", hex: "#E11D48" },
  { id: "lavender", name: "夢幻丁香紫", hex: "#7C3AED" },
  { id: "mint", name: "翡翠薄荷綠", hex: "#0F766E" },
  { id: "amber", name: "暖陽琥珀橘", hex: "#C2410C" },
  { id: "ink", name: "極簡純墨黑", hex: "#18181B" },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixWithWhite(hex: string, weight: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#EEF2FF";
  return rgbToHex(
    rgb.r * weight + 255 * (1 - weight),
    rgb.g * weight + 255 * (1 - weight),
    rgb.b * weight + 255 * (1 - weight)
  );
}

function darkenHex(hex: string, factor: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#364FC7";
  return rgbToHex(rgb.r * factor, rgb.g * factor, rgb.b * factor);
}

function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

function applyThemeColor(hex: string) {
  const validHex = hexToRgb(hex) ? hex : "#3B5BDB";
  const lum = getRelativeLuminance(validHex);
  const fg = lum > 0.42 ? "#111827" : "#FFFFFF";
  // Ensure text on light surfaces stays crisp & WCAG AA legible even if user picks a pastel custom color
  const textColor = lum > 0.32 ? darkenHex(validHex, 0.58) : validHex;

  const root = document.documentElement.style;
  root.setProperty("--accent", validHex);
  root.setProperty("--accent-hover", darkenHex(validHex, 0.86));
  root.setProperty("--accent-fg", fg);
  root.setProperty("--accent-text", textColor);
  root.setProperty("--accent-soft", mixWithWhite(validHex, 0.11));
  root.setProperty("--accent-soft-hover", mixWithWhite(validHex, 0.18));
  root.setProperty("--accent-tint", mixWithWhite(validHex, 0.06));
  root.setProperty("--accent-border", mixWithWhite(validHex, 0.3));
}

function loadInitialSubscriptions(): IdolSubscription[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("chat");
  const [subscriptions, setSubscriptions] = useState<IdolSubscription[]>(
    loadInitialSubscriptions
  );
  const [selectedIdolId, setSelectedIdolId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SELECTED_IDOL_KEY);
    } catch {
      return null;
    }
  });
  const [themeColor, setThemeColor] = useState<string>(() => {
    try {
      return localStorage.getItem(THEME_COLOR_KEY) || "#3B5BDB";
    } catch {
      return "#3B5BDB";
    }
  });

  useEffect(() => {
    applyThemeColor(themeColor);
    try {
      localStorage.setItem(THEME_COLOR_KEY, themeColor);
    } catch {
      // Ignore storage errors
    }
  }, [themeColor]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
    } catch {
      // Ignore storage quota errors
    }
  }, [subscriptions]);

  useEffect(() => {
    try {
      if (selectedIdolId) {
        localStorage.setItem(SELECTED_IDOL_KEY, selectedIdolId);
      } else {
        localStorage.removeItem(SELECTED_IDOL_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [selectedIdolId]);

  const handleAddSubscription = (sub: Omit<IdolSubscription, "id">) => {
    const newItem: IdolSubscription = {
      ...sub,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setSubscriptions((prev) => [newItem, ...prev]);
    setSelectedIdolId(newItem.id);
  };

  const handleUpdateSubscription = (updated: IdolSubscription) => {
    setSubscriptions((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleDeleteSubscription = (id: string) => {
    setSubscriptions((prev) => prev.filter((item) => item.id !== id));
    if (selectedIdolId === id) {
      setSelectedIdolId(null);
    }
  };

  const selectedIdol =
    subscriptions.find((item) => item.id === selectedIdolId) || null;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F9FB] text-[#111827]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        subscriptions={subscriptions}
        selectedIdolId={selectedIdolId}
        onSelectIdol={setSelectedIdolId}
        onAddSubscription={handleAddSubscription}
        onUpdateSubscription={handleUpdateSubscription}
        onDeleteSubscription={handleDeleteSubscription}
        themeColor={themeColor}
        themePresets={THEME_PRESETS}
        onChangeThemeColor={setThemeColor}
      />

      <main className="flex-1 min-w-0">
        <div className="max-w-4xl mx-auto px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
          {activeTab === "chat" ? (
            <ChatTranslator selectedIdol={selectedIdol} />
          ) : (
            <ReplyTranslator
              key={selectedIdol?.id || "none"}
              selectedIdol={selectedIdol}
            />
          )}
        </div>
      </main>
    </div>
  );
}
