# TRACE UI regression

Headless Chromium via cached Playwright against Vite at http://localhost:5173. Final phase includes 51 individual PNG captures and 3 contact sheets. The contact sheets cover every final capture. PNG headers and all viewport dimensions verified.

| Coverage | Result |
| --- | --- |
| 11 routes × 3 viewports (1440×900, 390×844, 320×740) | 33/33 rendered with HTTP 200, zero uncaught page errors, zero horizontal document overflow |
| Keyboard navigation | Landing CTA opened Dashboard and skip-link activation focused main content at all 3 widths |
| Mobile navigation | Konfirmasi opened /attest and received aria-current=page. Hubungkan Pod opened /settings at both mobile widths |
| Public portfolio and JSON-LD | Synthetic Turtle Collection plus CreativeWork rendered at all 3 widths. Enter opened the dialog, close control received initial focus, clipboard held valid JSON-LD, Escape restored the opener. Forced clipboard denial displayed fallback in a status region |
| Print | Print button invoked window.print once at all 3 widths. Emulated print hid page header and kept portfolio content visible |

At 320px the hero and attest headings wrap within the content column. Bottom navigation labels fit, focus indicators are visible on Masuk and the skip link, and the JSON-LD dialog fits with 16px horizontal margins. The JSON-LD text scrolls in its own pane. Chromium's native modal Tab progression briefly reaches browser chrome after the final control. The in-page active element reports BODY at that step, then Tab re-enters the dialog. Background controls never receive focus.

Routes exercised without authentication include /, /dashboard, /projects, /projects/detail, /projects/join, /contributions, /contributions/detail, /attest, /portfolio, /view, /settings. Protected routes show their signed-out gates. CSS on localhost:3000 was unreachable during this pass. Public loaded state used intercepted synthetic RDF, and the print control check stubbed the OS print invocation. No live Pod or OS print dialog used.

Browser instances closed via each script's finally block. Reproducers stay one directory above with node --preserve-symlinks --preserve-symlinks-main and phase argument final for route-smoke.cjs and public-fixture.cjs. Raw results live beside screenshots in routes.json, interactions.json, and public-fixture.json.

