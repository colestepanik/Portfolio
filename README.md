# Cole Stepanik portfolio

`index.html` is the home page, with a page for each project, job and club. `brain.html` is the Build your own 2nd Brain guide.

| File | What it does |
|---|---|
| `index.html` | Home page, styled by `home.css`. The other pages use `pages.css`. |
| `llms.txt` | Plain-text summary written for AI crawlers (ChatGPT, Claude, Perplexity). |
| `robots.txt` | Explicitly allows search and AI crawlers. |
| `sitemap.xml` | Tells Google what to index. |
| `brain.html` | The 2nd Brain guide: Claude or ChatGPT chooser, Windows/Mac toggle, checkable steps, HowTo structured data. |
| `site.css` | Shared tokens, nav, buttons, glass panels. |
| `kit/` | Starter kit downloads: vault template zip, /brain skill zip (Claude), Project instructions (ChatGPT), interview questions. |
| `fonts/` | Self-hosted DM Sans and Geist Mono. |
| `img/` | Background photos (`bg-*.webp`, from Unsplash), real READ Market Engine pages, and logos in `img/logos/`, all converted to white marks on transparent (`*-white.webp`): UMass Lowell from Wikimedia Commons, Franklin Templeton from Wikipedia, and your CCR, A.I.M., Sales Team, Seniors Class of 2027, and Accounting Society files. The Anoush Holdings mark is a type recreation (Libre Baskerville) because the original image didn't come through; swap in the real file as `img/logos/anoush-white.webp` if you have it. |

Scroll animations are pure CSS (scroll-driven animations) with an IntersectionObserver fallback, and everything goes static for visitors with reduced motion turned on. Firefox gets the reveals but not the scroll-linked effects; nothing breaks.

## Go live (about 20 minutes, ~$12 a year)

1. **Buy the domain.** `colestepanik.com` at Cloudflare Registrar or Namecheap. If it is taken, pick another and find-replace `colestepanik.com` across all five files.
2. **Make a GitHub repo** named `colestepanik.github.io` (public). Upload every file and folder here (including `fonts/`, `img/`, and `kit/`).
3. **Turn on Pages:** repo Settings → Pages → Source: Deploy from branch → `main` / root. Once you own the domain, enter `colestepanik.com` under Custom domain (GitHub adds a `CNAME` file for you) and tick Enforce HTTPS once it is offered.
4. **Point DNS** at your registrar:
   - Four `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - One `CNAME` for `www` → `colestepanik.github.io`
5. **Get indexed:** add the site in Google Search Console and Bing Webmaster Tools (Bing feeds ChatGPT search and Copilot), verify via DNS, submit `https://colestepanik.com/sitemap.xml`.
6. **Link it everywhere:** LinkedIn Contact info → Website, LinkedIn Featured section, email signature, resume header. Inbound links from your own profiles are what tie "Cole Stepanik" searches to this page.

## Adding a walkthrough video

Each featured project card has a `.card-visual` panel on the right (a background photo with the content on top). Once a recording exists, put the file in a `videos/` folder and replace that panel's contents with:

```html
<video src="videos/read-market-engine.mp4" controls muted playsinline preload="metadata"></video>
```

Keep clips under ~25 MB (GitHub's limit per file is 100 MB) or upload to YouTube and embed instead.

## Updating

Edit `index.html`, bump `dateModified` in the JSON-LD and `lastmod` in `sitemap.xml`, mirror resume changes in `llms.txt`, push.

## Photo credits

Background photos are from Unsplash (free to use under the Unsplash License, attribution appreciated). The night peak is by Aleks Dahlberg; add the other photographers' names here if you want to credit them.
