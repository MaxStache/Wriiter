# Wriiter

A screenwriting app that runs in the browser: React 19 + TypeScript + Vite, no backend. Scripts live in IndexedDB; files on disk are an explicit save.

## Commands

- `npm run dev` — dev server on port 5180 (served under `/Wriiter/`)
- `npm test` — vitest, runs in node (no DOM)
- `npm run typecheck` — `tsc --noEmit`; run it and the tests before calling a change done
- `npm run build` — typecheck, then a production build (deployed by `.github/workflows/deploy.yml`)

## Where things live

- `src/lib/` — pure logic, no React: layout geometry (`layout.ts`), pagination, element rules, import/export (Fountain, FDX, PDF), storage, keymap, writing preferences. Tests sit beside it as `*.test.ts`.
- `src/hooks/` — React glue over `lib/` (script reducer, stores, persisted flags).
- `src/components/` — UI. One component per file.
- `src/components/ui/` — shadcn components (copied in, not installed), restyled to Paper: button, dialog, dropdown-menu, select, switch, tabs, toggle, tooltip, radio-group, input, kbd, chip, mini-sheet, and the Settings primitives in `settings.tsx`.
- `src/styles/globals.css` — the only stylesheet: Tailwind, every colour and font token (light and dark), and the few rules utilities can't express (contenteditable pseudo-elements, print).

## Build every feature as a module

Wriiter is meant to grow into something highly customisable, possibly with extensions later. Build each feature so it can be configured, turned off or replaced on its own:

- **One feature, one home.** Its logic goes in its own `lib/` module with a small exported API. UI reaches it through that API, not through internals.
- **Behaviour is data.** Rules, lists and defaults (what Enter creates next, extensions, times of day, shortcuts) are tables or constants that a preference can override, never branches hidden in a component.
- **Every behaviour can be switched or tuned.** Add a preference with a default that matches today's behaviour, and offer it in Settings.
- **Preferences are stores.** App-wide preferences follow the pattern of `lib/keymap.ts` and `lib/writingPrefs.ts`: a module-level value in localStorage under a `wriiter.` key, `get…`, `set…`, `subscribe…`, and a `useSyncExternalStore` hook. Code reads the store at the moment it acts (a keystroke, an Enter), so changes apply without re-rendering. Parsing falls back to the default key by key, so old or broken stored values never break the app. Settings that belong to one script go on the `Script` type instead.
- **Pure core, thin UI.** Functions in `lib/` take what they need as parameters (with defaults that match today's behaviour) instead of reading global state, so they stay testable and can be reused by future extensions.
- **No cross-feature reaching.** Features talk through exported functions and props, not by importing each other's internals or sharing mutable state.

## Conventions

- **Interface text:** never written inline. Every string lives in `src/lib/i18n/en.ts`, with the German one in `de.ts`, and components read it with `useStrings()` (or `getStrings()` outside React). A new string goes into both files: they're typed against each other, and `language.test.ts` catches a missing key. `lib/` modules that need the writer to see something return a code (as `keymap.refusal` and `WriiterError` do), and the UI translates it. Screenplay terms (INT., V.O., CUT TO:, "written by") are content, not interface text.
- **Styling:** Tailwind utilities in `className`, joined with `cn()` from `lib/utils.ts`. Reach for a `components/ui/` component before writing a control by hand; give a new reusable look its own ui component (with `cva` variants) rather than repeating long class strings. Colours and fonts only through the tokens (`bg-card`, `text-muted-foreground`, `text-primary`, `font-script`, …), never raw values, so dark paper keeps working; the exceptions are the paper-choice previews and the loading screen in `index.html`, which shows before the stylesheet arrives (keep its copied colours in step with the tokens). Paper's measurements are exact, so arbitrary values (`text-[11.5px]`) are fine. Dark mode is `data-theme="dark"` on `<html>`, so `dark:` follows the toggle. Chrome that must not print gets `print:hidden`.
- **Design direction:** "Paper", with quiet chrome where the page is the subject. New UI stays restrained.
- **Settings:** the sheet is sectioned (`components/SettingsSheet.tsx`). Put a new setting in the section it belongs to, or add a section with an icon from `components/icons.tsx`.
- **Screenplay geometry:** all of it comes from `lib/layout.ts`. Never hard-code page measurements elsewhere.
- **Storage:** every localStorage key starts with `wriiter.`, so "Erase everything" in Settings finds it. Guard every storage access with `try`, because private windows throw.
- **Comments:** explain why, not what. Keep the existing tone.
- **Dependencies:** none unless there's no reasonable alternative (the runtime ones are React, jsPDF, and the shadcn set: radix-ui, class-variance-authority, clsx, tailwind-merge).
