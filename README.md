# bardsen.gg

The personal homepage and digital desktop of Dani Baardsen.

`bardsen.gg` is a Windows 98-inspired personal hub for browsing Dani's social, gaming, homelab, and project links. It is designed as a small interactive desktop rather than a conventional landing page.

## Features

- Retro Windows 98 Explorer window with categorized social, gaming, and project links
- Live Explorer search with `Esc` to clear and an empty-results state
- Interactive Windows 98 Start Menu with wallpaper switcher (`localStorage`), quick-copy buttons, and direct project links
- Working Minimize, Maximize/Restore, and Close controls across Explorer, Notepad, and Dialup (plus Desktop Shortcuts when all windows are hidden)
- Working window menu bars and an About Bardsen.gg modal dialog
- Notepad-style About Me window with randomized profile images and 1-click Discord `@dunl` copy
- Dialup contact form with keyboard submission support, spam honeypot, and double-submit protection
- Responsive layouts for desktop, tablet, and phone screens
- No framework or build step required

## Project Structure

```text
.
├── index.html                # Complete website, custom styles, and client-side behavior
├── 98.css                    # Windows 98 UI stylesheet
├── ms_sans_serif*.woff(2)    # Local 98.css pixel webfonts
├── pfp/                      # Sequential .webp profile images (1.webp, 2.webp, ...)
├── CNAME                     # GitHub Pages custom domain (bardsen.gg)
├── README.md                 # Project overview and usage notes
└── LICENSE                   # Proprietary usage terms
```

Profile images are loaded sequentially from `pfp/` as `.webp` files (`1.webp`, `2.webp`, etc.). When adding or removing images, keep them numbered sequentially starting at `1.webp` and update `const totalImages` in `index.html`.

## Run Locally

Because this is a static site, it can be opened directly in a browser:

```text
index.html
```

For local development, serve the project directory with any static HTTP server. For example, with Python installed:

```sh
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deployment

The site is deployed via GitHub Pages using the root `CNAME` (`bardsen.gg`), and can also be hosted on Cloudflare Pages, Netlify, or any static host. Keep the repository private if the source should not be publicly accessible.

## Author

**Dani Baardsen**

- Website: [bardsen.gg](https://bardsen.gg)
- GitHub: [@bardtini](https://github.com/bardtini)

## License

This is a proprietary project. Copyright (c) 2026 Dani Baardsen. All rights reserved.

The source code, design, written content, images, and other project assets may not be copied, modified, distributed, republished, or reused without prior written permission. See [LICENSE](LICENSE) for the complete terms.
