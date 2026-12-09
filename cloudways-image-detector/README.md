# Cloudways Image Detector

A small Chrome extension (Manifest V3) that scans the page you are viewing and lists every image served from a host containing a keyword. The keyword defaults to `cloudways`, and you can change it in the popup to check any other host.

> Unofficial tool. It is not affiliated with or endorsed by Cloudways.

## Features

- Detects images in `<img>` tags, `srcset`, `<picture>` sources, common lazy-load attributes (`data-src`, `data-lazy-src`, `data-original`, `data-srcset`) and CSS `background-image`
- Scans iframes as well as the main page
- Matches against the URL **hostname** only, which avoids false positives from paths or query strings
- Shows thumbnails, the detection source for each image, and a "Copy all" button
- Handles restricted pages (`chrome://`, Web Store) with a clear message
- Renders results using safe DOM methods (no `innerHTML`)
- Elegant, minimal interface with a light/dark theme switch (follows your system until you choose; your choice is remembered)
- Minimal permissions: `activeTab` and `scripting` only

## Install (developer mode)

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `cloudways-image-detector` folder.
5. Pin the extension, open any website, and click **Scan page**.

## How it works

1. `popup.js` gets the active tab and uses `chrome.scripting.executeScript` to inject a self-contained `scanPage` function into the page and all of its frames.
2. `scanPage` collects image URLs from the DOM and computed styles, resolves them to absolute URLs, and keeps those whose hostname contains the keyword.
3. Results from every frame are merged, de-duplicated, and rendered in the popup.

## Limitations

- It scans only the page currently open. It does not crawl links or whole sites.
- Sites hosted on Cloudways often serve images from their own domain, which will not contain "cloudways". The detector finds images on Cloudways-owned hostnames, such as `*.cloudwaysapps.com`, unless you enter a different keyword.
- Images added after the scan (infinite scroll, late lazy loading) need a re-scan.
- At most 5,000 elements are checked for CSS background images, to keep large pages responsive.

## Project structure

```
cloudways-image-detector/
├── manifest.json
├── popup.html
├── popup.js
├── theme.js
├── style.css
└── icons/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```

## What I learned

- Building a Manifest V3 extension and choosing minimal permissions
- Injecting code with the `scripting` API, including across frames
- Parsing `srcset` and CSS `url()` values, and resolving relative URLs
- Avoiding XSS by building DOM nodes instead of using `innerHTML`

## License

MIT
