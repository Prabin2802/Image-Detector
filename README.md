# Cloudways Image Detector

A lightweight Chrome extension that scans the page you're viewing and lists every image served from a host you choose. It defaults to `cloudways`, and you can type any other host keyword, such as `cloudfront` or `cdn`.

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![Version](https://img.shields.io/badge/version-1.1.0-3b44c8)
![License](https://img.shields.io/badge/license-MIT-green)
![Permissions](https://img.shields.io/badge/permissions-activeTab%20%2B%20scripting-informational)

> **Unofficial tool.** This project is not affiliated with, endorsed by, or sponsored by Cloudways.

<!-- Add screenshots to a /screenshots folder, then uncomment:
<p align="center">
  <img src="screenshots/light.png" width="320" alt="Light theme">
  <img src="screenshots/dark.png" width="320" alt="Dark theme">
</p>
-->

## Features

- **Broad detection:** finds images in `<img>` tags, `srcset`, `<picture>` sources, common lazy-load attributes (`data-src`, `data-lazy-src`, `data-original`, `data-srcset`) and CSS `background-image`
- **Iframe support:** scans embedded frames as well as the main page
- **Custom keyword:** matches against the URL's hostname, so you can search any host and avoid false positives from paths or query strings
- **Useful results:** thumbnails, the detection source for each image, a result count and a one-click "Copy all"
- **Light and dark themes:** a simple switch that follows your system until you choose, then remembers your choice
- **Safe by design:** results are built with DOM methods (no `innerHTML`), and the extension needs only `activeTab` and `scripting` permissions
- **Friendly errors:** restricted pages like `chrome://` show a clear message instead of failing silently

## Installation

The extension isn't on the Chrome Web Store, so install it in developer mode:

1. Clone or download this repository:
   ```bash
   git clone https://github.com/<your-username>/cloudways-image-detector.git
   ```
2. Open `chrome://extensions` in Chrome (or any Chromium browser).
3. Turn on **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `cloudways-image-detector` folder.
5. Pin the extension from the puzzle-piece menu for quick access.

## Usage

1. Open any website.
2. Click the extension icon.
3. Leave the keyword as `cloudways`, or type another host name.
4. Click **Scan page** (or press Enter).
5. Click a result to open the image, or use **Copy all** to copy every URL.

### Keyword examples

| Keyword      | Matches hostnames like           |
| ------------ | -------------------------------- |
| `cloudways`  | `example.cloudwaysapps.com`      |
| `cloudfront` | `d1234abcd.cloudfront.net`       |
| `cdn`        | `cdn.example.com`, `static.cdn.io` |
| `wp.com`     | `i0.wp.com`                      |

Matching is partial and case-insensitive, and it applies to the hostname only. Searching `logo` won't match `example.com/images/logo.png`.

## How it works

1. `popup.js` gets the active tab and calls `chrome.scripting.executeScript` to inject a self-contained `scanPage` function into the page and all of its frames.
2. `scanPage` collects image URLs from the DOM and computed styles, resolves them to absolute URLs, and keeps those whose hostname contains the keyword.
3. Results from every frame are merged, de-duplicated and rendered in the popup.

## Permissions

| Permission  | Why it's needed                                        |
| ----------- | ------------------------------------------------------ |
| `activeTab` | Access the current tab only when you click the icon    |
| `scripting` | Run the scan function inside the page                  |

There are no host permissions, no background scripts, no analytics and no network requests of its own. Nothing leaves your browser.

## Project structure

```
cloudways-image-detector/
├── manifest.json     # Extension config (Manifest V3)
├── popup.html        # Popup markup
├── popup.js          # Scan logic, rendering, theme switch
├── theme.js          # Applies the saved theme before first paint
├── style.css         # Light/dark theme styles
├── icons/            # 16, 32, 48 and 128 px icons
├── LICENSE
└── README.md
```

## Limitations

- It scans only the open page. It doesn't crawl links or whole sites.
- Many Cloudways-hosted sites serve images from their own domain, which won't contain "cloudways". The default keyword finds images on Cloudways-owned hostnames. Use a different keyword to match other hosts.
- Images that load after the scan (infinite scroll, late lazy loading) need a re-scan.
- At most 5,000 elements are checked for CSS background images, to keep large pages responsive.

## Roadmap

- [ ] Option to match the full URL, not just the hostname
- [ ] Export results as CSV
- [ ] Quick-pick buttons for common hosts
- [ ] Multi-page crawling

## What I learned

- Building a Manifest V3 extension with minimal permissions
- Injecting code across frames with the `scripting` API
- Parsing `srcset` and CSS `url()` values and resolving relative URLs
- Preventing XSS by building DOM nodes instead of using `innerHTML`
- Designing a theme system with CSS variables that respects the system preference

## Contributing

Issues and pull requests are welcome. For larger changes, please open an issue first to discuss what you'd like to change.

## License

Released under the [MIT License](LICENSE).
