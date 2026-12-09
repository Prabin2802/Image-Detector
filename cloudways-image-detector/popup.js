'use strict';

const scanBtn = document.getElementById('scan');
const copyAllBtn = document.getElementById('copy-all');
const keywordInput = document.getElementById('keyword');
const statusEl = document.getElementById('status');
const resultsWrap = document.getElementById('results-wrap');
const resultsList = document.getElementById('results');
const summaryEl = document.getElementById('summary');

let currentUrls = [];

function setStatus(message, kind) {
  statusEl.textContent = message;
  statusEl.className = 'status' + (kind ? ' ' + kind : '');
}

/**
 * Runs inside the page (and its frames). It must be fully self-contained:
 * it cannot reference anything from the popup's scope.
 * Matches against the URL's hostname only, so a keyword in a path or query
 * string does not produce false positives.
 */
function scanPage(keyword) {
  const kw = keyword.toLowerCase();
  const found = new Map(); // absolute url -> source label

  const add = (raw, source) => {
    if (!raw) return;
    let url;
    try {
      url = new URL(raw, document.baseURI);
    } catch (e) {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (!url.hostname.toLowerCase().includes(kw)) return;
    if (!found.has(url.href)) found.set(url.href, source);
  };

  const addSrcset = (srcset, source) => {
    if (!srcset) return;
    srcset.split(',').forEach((part) => {
      const candidate = part.trim().split(/\s+/)[0];
      if (candidate) add(candidate, source);
    });
  };

  // <img> and lazy-load attributes
  document.querySelectorAll('img').forEach((img) => {
    add(img.currentSrc || img.src, '<img>');
    addSrcset(img.getAttribute('srcset'), '<img srcset>');
    ['data-src', 'data-lazy-src', 'data-original'].forEach((attr) =>
      add(img.getAttribute(attr), '<img ' + attr + '>')
    );
    ['data-srcset', 'data-lazy-srcset'].forEach((attr) =>
      addSrcset(img.getAttribute(attr), '<img ' + attr + '>')
    );
  });

  // <picture><source>
  document.querySelectorAll('picture source').forEach((source) => {
    addSrcset(source.getAttribute('srcset'), '<picture>');
    addSrcset(source.getAttribute('data-srcset'), '<picture>');
  });

  // CSS background images (capped to keep very large pages responsive)
  const urlPattern = /url\((['"]?)(.*?)\1\)/g;
  const elements = document.querySelectorAll('body *');
  const limit = Math.min(elements.length, 5000);
  for (let i = 0; i < limit; i++) {
    const bg = getComputedStyle(elements[i]).backgroundImage;
    if (!bg || bg === 'none') continue;
    let match;
    urlPattern.lastIndex = 0;
    while ((match = urlPattern.exec(bg)) !== null) {
      add(match[2], 'CSS background');
    }
  }

  return Array.from(found, ([url, source]) => ({ url, source }));
}

async function runScan() {
  const keyword = keywordInput.value.trim();
  if (!keyword) {
    setStatus('Enter a host keyword to search for.', 'error');
    keywordInput.focus();
    return;
  }

  scanBtn.disabled = true;
  resultsWrap.hidden = true;
  setStatus('Scanning…');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id === undefined) {
      throw new Error('No active tab found.');
    }

    const injections = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: scanPage,
      args: [keyword],
    });

    // Merge results from the main page and any iframes, removing duplicates.
    const merged = new Map();
    injections.forEach((injection) => {
      (injection.result || []).forEach((item) => {
        if (!merged.has(item.url)) merged.set(item.url, item.source);
      });
    });

    renderResults(Array.from(merged, ([url, source]) => ({ url, source })), keyword);
  } catch (err) {
    setStatus(
      "Can't scan this page. Browser pages (chrome://), the Chrome Web Store and some PDFs block extensions. Open a regular website and try again.",
      'error'
    );
    console.error(err);
  } finally {
    scanBtn.disabled = false;
  }
}

function renderResults(items, keyword) {
  resultsList.replaceChildren();
  currentUrls = items.map((item) => item.url);

  if (items.length === 0) {
    resultsWrap.hidden = true;
    setStatus('No images with a host containing "' + keyword + '" were found on this page.');
    return;
  }

  items.forEach((item) => {
    const li = document.createElement('li');

    const thumb = document.createElement('img');
    thumb.className = 'thumb';
    thumb.alt = '';
    thumb.loading = 'lazy';
    thumb.referrerPolicy = 'no-referrer';
    thumb.src = item.url;
    thumb.addEventListener('error', () => { thumb.style.visibility = 'hidden'; });

    const body = document.createElement('div');
    body.className = 'item-body';

    const link = document.createElement('a');
    link.className = 'item-link';
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = item.url; // textContent, never innerHTML

    const source = document.createElement('span');
    source.className = 'item-source';
    source.textContent = item.source;

    body.append(link, source);
    li.append(thumb, body);
    resultsList.append(li);
  });

  const noun = items.length === 1 ? 'image' : 'images';
  summaryEl.textContent = items.length + ' ' + noun + ' found';
  resultsWrap.hidden = false;
  setStatus('Scan complete.', 'ok');
}

async function copyAll() {
  if (currentUrls.length === 0) return;
  try {
    await navigator.clipboard.writeText(currentUrls.join('\n'));
    setStatus('Copied ' + currentUrls.length + ' URL(s) to the clipboard.', 'ok');
  } catch (err) {
    setStatus('Could not copy to the clipboard.', 'error');
  }
}

scanBtn.addEventListener('click', runScan);
copyAllBtn.addEventListener('click', copyAll);
keywordInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') runScan();
});

/* ---------- Theme switch ---------- */
const themeToggle = document.getElementById('theme-toggle');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function currentTheme() {
  const set = document.documentElement.getAttribute('data-theme');
  if (set === 'light' || set === 'dark') return set;
  return systemDark.matches ? 'dark' : 'light';
}

function syncToggle() {
  themeToggle.setAttribute('aria-checked', String(currentTheme() === 'dark'));
}

themeToggle.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
  syncToggle();
});

systemDark.addEventListener('change', syncToggle);
syncToggle();
