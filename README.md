# bardsen.gg (Bardsen 98 SE)

The personal homepage and interactive Windows 98 digital desktop of Dani Baardsen.

`bardsen.gg` is a zero-dependency, vanilla HTML/CSS/JS Windows 98 desktop hub for browsing Dani's social, gaming, homelab, and Bardsen Hosting projects, ripping retro foil packs, running Bardsen-DOS commands, and sending direct messages over a 56K Dialup desk.

## Features

- **Custom 16-Color VGA Pixel-Art Icon Set**: 35 inline crisp-edge pixel SVG icons across title bars, taskbar, Explorer, Start Menu, and apps
- **Tabbed `ReadMe.txt` Profile**: Overview, Homelab & Hosting (with hardware scale bars), Rig & Audio (Win98 Device Manager tree), and Gaming & SMP with URL hash deep-links (`#homelab`, `#rig`, `#gaming`)
- **Explorer with Featured Network Places**: 1-tap category filters, live search (`/` to focus, `Esc` to clear), 1-click `connect.bardsen.org` IP copy, and CORS-verified live telemetry badges (Bardsen SMP, Discord community, Twitch ON AIR, GitHub build number)
- **Living Win98 System Tray**: blinking twin-monitor 56K modem status popover, Sound Blaster 16 Web Audio SFX toggle (muted by default; synthesized V.90 56K handshake on Dialup!), CRT scanlines toggle, and interactive Norway / US East / Local dual-timezone clock + mini calendar
- **`Bardsen-DOS` (`cmd.exe`) & Recoverable BSOD**: interactive terminal (`help`, `neofetch`, `idrac`, `docker ps`, `ping smp`, `matrix`, `bsod`) plus a standalone GitHub Pages Win98 BSOD `404.html`
- **`PackRipper98.exe`**: retro Pokémon/Homelab booster pack simulator with rip-strip interaction, pure-CSS 3D holographic card tilt, and a `localStorage` Binder
- **Right-Click Desktop Menu & Idle Screensaver**: desktop context menu, 7 Win98 wallpapers (including classic dithered patterns), and an idle 3D Starfield / Bouncing Bardsen 98 canvas screensaver
- **Mobile Single-Window Focus Shell**: thumb-friendly 38px taskbar, 16px anti-zoom inputs, and zero nested scroll traps on screens `<= 960px`
- **PWA & SEO Ready**: custom `1200×630` Win98 OpenGraph card (`og-card.png`), `site.webmanifest`, `robots.txt`, `sitemap.xml`, preloaded `.woff2` fonts, and optimized `360×360` WebP avatars

## Project Structure

```text
.
├── index.html                # Semantic markup + embedded 35-icon pixel-art SVG sprite
├── desktop.css               # Bardsen 98 SE layout, micro-apps, CRT, and mobile shell styles
├── app.js                    # Window manager, telemetry, Web Audio synth, DOS, PackRipper98, screensaver
├── 98.css                    # Windows 98 UI stylesheet (with font-display: swap)
├── ms_sans_serif*.woff(2)    # Self-hosted 98.css pixel webfonts
├── pfp/                      # Optimized 360×360 WebP profile photos (1.webp, 2.webp)
├── og-card.png               # Custom 1200×630 Win98 social share preview card
├── favicon.ico               # Multi-size 16×16 & 32×32 pixel-art Win98 floppy favicon
├── apple-touch-icon.png      # 180×180 iOS Home Screen icon
├── icon-192.png / 512.png    # PWA install icons
├── site.webmanifest          # Installable "Bardsen 98" web app manifest
├── 404.html                  # Standalone Win98 BSOD error page for GitHub Pages
├── robots.txt / sitemap.xml  # Search engine crawl metadata
├── CNAME                     # GitHub Pages custom domain (bardsen.gg)
└── LICENSE                   # Proprietary usage terms
```

## Run Locally

Serve the project directory with any static HTTP server (e.g., Python):

```sh
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deployment

Deployed automatically via GitHub Pages from `main` using `CNAME` (`bardsen.gg`). No build step or external runtime dependencies required.

## Author

**Dani Baardsen**

- Website: [bardsen.gg](https://bardsen.gg)
- Hosting: [bardsen.org](https://bardsen.org)
- GitHub: [@bardtini](https://github.com/bardtini)

## License

This is a proprietary project. Copyright (c) 2026 Dani Baardsen. All rights reserved. See [LICENSE](LICENSE) for complete terms.
