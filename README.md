# Sketchora

Sketchora is a fast, expressive infinite-canvas studio for diagrams, wireframes, brainstorming, planning, and visual notes. It combines a polished whiteboard interface with vector drawing tools, smart connectors, presentation mode, workspaces, and local-first board storage.

The app is branded **Sketchera** in the interface and project metadata.

## Highlights

- Infinite canvas with pan, zoom, minimap, smart guides, and snap-to-grid
- Shapes, sticky notes, frames, text, freehand drawing, highlighter strokes, lines, arrows, and images
- Bound connectors with straight, curved, and elbow routing
- Selection, grouping, locking, alignment, duplication, undo, and redo
- Frame-based presentation mode
- Workspaces, projects, and multiple boards
- Starter templates for architecture diagrams, flowcharts, mind maps, sprint boards, and wireframes
- PNG, SVG, and JSON export, plus PNG clipboard copying
- JSON board import and clipboard image/text paste
- Light and dark themes, canvas patterns, accent colors, configurable UI density, and dock placement
- English, Arabic, French, Spanish, German, Turkish, Japanese, and Chinese interface support, including RTL layouts
- Browser-local persistence with no required backend

## Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- Lucide React
- HTML Canvas and SVG rendering
- Browser `localStorage`

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm

### Install

```bash
npm install
```

### Run locally

```bash
npm run dev
```

The development server is configured to listen on `0.0.0.0:3000`. Open `http://localhost:3000` in your browser.

### Production build

```bash
npm run build
```

The built static site is written to `dist/`. Preview it locally with:

```bash
npm run preview
```

## Available Scripts

| Command           | Description                                    |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Start the Vite development server on port 3000 |
| `npm run build`   | Create a production build                      |
| `npm run preview` | Preview the production build                   |
| `npm run lint`    | Run TypeScript checking                        |
| `npm run clean`   | Remove generated build artifacts               |

## Project Structure

```text
src/
  App.tsx                 # Application state and global interactions
  components/             # Canvas and UI components
  i18n/                   # Translations and language configuration
  utils/
    geometry.ts           # Bounds, connectors, and layout helpers
    renderer.ts           # Canvas element rendering
    storage.ts            # localStorage persistence
    svgExport.ts          # PNG and SVG export
    templates.ts          # Starter board templates
```

## Data and Privacy

Sketchora stores workspaces, projects, boards, preferences, and active selections in browser `localStorage`. Data remains in the current browser and is not automatically sent to or synchronized with a backend.

Use the export menu to download:

- `.png` for a raster image
- `.svg` for a scalable vector image
- `.sketchframe.json` for board backup or later import

## Development Notes

- The app is primarily a client-side experience.
- Board and preference changes are persisted automatically in the browser.
- JSON imports create a new board from the exported board data.
- Some browser clipboard actions require a secure context or user permission.

## Roadmap and TODO

Planned capabilities include:

- [ ] Optional user accounts and profile management
- [ ] End-to-end encrypted cloud sync across devices
- [ ] Real-time collaborative editing
- [ ] Shared links and room permissions
- [ ] Server-backed workspaces and team administration
- [ ] Remote backups and version history
- [ ] Cross-device account recovery
- [ ] Conflict resolution for concurrent board edits
- [ ] Public and private sharing controls
- [ ] Organization-level roles and audit logs

These features are not implemented in the current browser-only build. Any future sync or account feature must update the privacy policy and terms before it is enabled.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
