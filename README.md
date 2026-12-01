# Caleb Manikam (@the_cable_guyyy) — Portfolio 2026
Live Site: https://the-cable-guy.kailerweb.workers.dev/

> *Weddings & Bridal, Portraits & Milestones, Urban Streetstyle & Monochrome Photography — South Africa 🇿🇦 → Philippines 🇵🇭*

---

## Overview

An editorial, multi-page photography portfolio and installable Progressive Web App (PWA) showcasing the work of Canon photographer **Caleb Manikam (`@the_cable_guyyy`)**. Built on the exact zero-build static architecture and private Studio Admin system as *Bethany Portfolio 2026*.

### Portfolio Structure

- **Home & Photographer Statement (`#home`, `#statement`)** — Full-bleed cover photograph paired with Caleb's statement, studio background (`@the.artsylens.studio`), and direct Instagram DM booking builder.
- **Selected Collections (`#works`)** — Filterable photography catalogue featuring four collections:
  - *Weddings & Bridal* (Bridal Editorial & Ceremony)
  - *Portraits & Milestones* (Natural Light, Heritage & Formal Suits)
  - *Urban & Streetstyle* (Graffiti Murals, Optical Lens Flare & Night Lights)
  - *Family & Golden Hour* (Outdoor Gatherings & Kinship)
- **Monochrome & Archive (`#archive`)** — Curated into two bodies of work with a fullscreen gallery Lightbox (`←` / `→` keyboard & button navigation):
  - *Studies in Black & White* (Petals, Motion & Heritage + Nocturnal Light & Street Silhouettes)
  - *Canon Contact Sheet & Details* (9-photograph editorial contact sheet)

---

## Studio Admin Mode

- **Passcode:** `cable2026` (configurable via `window.STUDIO_PASSCODE` in `firebase-config.js`)
- Open via the footer **Studio** link, `#admin`, `admin.html`, or `Cmd/Ctrl + Shift + E` to upload new photographs, drag & drop onto any frame, rotate 90°, pick from all 39 built-in photographs, and auto-save directly to `index.html`.
