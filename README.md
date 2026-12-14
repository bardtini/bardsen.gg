# bardsen.gg (Bardsen 98 SE)

The personal homepage and interactive Windows 98 digital desktop of Daniel Baardsen.

`bardsen.gg` is a zero-dependency, vanilla HTML/CSS/JS Windows 98 desktop hub for browsing Daniel's social, gaming, homelab, and Bardsen Hosting projects, ripping retro foil packs, running Bardsen-DOS commands, and sending direct messages over a 56K Dialup desk.

## Features

- **Custom 16-Color VGA Pixel-Art Icon Set**: 37 inline crisp-edge pixel SVG icons across title bars, taskbar, Explorer, Start Menu, and apps
- **Tabbed `ReadMe.txt` Profile**: Overview, Homelab & Hosting (with hardware scale bars), Rig & Audio (Win98 Device Manager tree), and Gaming & SMP with URL hash deep-links (`#homelab`, `#rig`, `#gaming`)
- **Explorer with Win98 Network Places Details View**: 1-tap category filters, live search (`/` to focus, `Esc` to clear), 1-click `connect.bardsen.org` IP copy, verified social/gaming/project links (including live `Danyul#11965` Overwatch 2 stats), and CORS-verified live telemetry (Bardsen SMP, Discord community, Twitch ON AIR, Overwatch 2 rank, GitHub build number)
- **Living Win98 System Tray, Locked 98 Setup Grid & Ephemeral CRT Mode**: blinking twin-monitor 56K modem status popover, Sound Blaster 16 Web Audio SFX toggle (resets to muted on refresh), text-safe Trinitron CRT mode (resets to ON on refresh), authentic Award BIOS POST + Win98 Cloud Boot `Restart Desktop` sequence, and interactive Norway / US East / Local dual-timezone clock + mini calendar
- **`Bardsen-DOS` (`cmd.exe`) & Recoverable BSOD**: interactive terminal (`help`, `neofetch`, `idrac`, `docker ps`, `ping smp`, `ow`, `reboot`, `matrix`, `bsod`) plus a standalone GitHub Pages Win98 BSOD `404.html`
- **`PackRipper98.exe` v2**: Support-to-Rip booster pack simulator with 1 free daily pack + 10 Daniel-benefiting coin quests, 3 booster sets, tactile stacked slow-peel reveals, BGS-98 slab grading, 1-click `<canvas>` PNG Pull Slab export, and a `localStorage` Binder
- **Widescreen 3-Zone Desktop & WebGL1 OpenGL 3D Pipes Screensaver**: full-bleed widescreen layout (`<= 2480px`) with always-visible left Win98 desktop icons, zero-highlight Pointer drag-scrolling across all windows, and a `dt`-normalized 5-mode screensaver led by true WebGL1 **3D Pipes** (curved elbows, ball joints, Candy Cane pipes, rare Utah Teapot Easter egg) + Flying Windows, Mystify, 3D Starfield, and Bardsen 98 Bounce
- **Mobile Single-Window Focus Shell**: thumb-friendly 38px taskbar, 16px anti-zoom inputs, and zero nested scroll traps on screens `<= 960px`
- **PWA & SEO Ready**: custom `1200×630` Win98 OpenGraph card (`og-card.png`), `site.webmanifest`, `robots.txt`, `sitemap.xml`, preloaded `.woff2` fonts, and optimized `360×360` WebP avatars

## Project Structure

```text
.
├── index.html                # Semantic markup + embedded pixel-art SVG sprite
├── desktop.css               # Bardsen 98 SE widescreen layout, CRT, boot splash & mobile shell
├── app.js                    # Window manager, reboot POST/splash, telemetry, Web Audio, DOS, drag-scroll
├── screensaver.js            # WebGL1 OpenGL 3D Pipes + dt-scaled 5-mode Win98 screensaver
├── packripper.js             # PackRipper98 v2: Support-to-Rip quests, 3 sets, slow-peel & BGS-98 slabs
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

**Daniel Baardsen**

- Website: [bardsen.gg](https://bardsen.gg)
- Hosting: [bardsen.org](https://bardsen.org)
- GitHub: [@bardtini](https://github.com/bardtini)

## License

This is a proprietary project. Copyright (c) 2026 Daniel Baardsen. All rights reserved. See [LICENSE](LICENSE) for complete terms.
