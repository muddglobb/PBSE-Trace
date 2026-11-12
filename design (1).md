# TRACE Design System & UI/UX Direction

**Design direction:** Playful, confident, clear, evidence-focused, and approachable  
**Product:** TRACE — Your Contributions, Documented.  
**Platform:** Responsive web application  
**Version:** 1.0  
**Date:** 12 November 2026

---

## 1. Design North Star

TRACE should feel like a modern personal workspace for people who do meaningful work across different teams. It should be colorful enough to feel lively, but structured enough to communicate trust, clarity, and credibility.

The visual identity should balance three qualities:

1. **Playful:** Use a bright accent palette, friendly illustrations, expressive project cards, and lightweight micro-interactions. Avoid an overly corporate or bureaucratic atmosphere.
2. **Credible:** Contribution records, evidence, and peer attestations must look structured and trustworthy. Typography, spacing, and status language should remain clear and restrained.
3. **Personal:** The interface should feel like an individual's workspace, not a manager's surveillance dashboard. Use encouraging language without turning contributions into scores or rankings.

### Core design statement

**Colorful enough to invite people in. Structured enough to trust what they see.**

### What TRACE should look like

- A contemporary productivity product with a warmer visual personality.
- Soft, light backgrounds with strong ink-colored text.
- Indigo as the main brand color, supported by teal, sky blue, lavender, coral, and sunny yellow.
- Rounded cards with consistent geometry, not excessive pill-shaped everything.
- Evidence and contribution detail shown in clean, readable cards.
- Small decorative details that make the product feel human without competing with information.

### What TRACE should not look like

- A generic enterprise admin dashboard.
- A banking or legal compliance application.
- A childish classroom gamification app.
- A social network with likes, followers, leaderboards, and activity pressure.
- A dark, dense, spreadsheet-like project manager.
- A neon cyberpunk interface that distracts from the evidence.

---

## 2. Brand Foundation

### 2.1 Brand name

**TRACE**

### 2.2 Tagline

**Your Contributions, Documented.**

Alternative campaign line:

**Your work should not disappear when a project ends.**

### 2.3 Brand personality

| Trait | Design expression |
|---|---|
| Clear | Strong hierarchy, readable content, predictable navigation. |
| Empowering | Personal dashboard, user-controlled sharing, clear ownership. |
| Playful | Accent colors, warm empty states, friendly shapes and micro-interactions. |
| Credible | Evidence cards, precise attestation labels, quiet visual confidence. |
| Human | Plain language, supportive prompts, no intimidating jargon. |

### 2.4 Voice and microcopy

Use direct and helpful language. Avoid exaggerated claims such as “Prove your worth,” “Become unstoppable,” or “Show everyone you're the best.”

Preferred copy:

- “Catat kontribusi”
- “Tambahkan bukti”
- “Minta konfirmasi”
- “Pilih yang ingin dibagikan”
- “Belum ada kontribusi di proyek ini”
- “Konfirmasi menunggu respons”
- “Kontribusi ini dikonfirmasi oleh satu kolaborator”

Avoid:

- “Buktikan kamu paling produktif”
- “Skor kontribusimu”
- “Kamu tertinggal dari anggota lain”
- “Terverifikasi 100%”
- “Kontribusi sempurna”

---

## 3. Color System

### 3.1 Palette concept

Use an **Indigo + Teal + Playful Pastels** system.

Indigo gives TRACE a recognizable product identity. Teal introduces freshness and helps distinguish positive, completed states. Lavender, pale sky, warm cream, and coral add personality to cards and illustrations.

The palette must remain functional. Bright accent colors are primarily for surfaces, decorative elements, and small highlights. Body text should use dark ink or a high-contrast semantic color.

### 3.2 Core color tokens

| Token | Hex | Intended use |
|---|---|---|
| `ink` | `#23243A` | Primary text, headings, high-emphasis icons. |
| `ink-soft` | `#41445B` | Secondary headings and emphasis. |
| `text-muted` | `#62677B` | Supporting text and metadata. |
| `brand-primary` | `#5147D9` | Primary buttons, active navigation, links, selected controls. |
| `brand-primary-hover` | `#3F36B8` | Hover and pressed primary actions. |
| `brand-teal` | `#087F78` | Positive accents, selected completion states, secondary actions. |
| `accent-coral` | `#D96C5F` | Decorative accent, illustration detail, non-text highlights. |
| `accent-sun` | `#F4C95D` | Warm highlight surfaces, illustration details, small emphasis. |
| `accent-lavender` | `#EAE7FF` | Project card surface, selected section background. |
| `accent-sky` | `#DFF3FF` | Informational card surface, secondary visual section. |
| `surface` | `#FFFFFF` | Cards, dialogs, menus, forms. |
| `background` | `#F7F8FC` | Main app background. |
| `border` | `#E4E6EF` | Card outlines, dividers, input borders. |
| `surface-subtle` | `#F0F1F8` | Muted backgrounds, inactive surfaces. |

### 3.3 Semantic status colors

Status colors must always be paired with text and an icon. Never communicate status through color alone.

| Status | Background | Text | Icon concept | Label |
|---|---|---|---|---|
| Peer-confirmed | `#DDF5EF` | `#145E55` | Check circle | “Peer-confirmed” / “Dikonfirmasi rekan” |
| Pending | `#FFF1C7` | `#694A08` | Clock | “Menunggu konfirmasi” |
| Information | `#E1EDFF` | `#214D71` | Info | “Informasi” |
| Draft / not requested | `#F0EFF5` | `#505267` | Circle / pencil | “Belum diminta” / “Draft” |
| Partial confirmation | `#FCEAD9` | `#70451E` | Circle alert | “Dikonfirmasi sebagian” |
| Disputed | `#EEE8F2` | `#573B5D` | Message square warning | “Perlu klarifikasi” |
| Error | `#F0EFF5` | `#343247` | Alert triangle | “Tidak berhasil” |

For destructive actions, use a dark neutral warning treatment with a clear icon and confirmation dialog. Do not rely on a red-only visual signal.

### 3.4 Contrast rules

Target WCAG 2.2 AA:

- Normal body text: contrast ratio of at least 4.5:1.
- Large text: at least 3:1.
- Essential UI component boundaries and graphical indicators: at least 3:1 against adjacent colors.
- Never use color as the only way to communicate information.

The suggested `ink`, `text-muted`, `brand-primary`, and semantic text colors are selected to provide strong contrast against the light surfaces in this palette. Re-check the actual implemented combinations with a contrast checker before release. A color token does not guarantee that every pairing is accessible.

Reference: [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/), especially Success Criteria 1.4.1, 1.4.3, and 1.4.11.

### 3.5 Color usage ratio

Suggested visual balance across a typical dashboard:

- 65–75% neutral background and white surfaces.
- 15–20% brand indigo and teal.
- 10–15% playful accents and pastel surfaces.

Do not paint every card a different bright color. Use color to categorize or highlight, not to decorate every available space.

### 3.6 Project color accents

Each project can have one accent surface selected from a limited set:

- Lavender `#EAE7FF`
- Sky `#DFF3FF`
- Mint `#DDF5EF`
- Warm cream `#FFF1C7`
- Soft coral `#FCE8E3`

The accent should appear in a small icon tile or card edge, not as a full saturated panel behind long text.

---

## 4. Typography

### 4.1 Font direction

Recommended:

- **Headings:** Manrope or Geist Sans.
- **Body and UI:** Inter or Geist Sans.
- **Numbers and metadata:** Use the same UI font with tabular numerals where supported.

Choose one heading family and one body family at most. Do not mix three or four fonts.

### 4.2 Type scale

| Style | Size | Weight | Line height | Usage |
|---|---:|---:|---:|---|
| Display | 40–48 px | 700 | 1.1 | Landing page hero only. |
| H1 | 32 px | 700 | 1.2 | Main page title. |
| H2 | 24 px | 650–700 | 1.25 | Main section heading. |
| H3 | 18–20 px | 600–650 | 1.3 | Card and subsection title. |
| Body large | 16 px | 400–500 | 1.55 | Main descriptive copy. |
| Body | 14–15 px | 400–500 | 1.5 | Forms, lists, card descriptions. |
| Caption | 12–13 px | 400–500 | 1.4 | Metadata and helper text. |
| Button | 14–15 px | 600 | 1.0 | Buttons and navigation actions. |

### 4.3 Typography rules

- Prefer sentence case, not all-caps headings.
- Avoid long paragraphs inside dashboard cards.
- Keep labels short and specific.
- Use muted text sparingly; important dates and statuses must remain readable.
- Do not use tiny text to squeeze too much content into a card.
- Keep line length comfortable, especially for contribution descriptions.

---

## 5. Layout and Spacing

### 5.1 App shell

Desktop:

- Fixed left sidebar: 232–248 px.
- Main content area: flexible.
- Main content maximum width: approximately 1200 px.
- Header height: 64–72 px.
- Page horizontal padding: 32–40 px on wide screens.
- Content top padding: 28–36 px.

Tablet:

- Collapsible sidebar or compact icon rail.
- Main padding: 24 px.
- Cards adapt to two columns where content permits.

Mobile:

- Top header with logo and profile control.
- Bottom navigation with 4–5 primary destinations.
- Main padding: 16–20 px.
- Single-column cards.
- Full-width primary actions where helpful.
- Forms use a single vertical column.

### 5.2 Spacing scale

Use a consistent 4 px base scale:

`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`

Rules:

- 8–12 px inside compact controls.
- 16–20 px inside standard cards.
- 24–32 px between major sections.
- 40–64 px for landing page section separation.

### 5.3 Grid

- Desktop: 12-column grid.
- Tablet: 8-column grid.
- Mobile: 4-column grid.
- Use consistent gaps of 16–24 px.
- Do not let long descriptions stretch across the full width of a large screen. Use a comfortable reading width.

### 5.4 Container rules

All primary page content should live inside a clear centered container. Maintain consistent left and right edges across navigation, headings, cards, and footer content. Avoid edge-to-edge text that makes the page feel unfinished.

---

## 6. Shape, Border, Shadow, and Surface

### 6.1 Border radius

| Component | Radius |
|---|---:|
| Small inputs and buttons | 10–12 px |
| Standard cards | 16 px |
| Large feature panels | 20–24 px |
| Modal / drawer | 20 px |
| Avatars | 999 px |
| Small status badges | 999 px or 8 px, depending on style |

Do not make every component pill-shaped. Reserve pill shapes for badges, filters, and compact chips.

### 6.2 Borders

Use `#E4E6EF` for standard borders. Use a stronger border or focus ring for active controls. Avoid using colored borders on every card.

### 6.3 Shadows

Use subtle shadows only for layered elements:

- Dropdowns.
- Dialogs.
- Popovers.
- Floating action surfaces.

Cards should rely mainly on surface contrast and a fine border, not heavy shadows.

---

## 7. Iconography and Illustration

### 7.1 Icon library

Use Lucide icons with a consistent stroke width, ideally 1.75–2 px.

Suggested icon mapping:

| Concept | Icon direction |
|---|---|
| Overview | `layout-dashboard` |
| Projects | `folder-kanban` or `folders` |
| Contributions | `list-checks` or `clipboard-list` |
| Evidence | `paperclip` or `file-check` |
| Attestation | `badge-check` or `message-circle-check` |
| Portfolio | `briefcase-business` or `id-card` |
| Sharing | `share-2` |
| Privacy | `shield-check` |
| Pod connection | `cloud` or `database` |
| Add | `plus` |
| Search | `search` |
| Filter | `sliders-horizontal` |
| Empty state | `sparkles` or `files` |

Check the installed Lucide version for exact icon availability. If an icon is not available, use a close existing icon rather than drawing an inconsistent new one.

### 7.2 Illustration style

Use simple abstract illustrations built from:

- Rounded cards and document shapes.
- Connected dots and thin paths.
- Small evidence thumbnails.
- Subtle paper, folder, and timeline motifs.
- Indigo, teal, lavender, pale blue, and warm yellow accents.

The illustration concept should reinforce “work becomes a trace.” Avoid literal footprints as the only brand symbol because it can make the product feel like a fitness tracker.

### 7.3 Logo direction

Wordmark: **TRACE** in a strong geometric sans-serif.

Optional symbol:

- Three connected nodes forming a short path.
- A line that turns into a small record card.
- A compact “T” built from two connected strokes.

Keep the symbol simple enough to work at 16–24 px. Do not use a complex fingerprint, blockchain cube, or shield as the main logo. TRACE is about contribution history, not surveillance or crypto.

---

## 8. Navigation and Information Architecture

### 8.1 Desktop sidebar

Recommended order:

1. Logo TRACE.
2. Overview.
3. Projects.
4. Contributions.
5. Portfolio.
6. Requests.
7. Bottom area: Pod status, Settings, Help.

The main action **+ Catat kontribusi** should be visible near the top of the main content or in the header. Do not bury the core action inside a menu.

### 8.2 Mobile navigation

Use a bottom navigation with:

- Beranda.
- Proyek.
- Kontribusi.
- Portofolio.
- Profil / Lainnya.

Requests can be accessed through a notification indicator or inside a clearly named section under the profile/more menu if space is limited.

### 8.3 Active state

- Use a pale lavender or indigo-tinted surface.
- Use indigo icon and text.
- Include an accessible active indicator beyond color, such as a filled background and `aria-current` in implementation.

---

## 9. Component Design Specifications

### 9.1 Primary button

- Background: `brand-primary`.
- Text: white.
- Radius: 12 px.
- Height: 44–48 px.
- Font weight: 600.
- Hover: `brand-primary-hover`.
- Focus: visible 2–3 px focus ring with offset.
- Disabled: muted neutral surface and readable muted text.

Primary examples:

- Catat kontribusi.
- Simpan kontribusi.
- Hubungkan Pod.
- Bagikan portofolio.

### 9.2 Secondary button

- White or transparent surface.
- Border: `border`.
- Text: `ink`.
- Hover: `surface-subtle`.
- Same height and radius as primary.

Examples:

- Lihat detail.
- Tambah bukti.
- Kembali.
- Pratinjau.

### 9.3 Tertiary / ghost button

Use for low-emphasis actions such as Edit, Copy link, or More options. Maintain a minimum comfortable click area.

### 9.4 Project card

Structure:

- Small accent icon block.
- Project type or category label.
- Project title.
- One-line role summary.
- Date range.
- Contribution count.
- Overflow menu.

Visual treatment:

- White surface.
- Thin border.
- Accent color appears only in the icon tile or a narrow top/side detail.
- Hover border becomes slightly stronger.
- Entire card may be clickable, but nested action buttons must remain independent.

### 9.5 Contribution card

Structure:

- Contribution title.
- Project name.
- Date.
- One or two lines of description.
- Evidence count or preview.
- Attestation status with icon and text.
- Small overflow menu.

Do not use a numeric “contribution score.”

### 9.6 Evidence item

Show:

- File or link icon.
- Evidence title / file name.
- Type and size where available.
- Short description.
- Visibility indicator.
- Open / download action.

For external links, show the hostname or destination context. Do not hide the destination behind vague text such as “Click here.”

### 9.7 Attestation badge

Use status-specific text and icon together. Examples:

- Check icon + “Dikonfirmasi rekan.”
- Clock icon + “Menunggu konfirmasi.”
- Message icon + “Dikonfirmasi sebagian.”
- Alert icon + “Perlu klarifikasi.”

Never show a green check mark with the label “Verified” for an ordinary peer attestation.

### 9.8 Form controls

- Height: 44–48 px for standard controls.
- Label above input.
- Helper text below where necessary.
- Required state indicated in text, not just a red asterisk.
- Error copy describes how to fix the issue.
- Use clear focus state.
- Textareas should have a comfortable minimum height.
- Do not overuse dropdowns when a short text field or segmented control is clearer.

### 9.9 Dialogs and drawers

Use dialogs for confirmation, not for large multi-section forms. On mobile, prefer full-height or bottom-sheet patterns when they preserve readability and keyboard access.

### 9.10 Toasts and save states

Examples:

- “Kontribusi berhasil disimpan.”
- “Bukti berhasil ditambahkan.”
- “Permintaan konfirmasi terkirim.”
- “Perubahan belum tersimpan. Coba lagi.”

Do not rely only on a toast for important permission changes. Show the persistent state in the relevant record or settings page as well.

---

## 10. Screen-by-Screen Design Direction

### 10.1 Landing page

**Goal:** Explain TRACE in less than one screen and make the value obvious.

Recommended hero structure:

- Small eyebrow: “PERSONAL CONTRIBUTION RECORD.”
- Headline: “Your work should not disappear when a project ends.”
- Supporting copy: “Record what you contributed, keep the evidence together, and share the work that represents you.”
- Primary CTA: “Start your contribution record.”
- Secondary CTA: “See how it works.”
- Right-side visual: a layered contribution card connected to small evidence cards and a confirmation label.

Below the hero:

1. How it works: Record → Attach evidence → Request context → Share.
2. Example contribution card.
3. Why personal records matter.
4. Privacy and Pod ownership explanation.
5. Final CTA.

Do not start the landing page with a long technical explanation of Solid. The user benefit comes first; the architecture can be explained lower on the page.

### 10.2 Connect Pod screen

**Goal:** Build trust before asking the user to authenticate.

Layout:

- Centered card on a quiet lavender/white background.
- Cloud/Pod illustration.
- Title: “Hubungkan ruang data pribadimu.”
- Plain explanation: “TRACE menyimpan catatan kontribusimu di Solid Pod yang kamu pilih. Kamu mengatur aplikasi dan orang yang boleh mengakses data tertentu.”
- Primary button: “Hubungkan Solid Pod.”
- Secondary link: “Pelajari cara kerja Pod.”
- Privacy note about scoped permissions.

Show provider or identity information only when known. Do not imply that TRACE provides a Pod if it does not.

### 10.3 Overview dashboard

**Goal:** Show the user's current activity and make the next useful action obvious.

Suggested desktop layout:

- Header with “Selamat datang kembali” and a short line about recent activity.
- Primary action at top-right: “+ Catat kontribusi.”
- First row: 2–3 compact summary cards, such as Active projects, Recent records, Pending requests.
- Main area: Recent contributions timeline.
- Side area: Pending confirmations or a “Complete your record” prompt.

Avoid overloading the dashboard with charts. A contribution timeline is more meaningful than arbitrary pie charts of categories.

### 10.4 Projects page

**Goal:** Help users find the context for a contribution.

- Page title: “Proyek.”
- Search and filter.
- Project cards with one accent color each.
- Create project button.
- Empty state: “Belum ada proyek. Mulai dari aktivitas yang sedang kamu kerjakan.”

### 10.5 Project detail page

**Goal:** Show what the user did within one project.

Header:

- Project name.
- Type, dates, role.
- Edit and archive menu.
- Short overview.

Body:

- Contribution timeline.
- Evidence-related highlights.
- Collaborators (if available and consented).
- Add contribution button.

The project detail page should not become a team kanban board in the MVP.

### 10.6 Add contribution flow

**Goal:** Make a real record in as few steps as possible.

Step 1 — The work:

- “Apa yang kamu kerjakan?”
- Contribution title.
- Short description.
- Project.

Step 2 — Context:

- Date or period.
- Role.
- Category.
- Output or result, optional.

Step 3 — Evidence:

- Add a file.
- Add an external link.
- Add a short description for each item.

Step 4 — Privacy:

- Private by default.
- Share with selected collaborator.
- Public portfolio only after explicit selection.

Prefer a single-page form with progressive disclosure if the form remains short. Use a stepper only if testing shows that users need the structure. Avoid four screens for four fields.

### 10.7 Contribution detail page

**Goal:** Make the contribution understandable and inspectable.

Use a main content column and a right-side information panel on desktop.

Main column:

- Contribution title.
- Project reference.
- Description.
- Output / result.
- Evidence list.
- Attestation responses.

Right panel:

- Record owner.
- Date.
- Category.
- Visibility.
- Attestation state.
- Share controls.

On mobile, move the side panel below the content and keep the main actions accessible.

### 10.8 Confirmation request screen

**Goal:** Ensure the reviewer understands exactly what they are confirming.

Show:

- Requester's identity.
- Project name.
- Exact contribution description.
- Evidence preview, if shared.
- Explanation of what confirmation means.
- Three response choices: Confirm, Partially confirm, Cannot confirm / Dispute.
- Optional explanation field.

Do not use guilt-oriented copy. The reviewer must be free to decline.

### 10.9 Portfolio builder

**Goal:** Let users turn selected records into a coherent presentation.

Layout:

- Left: searchable list of contribution records with selection controls.
- Right: live preview.
- Introductory profile block.
- Selected contribution cards.
- Visibility summary.
- Share / export action.

The preview must show exactly what the recipient will see. Do not hide fields in the final published version that were visible in the selection flow.

### 10.10 Settings and Pod access

**Goal:** Make data control visible and understandable.

Sections:

- Connected identity and Pod.
- TRACE data location.
- Sharing and active permissions, where retrievable.
- Revoke access controls.
- Export personal records.
- Disconnect application.

Explain that revoking access stops future authorized access but cannot erase a recipient's already downloaded copy.

---

## 11. Interaction Patterns

### 11.1 Fast capture

The user should be able to start a contribution from the dashboard, project page, or contribution list. Pre-fill the project when the action begins from a project page.

### 11.2 Progressive disclosure

Show only fields needed for the first valid record. Optional fields such as impact, collaborators, or reflections can be expanded later.

### 11.3 Save feedback

Use explicit save states:

- Saving…
- Saved to your Pod.
- Could not save. Check your connection or Pod permissions.

Do not display “Saved” before the write operation succeeds.

### 11.4 Destructive actions

Archive should be easier to recover than delete. Delete should require a clear confirmation and explain what happens to linked evidence and attestation references.

### 11.5 Permission actions

Before sharing, show:

- What resource is being shared.
- Who will receive access.
- What permission they receive.
- Whether access is temporary or persistent, if supported.
- How to revoke access.

### 11.6 Micro-interactions

Use subtle interactions:

- Button press feedback.
- Card hover elevation by 1–2 px.
- Smooth accordion opening.
- Small success check animation after save.
- Skeleton loading for lists.

Avoid long animated page transitions, bouncing elements, or decorative motion that slows down the workflow.

---

## 12. Empty, Loading, Error, and Success States

A polished product must design states that are often forgotten.

| State | Recommended UI copy | UI treatment |
|---|---|---|
| No projects | “Belum ada proyek. Tambahkan aktivitas pertamamu.” | Friendly folder illustration and primary CTA. |
| No contributions | “Belum ada kontribusi di sini.” | Simple document illustration and Add action. |
| No evidence | “Belum ada bukti yang dilampirkan.” | Paperclip icon and Add evidence action. |
| No pending requests | “Tidak ada permintaan yang menunggu.” | Quiet neutral state. |
| Loading Pod | “Menghubungkan ke Pod…” | Spinner or skeleton with clear status. |
| Pod unavailable | “Pod tidak dapat dijangkau. Coba lagi.” | Neutral error panel, Retry action. |
| Insufficient permission | “TRACE belum memiliki izin untuk membaca data ini.” | Explain permission and provide a safe next action. |
| Save failed | “Perubahan belum tersimpan.” | Persistent retry action, do not lose form input. |
| Share created | “Akses berhasil disiapkan.” | Show the exact share scope and Copy link action. |
| Attestation received | “Konfirmasi baru diterima.” | Show attester and response status. |

Do not use a generic “Something went wrong” if the app can identify the failure category.

---

## 13. Responsive Design Rules

### 13.1 Desktop

- Use sidebar navigation.
- Keep forms and detail pages within a readable maximum width.
- Use two-column layouts only when the content benefits from them.
- Keep the primary action visible above the fold.

### 13.2 Tablet

- Collapse the sidebar when horizontal space is constrained.
- Avoid narrow two-column forms.
- Keep contribution cards full width if the description becomes cramped.

### 13.3 Mobile

- One column by default.
- Bottom navigation for the main destinations.
- Inputs and buttons should be comfortably touchable.
- Use full-width primary CTA when useful.
- Keep evidence filenames readable and allow wrapping.
- Avoid tables that require horizontal scrolling for core tasks.
- Use drawers or full-screen sheets for detailed flows when a modal would become cramped.

### 13.4 Minimum touch target

Aim for approximately 44 × 44 px for primary touch targets. Smaller targets should have enough spacing and must remain usable.

---

## 14. Accessibility Checklist

- [ ] Normal text meets at least 4.5:1 contrast against its background.
- [ ] Large text meets at least 3:1 contrast.
- [ ] UI boundaries and important non-text indicators meet at least 3:1 where required.
- [ ] Status is never communicated through color alone.
- [ ] Every input has a visible label.
- [ ] Icon-only buttons have accessible names.
- [ ] Keyboard focus is clearly visible.
- [ ] All actions are reachable with a keyboard.
- [ ] Dialogs manage focus and return focus after closing.
- [ ] Error messages are connected to the relevant form fields.
- [ ] Zooming does not break core workflows.
- [ ] Motion can be reduced where supported.
- [ ] Screen reader order follows the visual content order.
- [ ] File upload controls are understandable without relying on drag and drop.
- [ ] Color is not the only distinction between attestation states.

Reference: [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

---

## 15. Content Design and Indonesian Localization

The first product release should use concise Indonesian UI copy, with English as a possible later option. Keep technical terms only where necessary.

| Product concept | Recommended UI term |
|---|---|
| Contribution | Kontribusi |
| Project | Proyek |
| Evidence | Bukti |
| Attestation | Konfirmasi rekan |
| Peer-confirmed | Dikonfirmasi rekan |
| Partial attestation | Dikonfirmasi sebagian |
| Disputed | Perlu klarifikasi |
| Portfolio | Portofolio |
| Pod | Solid Pod / ruang data pribadi |
| WebID | WebID, with a short explanation |
| Visibility | Visibilitas / siapa yang dapat melihat |

Do not translate every protocol term literally. Explain technical terms at the moment they are needed.

### Example hero copy

**Your work should not disappear when a project ends.**

Catat kontribusi dari proyek, organisasi, dan pengalamanmu. Simpan bukti yang relevan, minta konfirmasi dari kolaborator, lalu bagikan hanya bagian yang ingin kamu tunjukkan.

### Example dashboard copy

**Jejak kontribusimu**

Semua pekerjaan yang sudah kamu catat, tersusun dalam satu tempat.

Primary action: **+ Catat kontribusi**

### Example privacy copy

**Kamu yang mengatur aksesnya.**

Catatan kontribusimu disimpan di Solid Pod yang kamu hubungkan. TRACE hanya dapat mengakses resource sesuai izin yang kamu berikan.

---

## 16. Design Tokens for Implementation

The following CSS variables can be adapted to Tailwind or another styling system.

```css
:root {
  /* Brand */
  --color-brand-primary: #5147D9;
  --color-brand-primary-hover: #3F36B8;
  --color-brand-teal: #087F78;

  /* Accent */
  --color-accent-coral: #D96C5F;
  --color-accent-sun: #F4C95D;
  --color-accent-lavender: #EAE7FF;
  --color-accent-sky: #DFF3FF;

  /* Text */
  --color-ink: #23243A;
  --color-ink-soft: #41445B;
  --color-text-muted: #62677B;

  /* Surfaces */
  --color-background: #F7F8FC;
  --color-surface: #FFFFFF;
  --color-surface-subtle: #F0F1F8;
  --color-border: #E4E6EF;

  /* Semantic status */
  --color-success-bg: #DDF5EF;
  --color-success-text: #145E55;
  --color-pending-bg: #FFF1C7;
  --color-pending-text: #694A08;
  --color-info-bg: #E1EDFF;
  --color-info-text: #214D71;
  --color-neutral-bg: #F0EFF5;
  --color-neutral-text: #505267;
  --color-partial-bg: #FCEAD9;
  --color-partial-text: #70451E;
  --color-disputed-bg: #EEE8F2;
  --color-disputed-text: #573B5D;

  /* Radius */
  --radius-control: 12px;
  --radius-card: 16px;
  --radius-panel: 22px;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
}
```

### Tailwind implementation notes

- Map CSS variables into Tailwind theme tokens rather than scattering raw hex values through components.
- Use semantic class names such as `bg-background`, `text-ink`, `text-muted`, `bg-brand-primary`, and `border-default`.
- Keep project accent selection in a small allowlist.
- Avoid arbitrary color values in every page component.
- Create a reusable `StatusBadge` component that accepts a semantic status, label, and icon.

---

## 17. Suggested Component Inventory

Build reusable components before designing each page independently.

```text
AppShell
├── Sidebar
├── MobileBottomNav
├── Topbar
├── PageHeader
├── PodConnectionStatus
├── PrimaryButton
├── SecondaryButton
├── StatusBadge
├── ProjectCard
├── ContributionCard
├── EvidenceItem
├── ContributionForm
├── ProjectForm
├── AttestationPanel
├── AttestationRequestCard
├── PortfolioContributionCard
├── VisibilitySelector
├── SharePreview
├── EmptyState
├── LoadingState
├── ErrorState
├── ConfirmDialog
└── ToastProvider
```

Suggested component responsibilities:

- `StatusBadge` owns all attestation and save-state visual variants.
- `VisibilitySelector` explains exactly who will access the record.
- `SharePreview` renders the same content that recipients will see.
- `PodConnectionStatus` shows the connected identity and connection state without exposing secrets.
- `ContributionCard` displays a concise summary and does not invent a quality score.

---

## 18. Suggested Page Structure

```text
/
├── LandingPage
├── /connect
│   └── ConnectPodPage
├── /app
│   ├── /overview
│   ├── /projects
│   │   ├── /new
│   │   └── /[projectId]
│   ├── /contributions
│   │   ├── /new
│   │   └── /[contributionId]
│   ├── /requests
│   ├── /portfolio
│   │   └── /share/[shareId]
│   └── /settings
└── /review/[requestId]
```

Route names are examples. Adapt them to the chosen router and Solid redirect flow.

---

## 19. Motion and Feedback

Motion should support clarity, not spectacle.

Recommended:

- 120–180 ms for button and hover transitions.
- 160–220 ms for small menus and accordion transitions.
- Short fade/slide for modal entry.
- Small success animation after saving.
- Skeleton loaders for data that is being retrieved from the Pod.

Avoid:

- Auto-playing background animation.
- Long parallax sections inside the app.
- Repeated confetti for routine actions.
- Motion that hides a save or error state.

Support reduced-motion preferences.

---

## 20. Prototype Priorities

Build the design in this order:

1. **Design tokens and app shell** — palette, typography, spacing, buttons, navigation.
2. **Contribution capture** — add contribution form, evidence item, save states.
3. **Project and contribution browsing** — project cards, timeline, detail page.
4. **Attestation** — request screen, reviewer screen, status badges.
5. **Portfolio and sharing** — selection, preview, visibility controls.
6. **Settings and Pod access** — connection status, permission explanation, revoke guidance.
7. **Landing page polish** — only after the actual product flow is stable.

This sequence protects the project from spending too much time on a beautiful marketing page while the core product flow is unfinished.

---

## 21. Design QA Checklist

### Visual consistency

- [ ] The same container width is used across the app.
- [ ] Headings follow a consistent scale.
- [ ] Buttons share consistent height, radius, and font weight.
- [ ] Cards share consistent padding and border treatment.
- [ ] Project accent colors are limited to the approved palette.
- [ ] No page uses random one-off colors without a semantic reason.

### Product clarity

- [ ] The user can identify the primary action immediately.
- [ ] Contribution and project are visually distinct concepts.
- [ ] Evidence is clearly distinguished from a contribution description.
- [ ] Peer attestation is not labelled as absolute verification.
- [ ] Sharing scope is visible before the action is confirmed.
- [ ] Private data is not shown as public by default.

### Usability

- [ ] A user can create a first contribution without assistance.
- [ ] The form does not require an invented impact metric.
- [ ] The user can understand save success and failure.
- [ ] A reviewer understands what they are confirming.
- [ ] The portfolio preview matches the shared view.
- [ ] Mobile navigation and forms are usable.

### Accessibility

- [ ] Text contrast is checked.
- [ ] Status is not color-only.
- [ ] Keyboard focus is visible.
- [ ] Inputs have labels.
- [ ] Touch targets are large enough.
- [ ] Reduced motion is respected.

---

## 22. Final Design Direction

Use a light, colorful workspace built around indigo and teal, with lavender, sky, coral, and yellow as controlled accents. Make the dashboard feel personal and energetic, but keep contribution details, evidence, and attestation states visually disciplined.

The most important screen is not the landing page. It is the **contribution detail page**. That is where TRACE's product promise becomes tangible: a clear description of what a person did, the evidence behind it, the context of the project, and the status of any collaborator confirmation.

If that page is clear, trustworthy, and easy to share, the visual identity is doing its job.
