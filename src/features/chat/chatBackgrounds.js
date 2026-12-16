import { getMediaUrl } from "@/lib/utils";

export const CHAT_BACKGROUND_PRESETS = [
  {
    id: "",
    label: "Default",
    style: {},
    previewClass: "bg-muted/50",
  },
  {
    id: "preset:indigo-aurora",
    label: "Indigo Aurora",
    style: {
      backgroundImage:
        "radial-gradient(circle at 15% 20%, rgba(99, 102, 241, 0.22), transparent 45%), radial-gradient(circle at 85% 80%, rgba(56, 189, 248, 0.2), transparent 45%)",
    },
  },
  {
    id: "preset:sunset-glow",
    label: "Sunset Glow",
    style: {
      backgroundImage:
        "radial-gradient(circle at 20% 25%, rgba(244, 114, 182, 0.2), transparent 48%), radial-gradient(circle at 80% 75%, rgba(251, 146, 60, 0.2), transparent 48%)",
    },
  },
  {
    id: "preset:emerald-calm",
    label: "Emerald Calm",
    style: {
      backgroundImage:
        "radial-gradient(circle at 25% 20%, rgba(16, 185, 129, 0.2), transparent 50%), radial-gradient(circle at 75% 85%, rgba(20, 184, 166, 0.18), transparent 45%)",
    },
  },
  {
    id: "preset:violet-nebula",
    label: "Violet Nebula",
    style: {
      backgroundImage:
        "linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(59, 130, 246, 0.12) 50%, rgba(236, 72, 153, 0.14) 100%)",
    },
  },
  {
    id: "preset:dot-matrix",
    label: "Dot Matrix",
    style: {
      backgroundImage:
        "radial-gradient(rgba(99, 102, 241, 0.22) 1.25px, transparent 1.25px)",
      backgroundSize: "18px 18px",
    },
  },
];

export function getChatBackgroundProps(chatBackground = "") {
  if (!chatBackground) {
    return { style: undefined, isCustomImage: false };
  }

  const preset = CHAT_BACKGROUND_PRESETS.find((p) => p.id === chatBackground);
  if (preset) {
    return { style: preset.style, isCustomImage: false };
  }

  const imageUrl = getMediaUrl(chatBackground);
  return {
    style: {
      backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.18), rgba(15, 23, 42, 0.18)), url("${imageUrl}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    },
    isCustomImage: true,
  };
}
