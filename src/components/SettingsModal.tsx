import React, { useState } from "react";
import { Globe, Layout, Palette, RotateCcw, X } from "lucide-react";
import { ACCENTS, THEMES, type BgPattern, type DockPosition, type Preferences, type ThemeId, type UIVisibility } from "../types";
import { CANVAS_FONTS, LANGUAGES, UI_FONTS, type TranslationKey } from "../i18n/translations";

interface SettingsModalProps {
    open: boolean;
    prefs: Preferences;
    t: (key: TranslationKey) => string;
    onClose: () => void;
    onChangePrefs: (patch: Partial<Preferences>) => void;
    onChangeUI: (patch: Partial<UIVisibility>) => void;
    onSelectTheme: (themeId: ThemeId) => void;
    onResetDefaults: () => void;
    onOpenLegal: () => void;
}

type TabId = "appearance" | "layout" | "language";

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, prefs, t, onClose, onChangePrefs, onChangeUI, onSelectTheme, onResetDefaults, onOpenLegal }) => {
    const [tab, setTab] = useState<TabId>("appearance");

    if (!open) return null;

    const toggleRow = (label: string, checked: boolean, onChange: () => void, hint?: string) => (
        <label className="flex cursor-pointer items-center justify-between gap-4 py-2.5">
            <div className="min-w-0">
                <div className="text-sm font-medium text-zinc-800 dark:text-zinc-100">{label}</div>
                {hint && <div className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</div>}
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={onChange}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "btn-accent" : "bg-zinc-200 dark:bg-zinc-700"}`}
            >
                <span
                    className={`block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        checked ? "translate-x-6 rtl:-translate-x-6" : "translate-x-1 rtl:-translate-x-1"
                    }`}
                />
            </button>
        </label>
    );

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl studio-dock">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-zinc-200/80 px-5 py-4 dark:border-zinc-700/60">
                    <div>
                        <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">{t("settingsTitle")}</h2>
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{t("settingsSubtitle")}</p>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label={t("close")}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900/6 dark:hover:bg-white/10"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-1 border-b border-zinc-200/80 px-5 py-2 dark:border-zinc-700/60">
                    {(
                        [
                            { id: "appearance", label: t("tabAppearance"), icon: Palette },
                            { id: "layout", label: t("tabLayout"), icon: Layout },
                            { id: "language", label: t("tabLanguage"), icon: Globe },
                        ] as const
                    ).map((item) => {
                        const Icon = item.icon;
                        const active = tab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => setTab(item.id)}
                                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                    active ? "bg-accent-soft text-accent font-semibold" : "text-zinc-600 hover:bg-zinc-900/5 dark:text-zinc-400 dark:hover:bg-white/8"
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto px-5 py-4 studio-scroll">
                    {tab === "appearance" && (
                        <div className="space-y-6">
                            {/* Themes */}
                            <div>
                                <div className="mb-2.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("themeLabel")}</div>
                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                                    {THEMES.map((themeDef) => {
                                        const active = prefs.themeId === themeDef.id;
                                        return (
                                            <button
                                                key={themeDef.id}
                                                onClick={() => onSelectTheme(themeDef.id)}
                                                className={`flex items-center gap-3 rounded-xl border p-2.5 text-start transition-all ${
                                                    active
                                                        ? "border-accent bg-accent-soft"
                                                        : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700/70 dark:hover:border-zinc-600"
                                                }`}
                                            >
                                                <div
                                                    className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-black/10"
                                                    style={{ backgroundColor: themeDef.canvasBg }}
                                                >
                                                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: themeDef.accentPreview }} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                                        {t(`theme_${themeDef.id}` as TranslationKey)}
                                                    </div>
                                                    <div className="text-[11px] text-zinc-400">{themeDef.mode === "dark" ? t("dark") : t("light")}</div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Accent Color */}
                            <div>
                                <div className="mb-2.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("accentLabel")}</div>
                                <div className="flex flex-wrap gap-2">
                                    {ACCENTS.map((acc) => {
                                        const active = prefs.accentId === acc.id;
                                        return (
                                            <button
                                                key={acc.id}
                                                onClick={() => onChangePrefs({ accentId: acc.id })}
                                                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                    active
                                                        ? "border-accent bg-accent-soft text-accent"
                                                        : "border-zinc-200 text-zinc-700 hover:bg-zinc-900/5 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-white/5"
                                                }`}
                                            >
                                                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: acc.hex }} />
                                                {acc.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Canvas Surface */}
                            <div>
                                <div className="mb-2.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("canvasSurface")}</div>
                                <div className="grid grid-cols-4 gap-2">
                                    {(["dots", "grid", "lines", "blank"] as BgPattern[]).map((pat) => (
                                        <button
                                            key={pat}
                                            onClick={() => onChangePrefs({ bgPattern: pat })}
                                            className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                                                prefs.bgPattern === pat
                                                    ? "border-accent bg-accent-soft text-accent font-semibold"
                                                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-900/5 dark:border-zinc-700 dark:text-zinc-300"
                                            }`}
                                        >
                                            {t(pat)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="divide-y divide-zinc-200/70 border-t border-zinc-200/70 pt-1 dark:divide-zinc-700/60 dark:border-zinc-700/60">
                                {toggleRow(t("snapToGrid"), prefs.snapToGrid, () => onChangePrefs({ snapToGrid: !prefs.snapToGrid }))}
                                {toggleRow(t("smartGuides"), prefs.smartGuides, () => onChangePrefs({ smartGuides: !prefs.smartGuides }))}
                            </div>
                        </div>
                    )}

                    {tab === "layout" && (
                        <div className="space-y-6">
                            {/* Tool Dock Position */}
                            <div>
                                <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("dockPosition")}</div>
                                <div className="grid grid-cols-3 gap-2">
                                    {(
                                        [
                                            { id: "bottom", label: t("dockBottom") },
                                            { id: "left", label: t("dockLeft") },
                                            { id: "right", label: t("dockRight") },
                                        ] as { id: DockPosition; label: string }[]
                                    ).map((pos) => (
                                        <button
                                            key={pos.id}
                                            onClick={() => onChangePrefs({ dockPosition: pos.id })}
                                            className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                                                prefs.dockPosition === pos.id
                                                    ? "border-accent bg-accent-soft text-accent font-semibold"
                                                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-900/5 dark:border-zinc-700 dark:text-zinc-300"
                                            }`}
                                        >
                                            {pos.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Control Density */}
                            <div>
                                <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("density")}</div>
                                <div className="grid grid-cols-2 gap-2">
                                    {(["comfortable", "compact"] as const).map((d) => (
                                        <button
                                            key={d}
                                            onClick={() => onChangePrefs({ density: d })}
                                            className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                                                prefs.density === d
                                                    ? "border-accent bg-accent-soft text-accent font-semibold"
                                                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-900/5 dark:border-zinc-700 dark:text-zinc-300"
                                            }`}
                                        >
                                            {t(d)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Hide / Show UI switches */}
                            <div>
                                <div className="mb-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("visibilityHeading")}</div>
                                <div className="divide-y divide-zinc-200/70 dark:divide-zinc-700/60">
                                    {toggleRow(t("compactDock"), prefs.ui.compactDock, () => onChangeUI({ compactDock: !prefs.ui.compactDock }), t("compactDockHint"))}
                                    {toggleRow(t("showUndoRedo"), prefs.ui.showUndoRedo, () => onChangeUI({ showUndoRedo: !prefs.ui.showUndoRedo }))}
                                    {toggleRow(t("showZoomControls"), prefs.ui.showZoomControls, () => onChangeUI({ showZoomControls: !prefs.ui.showZoomControls }))}
                                    {toggleRow(t("showMinimap"), prefs.showMinimap, () => onChangePrefs({ showMinimap: !prefs.showMinimap }))}
                                    {toggleRow(t("showCommandButton"), prefs.ui.showCommandButton, () => onChangeUI({ showCommandButton: !prefs.ui.showCommandButton }))}
                                    {toggleRow(t("showPresentButton"), prefs.ui.showPresentButton, () => onChangeUI({ showPresentButton: !prefs.ui.showPresentButton }))}
                                    {toggleRow(t("showDimensions"), prefs.ui.showDimensions, () => onChangeUI({ showDimensions: !prefs.ui.showDimensions }))}
                                    {toggleRow(t("focusMode"), prefs.ui.focusMode, () => {
                                        onChangeUI({ focusMode: !prefs.ui.focusMode });
                                        if (!prefs.ui.focusMode) onClose();
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {tab === "language" && (
                        <div className="space-y-6">
                            {/* Language Picker */}
                            <div>
                                <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("languageLabel")}</div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {LANGUAGES.map((lang) => {
                                        const active = prefs.language === lang.code;
                                        return (
                                            <button
                                                key={lang.code}
                                                onClick={() =>
                                                    onChangePrefs({
                                                        language: lang.code,
                                                        uiFont: lang.defaultUIFont,
                                                        defaultCanvasFont: lang.defaultCanvasFont,
                                                        direction: "auto",
                                                    })
                                                }
                                                className={`rounded-xl border px-3 py-2 text-start transition-all ${
                                                    active ? "border-accent bg-accent-soft" : "border-zinc-200 hover:bg-zinc-900/5 dark:border-zinc-700 dark:hover:bg-white/5"
                                                }`}
                                            >
                                                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{lang.nativeName}</div>
                                                <div className="text-[11px] text-zinc-400">
                                                    {lang.name} · {lang.dir.toUpperCase()}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Layout Direction Override */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("directionLabel")}</div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {(["auto", "ltr", "rtl"] as const).map((dir) => (
                                            <button
                                                key={dir}
                                                onClick={() => onChangePrefs({ direction: dir })}
                                                className={`rounded-xl border py-2 text-xs font-medium uppercase transition-colors ${
                                                    prefs.direction === dir
                                                        ? "border-accent bg-accent-soft text-accent font-semibold"
                                                        : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                                                }`}
                                            >
                                                {dir === "auto" ? t("auto") : dir}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("canvasDirLabel")}</div>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {(["auto", "ltr", "rtl"] as const).map((dir) => (
                                            <button
                                                key={dir}
                                                onClick={() => onChangePrefs({ canvasTextDir: dir })}
                                                className={`rounded-xl border py-2 text-xs font-medium uppercase transition-colors ${
                                                    prefs.canvasTextDir === dir
                                                        ? "border-accent bg-accent-soft text-accent font-semibold"
                                                        : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                                                }`}
                                            >
                                                {dir === "auto" ? t("auto") : dir}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* UI Font Selector */}
                            <div>
                                <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("uiFontLabel")}</div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {UI_FONTS.map((f) => {
                                        const active = prefs.uiFont === f.id;
                                        return (
                                            <button
                                                key={f.id}
                                                onClick={() => onChangePrefs({ uiFont: f.id })}
                                                style={{ fontFamily: f.css }}
                                                className={`rounded-xl border px-3 py-2 text-start transition-colors ${
                                                    active ? "border-accent bg-accent-soft" : "border-zinc-200 hover:bg-zinc-900/5 dark:border-zinc-700 dark:hover:bg-white/5"
                                                }`}
                                            >
                                                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{f.label}</div>
                                                <div className="text-xs text-zinc-500 dark:text-zinc-400">{f.sample}</div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Default Canvas Font Selector */}
                            <div>
                                <div className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{t("canvasFontLabel")}</div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {CANVAS_FONTS.map((f) => {
                                        const active = prefs.defaultCanvasFont === f.id;
                                        return (
                                            <button
                                                key={f.id}
                                                onClick={() => onChangePrefs({ defaultCanvasFont: f.id })}
                                                className={`rounded-xl border px-3 py-2 text-start text-xs font-medium transition-colors ${
                                                    active
                                                        ? "border-accent bg-accent-soft text-accent font-semibold"
                                                        : "border-zinc-200 text-zinc-700 hover:bg-zinc-900/5 dark:border-zinc-700 dark:text-zinc-300"
                                                }`}
                                            >
                                                {f.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-zinc-200/80 px-5 py-3 dark:border-zinc-700/60">
                    <button
                        onClick={onResetDefaults}
                        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-900/5 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-200"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t("resetDefaults")}
                    </button>
                    <button
                        onClick={onOpenLegal}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-900/5 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-200"
                    >
                        Privacy & Terms
                    </button>
                    <button onClick={onClose} className="btn-accent rounded-xl px-4 py-1.5 text-xs font-semibold">
                        {t("done")}
                    </button>
                </div>
            </div>
        </div>
    );
};
