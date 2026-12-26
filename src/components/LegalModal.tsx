import React, { useState } from "react";
import { LockKeyhole, Scale, X } from "lucide-react";

interface LegalModalProps {
    open: boolean;
    onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ open, onClose }) => {
    const [tab, setTab] = useState<"privacy" | "terms">("privacy");

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl studio-dock">
                <div className="flex items-start justify-between border-b border-zinc-200/80 px-5 py-4 dark:border-zinc-700/60">
                    <div>
                        <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">Privacy & Terms</h2>
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">How Sketchora handles your data</p>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-900/6 dark:hover:bg-white/10"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="flex items-center gap-1 border-b border-zinc-200/80 px-5 py-2 dark:border-zinc-700/60">
                    <button
                        onClick={() => setTab("privacy")}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                            tab === "privacy" ? "bg-accent-soft text-accent font-semibold" : "text-zinc-600 hover:bg-zinc-900/5 dark:text-zinc-400 dark:hover:bg-white/8"
                        }`}
                    >
                        <LockKeyhole className="h-3.5 w-3.5" />
                        Privacy
                    </button>
                    <button
                        onClick={() => setTab("terms")}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                            tab === "terms" ? "bg-accent-soft text-accent font-semibold" : "text-zinc-600 hover:bg-zinc-900/5 dark:text-zinc-400 dark:hover:bg-white/8"
                        }`}
                    >
                        <Scale className="h-3.5 w-3.5" />
                        Terms
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5 studio-scroll">
                    {tab === "privacy" ? (
                        <div className="space-y-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">Your board stays in your browser</h3>
                                <p>
                                    Sketchora currently runs in your browser. Boards, workspaces, projects, preferences, and active selections are stored locally using browser
                                    storage. This app does not upload board content to a Sketchora server.
                                </p>
                            </section>

                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">No account or data-sharing service</h3>
                                <p>
                                    There is no account, analytics dashboard, remote board database, or automatic cloud sharing in the current app. Actions such as export, import,
                                    and clipboard copy happen on your device or in your browser.
                                </p>
                            </section>

                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">Encryption status</h3>
                                <p>
                                    Browser storage is local to this app on this device, but the app does not currently claim application-level end-to-end encryption for locally
                                    stored content. End-to-end encrypted cloud sync is a planned feature and will not be enabled until it is implemented and clearly documented.
                                </p>
                            </section>

                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">Deleting data</h3>
                                <p>
                                    Clearing this site's browser data removes local workspaces and boards. Export a JSON backup before clearing browser storage if you need to keep
                                    a copy.
                                </p>
                            </section>

                            <p className="text-xs text-zinc-500 dark:text-zinc-400">Last updated: December 24, 2026</p>
                        </div>
                    ) : (
                        <div className="space-y-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">Use at your own discretion</h3>
                                <p>
                                    Sketchora is provided as-is for creating and editing visual boards. You are responsible for the content you create, import, export, or share
                                    outside the app.
                                </p>
                            </section>

                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">Local storage responsibility</h3>
                                <p>
                                    Your boards are stored in browser storage and may be lost if browser data is cleared, the site profile is removed, or local device data becomes
                                    unavailable. Export backups of important boards.
                                </p>
                            </section>

                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">No availability guarantee</h3>
                                <p>The current app is offered without a promise of uninterrupted availability, remote backups, or preservation of locally stored data.</p>
                            </section>

                            <section>
                                <h3 className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">Future features</h3>
                                <p>
                                    Accounts, cloud synchronization, collaboration, and server storage may be introduced in the future. Those features will change the data-handling
                                    terms and will be reflected clearly before they become active.
                                </p>
                            </section>

                            <p className="text-xs text-zinc-500 dark:text-zinc-400">Last updated: December 24, 2026</p>
                        </div>
                    )}
                </div>

                <div className="flex justify-end border-t border-zinc-200/80 px-5 py-3 dark:border-zinc-700/60">
                    <button onClick={onClose} className="btn-accent rounded-xl px-4 py-1.5 text-xs font-semibold">
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};
