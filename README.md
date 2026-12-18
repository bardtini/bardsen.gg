# bardsen.gg (Bardsen 98 SE)

The personal homepage and interactive Windows 98 digital desktop of Daniel Baardsen.

`bardsen.gg` is a zero-dependency, vanilla HTML/CSS/JS Windows 98 desktop hub for browsing Daniel's social, gaming, homelab, and Bardsen Hosting projects, ripping retro foil packs, running Bardsen-DOS commands, and sending direct messages over a 56K Dialup desk.

## Features

- **Welcome window** introduces Daniel and includes a “Did you know?” box with six personal facts on screens with enough room. Each app has Home in its title bar and a larger Back to Home button below the window in single-app view. Browser Back returns to Welcome and Forward reopens the app. Start → Full desktop restores the tiled ReadMe and Explorer layout.
- **Compact app windows** open Bardsen-DOS at up to 640 × 360 and PackRipper98 at up to 720 × 580. Maximize and Restore switch between the compact size and the available desktop space.
- **Classic teal desktop** keeps Home, About me, My links, Contact, Bardsen-DOS and PackRipper98 visible down the left on desktop and across the top on mobile. Choose Home to return to Welcome.
- **Pixel art** uses 40 inline SVG icons across title bars, the taskbar, Explorer, the Start menu and apps.
- **About me** includes a pixel-art [Pokémon collection](https://bardsen.gg/#collection), [currently playing](https://bardsen.gg/#gaming), [random facts](https://bardsen.gg/#facts) and [internet history](https://bardsen.gg/#history). Select the portrait to switch photos or use Next fact to cycle through the facts. The page also links to PackRipper98, Daniel's gaming profiles and both Minecraft servers.
- **My Links** includes category filters, live search (`/` to focus, `Esc` to clear) and four pinned Network Places. Copy either Minecraft address, visit Bardsen Hosting, check Bardsen SMP status, open the Piffikrydder world map or join Discord. Game links include live `Danyul#11965` Overwatch 2 stats.
- **System tray** includes modem status, sound effects, a CRT toggle and a clock with Norway, US East and local time. Restart Desktop plays the boot sequence and returns to Welcome.
- **`Bardsen-DOS` (`cmd.exe`) & Recoverable BSOD**: interactive terminal (`help`, `neofetch`, `hosting`, `docker ps`, `ping smp`, `ow`, `reboot`, `matrix`, `bsod`) plus a standalone GitHub Pages Win98 BSOD `404.html`
- **PackRipper98** keeps four menus visible across the top. Open Packs reveals and saves five free cards each day. Binder lets you sell individual cards after confirmation. Last copies pay half the duplicate price, rounded down. Sell duplicates always keeps one of each. Buy Packs shows prices. Earn Coins includes daily check-ins (25 coins), Daniel’s daily quiz (50 coins for the first correct answer each day) and referrals. Contact messages never earn coins. One-time Binder bonuses pay 25, 75 and 200 coins for holding 5, 10 and 16 different cards. Selling a card preserves your best progress. The service at `bardsen.org/api/packs/` verifies rewards and resets daily activities at midnight UTC. Discord, Minecraft and hosting accounts are disconnected. The first online session imports locally collected cards and pack counts. The browser retains a backup of the old save because local coins do not transfer.
- **Full desktop** supports up to three columns and pointer drag-scrolling. The five screensavers include WebGL 3D Pipes, Flying Windows, Mystify, 3D Starfield, and Bardsen 98 Bounce.
- **Mobile Single-Window Focus Shell**: thumb-friendly 38px taskbar, 16px anti-zoom inputs, and zero nested scroll traps on screens `<= 960px`
- **PWA & SEO Ready**: custom `1200×630` Win98 OpenGraph card (`og-card.png`), `site.webmanifest`, `robots.txt`, `sitemap.xml`, preloaded `.woff2` fonts, and optimized `360×360` WebP avatars

## Project Structure

```text
.
├── index.html                # Semantic markup + embedded pixel-art SVG sprite
├── desktop.css               # Bardsen 98 SE widescreen layout, CRT, boot splash & mobile shell
├── app.js                    # Window manager, reboot POST/splash, telemetry, Web Audio, DOS, drag-scroll
├── screensaver.js            # WebGL1 OpenGL 3D Pipes + dt-scaled 5-mode Win98 screensaver
├── packripper.js             # PackRipper98 daily packs, collection and rewards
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
