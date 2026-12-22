<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/wriiter-symbol-white.svg">
    <img src="brand/wriiter-symbol.svg" width="96" alt="Wriiter">
  </picture>
</p>

<h1 align="center">Wriiter</h1>

<p align="center">
  A screenwriting app that runs in your browser.<br>
</p>

<br>

## What it does

- **Writes in screenplay format.** Press Enter for the next element and Tab to change its type. Scene headings, character names and extensions such as V.O. fill themselves in as you type.
- **Keeps your work.** Every script is saved in the browser as you write. ⌘S also writes a `.wriiter` file to disk.
- **Imports and exports common formats.** Open Fountain and Final Draft files, and export PDF, Fountain and Final Draft.

## Run it

```sh
npm install
npm run dev
```

| Command             | What it does                    |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the dev server            |
| `npm run build`     | Type-check and build to `dist/` |
| `npm run preview`   | Serve the built app             |
| `npm test`          | Run the tests                   |

## Keys

-> List is in the app's keyboard sheet under `Settings -> Keyboard shortcuts`.

## Built with

React, TypeScript and Vite.
PDFs rendered with jsPDF. Tests run on Vitest.
