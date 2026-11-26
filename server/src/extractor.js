import { chromium } from 'playwright';
import * as cheerio from 'cheerio';
import crypto from 'node:crypto';
import { validateExternalUrl, SecurityError } from './security.js';
import { processLogoCandidate } from './processor.js';

const SOCIAL_KEYWORDS = [
  'facebook', 'fb-icon', 'twitter', 'tweet', 'linkedin', 'instagram', 'insta',
  'youtube', 'tiktok', 'pinterest', 'whatsapp', 'telegram', 'discord', 'reddit',
  'snapchat', 'wechat', 'dribbble', 'behance', 'vimeo', 'threads', 'mastodon',
];

const FAVICON_KEYWORDS = [
  'favicon', 'apple-touch-icon', 'mstile', 'android-chrome', 'safari-pinned-tab',
  'browserconfig', 'manifest-icon', 'shortcut-icon',
];

const UI_ICON_KEYWORDS = [
  'hamburger', 'menu-icon', 'close-icon', 'search-icon', 'chevron', 'caret',
  'arrow', 'cart', 'basket', 'spinner', 'loader', 'loading', 'flag', 'globe',
  'phone-icon', 'mail-icon', 'email-icon', 'bell', 'notification', 'avatar',
  'play-btn', 'video-play', 'cookie', 'chat-icon', 'support-icon', 'dropdown',
];

const PAGE_TIMEOUT_MS = 22000;
const SETTLE_WAIT_MS = 1400;

let sharedBrowser = null;
let browserLaunchPromise = null;

async function getBrowser() {
  if (sharedBrowser && sharedBrowser.isConnected()) {
    return sharedBrowser;
  }
  if (!browserLaunchPromise) {
    browserLaunchPromise = chromium
      .launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      })
      .then((browser) => {
        sharedBrowser = browser;
        browser.on('disconnected', () => {
          sharedBrowser = null;
          browserLaunchPromise = null;
        });
        return browser;
      })
      .catch((err) => {
        browserLaunchPromise = null;
        throw err;
      });
  }
  return browserLaunchPromise;
}

export async function closeBrowser() {
  if (sharedBrowser) {
    await sharedBrowser.close().catch(() => {});
    sharedBrowser = null;
    browserLaunchPromise = null;
  }
}

function getBrandToken(hostname) {
  const clean = hostname.toLowerCase().replace(/^www\./, '');
  const parts = clean.split('.');
  return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
}

function isDisallowedCandidate(metaText, urlStr, brandToken) {
  const combined = `${metaText || ''} ${urlStr || ''}`.toLowerCase();

  // 1. Strictly reject favicons and .ico files
  if (urlStr) {
    const cleanPath = urlStr.toLowerCase().split('?')[0].split('#')[0];
    if (cleanPath.endsWith('.ico')) return true;
  }
  if (FAVICON_KEYWORDS.some((kw) => combined.includes(kw))) {
    return true;
  }

  // 2. Strictly reject third-party social media icons (unless it matches the site's own brand)
  for (const kw of SOCIAL_KEYWORDS) {
    if (brandToken && (brandToken.includes(kw) || kw.includes(brandToken))) {
      continue;
    }
    if (combined.includes(kw)) {
      return true;
    }
  }

  // 3. Reject generic UI/utility icons unless explicitly marked as logo/brand
  const hasLogoSignal = /\b(logo|brand|wordmark|logotype|site-title)\b/i.test(combined);
  if (!hasLogoSignal && UI_ICON_KEYWORDS.some((kw) => combined.includes(kw))) {
    return true;
  }

  return false;
}

function resolveAbsoluteUrl(rawUrl, baseUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('javascript:')) return null;
  if (trimmed.startsWith('data:image/')) return trimmed;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

function pickBestFromSrcset(srcset, baseUrl) {
  if (!srcset) return null;
  const entries = srcset
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((entry) => {
      const [urlPart, descriptor] = entry.split(/\s+/);
      let weight = 1;
      if (descriptor) {
        if (descriptor.endsWith('w')) weight = parseFloat(descriptor) || 1;
        else if (descriptor.endsWith('x')) weight = (parseFloat(descriptor) || 1) * 500;
      }
      return { url: resolveAbsoluteUrl(urlPart, baseUrl), weight };
    })
    .filter((e) => e.url);

  if (!entries.length) return null;
  entries.sort((a, b) => b.weight - a.weight);
  return entries[0].url;
}

/**
 * Extracts supplementary header/nav logo candidates from raw HTML using Cheerio
 * (catches lazy data-src, <picture>/<source>, noscript fallbacks, and markup hints).
 */
function extractWithCheerio(html, finalUrl, brandToken) {
  const $ = cheerio.load(html);
  const candidates = [];

  const headerScope = $(
    'header, nav, [role="banner"], #header, .header, .navbar, .site-header, .top-bar, .topbar'
  );

  if (!headerScope.length) return candidates;

  // <img> inside header/nav
  headerScope.find('img').each((_, el) => {
    const $img = $(el);
    const alt = ($img.attr('alt') || '').trim();
    const className = ($img.attr('class') || '').trim();
    const id = ($img.attr('id') || '').trim();
    const parentHref = ($img.closest('a').attr('href') || '').trim();
    const parentClass = ($img.parent().attr('class') || '').trim();

    const rawSrc =
      $img.attr('src') ||
      $img.attr('data-src') ||
      $img.attr('data-lazy-src') ||
      $img.attr('data-original') ||
      pickBestFromSrcset($img.attr('srcset') || $img.attr('data-srcset'), finalUrl);

    const url = resolveAbsoluteUrl(rawSrc, finalUrl);
    if (!url) return;

    const metaText = `${alt} ${className} ${id} ${parentClass}`;
    if (isDisallowedCandidate(metaText, url, brandToken)) return;

    let score = 20;
    const reasons = ['Cheerio header <img>'];
    const hasLogoHint = /logo|brand|wordmark/i.test(`${metaText} ${url}`);
    const isHome = parentHref === '/' || parentHref === './' || parentHref === finalUrl;
    if (hasLogoHint) {
      score += 55;
      reasons.push('logo keyword');
    }
    if (brandToken && alt.toLowerCase().includes(brandToken)) {
      score += 20;
      reasons.push('alt matches brand');
    }
    if (isHome) {
      score += 30;
      reasons.push('links to homepage');
    }
    // Skip header mega-menu thumbnails that have neither a logo hint nor a homepage link
    if (!hasLogoHint && !isHome) return;

    candidates.push({
      type: 'img',
      url,
      alt,
      width: parseFloat($img.attr('width')) || 0,
      height: parseFloat($img.attr('height')) || 0,
      score,
      reason: reasons.join(', '),
      surfaceHint: 'neutral',
    });
  });

  // <picture> <source> inside header/nav
  headerScope.find('picture source').each((_, el) => {
    const $src = $(el);
    const url = pickBestFromSrcset($src.attr('srcset') || $src.attr('data-srcset'), finalUrl);
    if (!url) return;
    const $pic = $src.closest('picture');
    const alt = ($pic.find('img').attr('alt') || '').trim();
    const metaText = `${alt} ${$pic.attr('class') || ''} ${$pic.parent().attr('class') || ''}`;
    if (isDisallowedCandidate(metaText, url, brandToken)) return;

    candidates.push({
      type: 'img',
      url,
      alt,
      width: 0,
      height: 0,
      score: /logo|brand/i.test(`${metaText} ${url}`) ? 75 : 35,
      reason: 'Cheerio header <picture>',
      surfaceHint: 'neutral',
    });
  });

  return candidates;
}

/**
 * Main extraction pipeline:
 * 1. Validates URL + DNS against SSRF
 * 2. Opens page in Playwright headless Chromium with redirect/SSRF interception
 * 3. Inspects live rendered header/nav DOM (img, picture, inline SVG, CSS background-image)
 * 4. Supplements with Cheerio HTML parsing
 * 5. Filters out favicons, social icons, and unrelated images
 * 6. Processes & sanitizes top candidates via Sharp / SVG sanitizer
 */
export async function extractLogosFromUrl(rawUrl) {
  const validatedUrl = await validateExternalUrl(rawUrl);
  const browser = await getBrowser();

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    ignoreHTTPSErrors: false,
    javaScriptEnabled: true,
  });

  const page = await context.newPage();

  // Validate every top-level navigation / redirect against SSRF
  await page.route('**/*', async (route) => {
    const req = route.request();
    const reqUrl = req.url();
    const resourceType = req.resourceType();

    // Block heavy media/fonts to speed up extraction
    if (resourceType === 'media' || resourceType === 'font') {
      return route.abort();
    }

    if (reqUrl.startsWith('http://') || reqUrl.startsWith('https://')) {
      if (req.isNavigationRequest()) {
        try {
          await validateExternalUrl(reqUrl);
        } catch {
          return route.abort('blockedbyclient');
        }
      }
    } else if (!reqUrl.startsWith('data:') && !reqUrl.startsWith('blob:')) {
      return route.abort('blockedbyclient');
    }

    return route.continue();
  });

  let finalUrl = validatedUrl;
  let pageTitle = '';
  let html = '';
  let domCandidates = [];

  try {
    const response = await page.goto(validatedUrl, {
      waitUntil: 'domcontentloaded',
      timeout: PAGE_TIMEOUT_MS,
    });

    if (!response) {
      throw new Error('The website did not return a valid HTTP response.');
    }

    const status = response.status();
    if (status >= 400 && status !== 403) {
      throw new Error(`Website responded with HTTP status ${status}.`);
    }

    finalUrl = page.url();
    // Re-validate final URL after any client-side/meta/HTTP redirects
    await validateExternalUrl(finalUrl);

    // Wait briefly for dynamic JS frameworks (React/Next/Vue) & lazy images to settle
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(SETTLE_WAIT_MS);

    // Trigger lazy-loaded header images if any
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('header img, nav img, [role="banner"] img'));
      for (const img of imgs) {
        if (img.loading === 'lazy') img.loading = 'eager';
        const dataSrc = img.getAttribute('data-src') || img.getAttribute('data-lazy-src');
        if (!img.getAttribute('src') && dataSrc) {
          img.setAttribute('src', dataSrc);
        }
      }
      await new Promise((r) => setTimeout(r, 400));
    });

    pageTitle = (await page.title().catch(() => '')) || '';
    html = await page.content();

    const parsedFinal = new URL(finalUrl);
    const brandToken = getBrandToken(parsedFinal.hostname);

    // Live rendered DOM extraction in Playwright
    domCandidates = await page.evaluate(
      ({ targetOrigin, targetHost, brandTokenArg }) => {
        const results = [];

        function isVisible(el) {
          if (!el) return false;
          const style = window.getComputedStyle(el);
          if (
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            parseFloat(style.opacity || '1') === 0
          ) {
            return false;
          }
          const rect = el.getBoundingClientRect();
          return rect.width >= 16 && rect.height >= 12;
        }

        function getBgLuminance(el) {
          let cur = el;
          while (cur && cur !== document.documentElement) {
            const bg = window.getComputedStyle(cur).backgroundColor;
            const m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            if (m) {
              const alpha = m[4] === undefined ? 1 : parseFloat(m[4]);
              if (alpha > 0.25) {
                const r = Number(m[1]);
                const g = Number(m[2]);
                const b = Number(m[3]);
                const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                return lum < 0.45 ? 'dark' : 'light';
              }
            }
            cur = cur.parentElement;
          }
          return 'neutral';
        }

        function isHomeLink(el) {
          const a = el.closest('a');
          if (!a) return false;
          const href = (a.getAttribute('href') || '').trim();
          if (!href) return false;
          if (href === '/' || href === './' || href === '#' || href === '#top') return true;
          try {
            const u = new URL(href, window.location.href);
            return (
              u.origin === targetOrigin &&
              (u.pathname === '/' || u.pathname === '' || u.pathname === '/index.html')
            );
          } catch {
            return false;
          }
        }

        function isInHeaderArea(el, rect) {
          if (
            el.closest(
              'header, nav, [role="banner"], #header, .header, .navbar, .site-header, .topbar, .top-bar'
            )
          ) {
            return true;
          }
          // Fallback: top navigation band (first 160px of viewport)
          return rect.top >= -10 && rect.top <= 160 && rect.bottom <= 220;
        }

        function hasLogoKeyword(str) {
          return /\b(logo|brand|wordmark|logotype|site-logo|navbar-brand|brand-logo)\b/i.test(str || '');
        }

        function scoreCandidate({ rect, inHeaderTag, homeLink, metaText, urlStr, isSvg }) {
          let score = 0;
          const reasons = [];

          if (inHeaderTag) {
            score += 35;
            reasons.push('in header/nav');
          } else {
            score += 15;
            reasons.push('top viewport band');
          }

          if (homeLink) {
            score += 35;
            reasons.push('homepage link');
          }

          if (hasLogoKeyword(metaText) || hasLogoKeyword(urlStr)) {
            score += 45;
            reasons.push('logo attribute/class');
          }

          if (brandTokenArg && (`${metaText} ${urlStr}`).toLowerCase().includes(brandTokenArg)) {
            score += 25;
            reasons.push('matches brand name');
          }

          // Position preference: top-left or top-center
          if (rect.top <= 120) score += 15;
          if (rect.left <= 360) {
            score += 15;
            reasons.push('top-left position');
          }

          // Size & aspect ratio sanity for a header logo
          const aspect = rect.width / Math.max(rect.height, 1);
          if (rect.width >= 40 && rect.width <= 420 && rect.height >= 18 && rect.height <= 130) {
            score += 20;
            reasons.push('ideal logo dimensions');
          } else if (rect.width > 550 || rect.height > 180) {
            score -= 40;
          }

          if (aspect >= 0.8 && aspect <= 8) {
            score += 10;
          }

          if (isSvg) {
            score += 8; // crisp vector bonus
          }

          return { score, reason: reasons.join(', ') };
        }

        // Gather candidate elements from header/nav + top viewport
        const headerContainers = Array.from(
          document.querySelectorAll(
            'header, nav, [role="banner"], #header, .header, .navbar, .site-header, .topbar, .top-bar'
          )
        );

        const imgSet = new Set();
        const svgSet = new Set();
        const bgSet = new Set();

        for (const container of headerContainers) {
          container.querySelectorAll('img').forEach((el) => imgSet.add(el));
          container.querySelectorAll('svg').forEach((el) => svgSet.add(el));
          container.querySelectorAll('a, div, span, h1').forEach((el) => bgSet.add(el));
        }

        // Also scan top-of-page images/SVGs in case site doesn't use semantic <header>
        document.querySelectorAll('img').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.top >= -10 && r.top <= 160 && r.height <= 180 && r.width <= 500) {
            imgSet.add(el);
          }
        });
        document.querySelectorAll('svg').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.top >= -10 && r.top <= 160 && r.height <= 150 && r.width <= 450) {
            svgSet.add(el);
          }
        });

        // 1. Inspect <img> elements
        for (const img of imgSet) {
          if (!isVisible(img)) continue;
          const rect = img.getBoundingClientRect();
          if (rect.width < 22 || rect.height < 14 || rect.width > 600 || rect.height > 200) continue;
          if (!isInHeaderArea(img, rect)) continue;

          const src =
            img.currentSrc ||
            img.getAttribute('src') ||
            img.getAttribute('data-src') ||
            img.getAttribute('data-lazy-src') ||
            '';
          if (!src) continue;

          const parent = img.closest('a, div, span, figure');
          const metaText = [
            img.getAttribute('alt') || '',
            img.getAttribute('title') || '',
            img.getAttribute('id') || '',
            typeof img.className === 'string' ? img.className : '',
            parent ? parent.getAttribute('aria-label') || '' : '',
            parent && typeof parent.className === 'string' ? parent.className : '',
          ].join(' ');

          const inHeaderTag = Boolean(
            img.closest('header, nav, [role="banner"], #header, .header, .navbar, .site-header')
          );
          const homeLink = isHomeLink(img);
          const { score, reason } = scoreCandidate({
            rect,
            inHeaderTag,
            homeLink,
            metaText,
            urlStr: src,
            isSvg: src.toLowerCase().includes('.svg'),
          });

          results.push({
            type: 'img',
            url: src,
            alt: img.getAttribute('alt') || '',
            metaText,
            width: Math.round(img.naturalWidth || rect.width),
            height: Math.round(img.naturalHeight || rect.height),
            score,
            reason,
            surfaceHint: getBgLuminance(img),
          });
        }

        // 2. Inspect inline <svg> elements
        for (const svg of svgSet) {
          if (!isVisible(svg)) continue;
          // Skip nested SVGs inside another SVG
          if (svg.parentElement && svg.parentElement.closest('svg')) continue;
          // Skip SVGs inside buttons (usually hamburger/search/theme icons) unless explicitly logo
          const inButton = Boolean(svg.closest('button'));
          const rect = svg.getBoundingClientRect();
          if (rect.width < 20 || rect.height < 14 || rect.width > 500 || rect.height > 160) continue;
          if (!isInHeaderArea(svg, rect)) continue;

          const parent = svg.closest('a, div, span, h1');
          const titleText = svg.querySelector('title')?.textContent || '';
          const metaText = [
            titleText,
            svg.getAttribute('aria-label') || '',
            svg.getAttribute('id') || '',
            svg.getAttribute('class') || '',
            parent ? parent.getAttribute('aria-label') || '' : '',
            parent ? parent.getAttribute('title') || '' : '',
            parent && typeof parent.className === 'string' ? parent.className : '',
          ].join(' ');

          const homeLink = isHomeLink(svg);
          const logoHint = hasLogoKeyword(metaText);
          if (inButton && !logoHint && !homeLink) continue;

          // Skip tiny square UI icons (e.g., 16x16 or 24x24 chevrons/search) without strong brand signal
          if (rect.width <= 26 && rect.height <= 26 && !homeLink && !logoHint) continue;

          // Clone SVG and resolve <use> symbols & currentColor
          const clone = svg.cloneNode(true);
          const computed = window.getComputedStyle(svg);
          if (!clone.getAttribute('xmlns')) {
            clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          }
          if (!clone.getAttribute('viewBox')) {
            clone.setAttribute(
              'viewBox',
              `0 0 ${Math.round(rect.width)} ${Math.round(rect.height)}`
            );
          }
          clone.setAttribute('width', String(Math.round(rect.width)));
          clone.setAttribute('height', String(Math.round(rect.height)));

          // Preserve computed color for currentColor fills/strokes
          if (computed.color) {
            clone.setAttribute('color', computed.color);
            const rawHtml = clone.outerHTML;
            if (rawHtml.includes('currentColor')) {
              clone.style.color = computed.color;
            }
          }

          // Inline referenced <symbol> definitions if <use href="#..."> is present
          const uses = Array.from(clone.querySelectorAll('use'));
          if (uses.length > 0) {
            let defs = clone.querySelector('defs');
            for (const useEl of uses) {
              const ref = useEl.getAttribute('href') || useEl.getAttribute('xlink:href');
              if (ref && ref.startsWith('#')) {
                const target = document.getElementById(ref.slice(1));
                if (target) {
                  if (!defs) {
                    defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
                    clone.insertBefore(defs, clone.firstChild);
                  }
                  defs.appendChild(target.cloneNode(true));
                }
              }
            }
          }

          const inHeaderTag = Boolean(
            svg.closest('header, nav, [role="banner"], #header, .header, .navbar, .site-header')
          );
          const { score, reason } = scoreCandidate({
            rect,
            inHeaderTag,
            homeLink,
            metaText,
            urlStr: '',
            isSvg: true,
          });

          // Must have at least a homepage link, logo keyword, or brand match for inline SVGs
          // to avoid picking up random navigation icons
          if (!homeLink && !logoHint && !(brandTokenArg && metaText.toLowerCase().includes(brandTokenArg))) {
            if (rect.width < 60) continue;
          }

          results.push({
            type: 'inline-svg',
            svgMarkup: clone.outerHTML,
            alt: titleText || svg.getAttribute('aria-label') || parent?.getAttribute('aria-label') || '',
            metaText,
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            score,
            reason: `${reason}, inline SVG`,
            surfaceHint: getBgLuminance(svg),
          });
        }

        // 3. Inspect CSS background-image logos in header/nav
        for (const el of bgSet) {
          if (!isVisible(el)) continue;
          const style = window.getComputedStyle(el);
          const bgImage = style.backgroundImage;
          if (!bgImage || bgImage === 'none' || !bgImage.includes('url(')) continue;

          const urlMatch = /url\(["']?([^"')]+)["']?\)/.exec(bgImage);
          if (!urlMatch || !urlMatch[1]) continue;

          const rect = el.getBoundingClientRect();
          if (rect.width < 28 || rect.height < 16 || rect.width > 480 || rect.height > 150) continue;
          if (!isInHeaderArea(el, rect)) continue;

          const metaText = [
            el.getAttribute('aria-label') || '',
            el.getAttribute('title') || '',
            el.getAttribute('id') || '',
            typeof el.className === 'string' ? el.className : '',
          ].join(' ');

          const homeLink = isHomeLink(el);
          const logoHint = hasLogoKeyword(metaText) || hasLogoKeyword(urlMatch[1]);
          if (!homeLink && !logoHint) continue;

          const { score, reason } = scoreCandidate({
            rect,
            inHeaderTag: true,
            homeLink,
            metaText,
            urlStr: urlMatch[1],
            isSvg: urlMatch[1].toLowerCase().includes('.svg'),
          });

          results.push({
            type: 'css-bg',
            url: urlMatch[1],
            alt: el.getAttribute('aria-label') || el.getAttribute('title') || '',
            metaText,
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            score,
            reason: `${reason}, CSS background`,
            surfaceHint: getBgLuminance(el),
          });
        }

        return results;
      },
      {
        targetOrigin: parsedFinal.origin,
        targetHost: parsedFinal.hostname,
        brandTokenArg: brandToken,
      }
    );
  } catch (err) {
    if (err instanceof SecurityError) throw err;
    const msg = err?.message || '';
    if (msg.includes('Timeout') || msg.includes('timeout')) {
      throw new Error('Timed out while loading the website. The site may be slow or blocking automated browsers.');
    }
    if (msg.includes('ERR_NAME_NOT_RESOLVED')) {
      throw new Error('Could not resolve this website domain. Please check the URL.');
    }
    if (msg.includes('ERR_CONNECTION_REFUSED') || msg.includes('ERR_CONNECTION_TIMED_OUT')) {
      throw new Error('Could not connect to the website. It may be offline or unreachable.');
    }
    throw new Error(msg || 'Failed to load the website for logo extraction.');
  } finally {
    await context.close().catch(() => {});
  }

  const parsedFinal = new URL(finalUrl);
  const brandToken = getBrandToken(parsedFinal.hostname);

  // Merge Playwright DOM candidates + Cheerio HTML candidates
  const cheerioCandidates = extractWithCheerio(html, finalUrl, brandToken);
  const allRaw = [
    ...domCandidates.map((c) => ({
      ...c,
      url: c.url ? resolveAbsoluteUrl(c.url, finalUrl) : null,
    })),
    ...cheerioCandidates,
  ];

  // Filter out favicons, social icons, and unrelated assets; deduplicate
  const seenKeys = new Map();
  for (const cand of allRaw) {
    if (isDisallowedCandidate(cand.metaText || cand.alt, cand.url || '', brandToken)) {
      continue;
    }

    const dedupeKey =
      cand.type === 'inline-svg'
        ? `svg:${crypto.createHash('sha1').update(cand.svgMarkup || '').digest('hex')}`
        : `url:${cand.url}`;

    if (!dedupeKey || dedupeKey === 'url:null') continue;

    const existing = seenKeys.get(dedupeKey);
    if (!existing || cand.score > existing.score) {
      seenKeys.set(dedupeKey, {
        ...cand,
        id: crypto.createHash('md5').update(dedupeKey).digest('hex').slice(0, 10),
      });
    }
  }

  // Sort by highest confidence score, drop weak non-logo noise, and process top 6 candidates
  const rankedAll = Array.from(seenKeys.values()).sort((a, b) => b.score - a.score);
  const topScore = rankedAll[0]?.score || 0;
  const minThreshold = topScore >= 120 ? 70 : 40;
  const ranked = rankedAll.filter((c) => c.score >= minThreshold).slice(0, 6);

  const processed = (await Promise.all(ranked.map((c) => processLogoCandidate(c)))).filter(Boolean);

  // Final dedupe by dataUrl hash (in case two URLs served identical bytes)
  const uniqueLogos = [];
  const seenDataHashes = new Set();
  for (const logo of processed) {
    const hash = crypto.createHash('sha1').update(logo.dataUrl).digest('hex');
    if (seenDataHashes.has(hash)) continue;
    seenDataHashes.add(hash);
    uniqueLogos.push(logo);
  }

  const cleanCompanyName =
    (pageTitle.split(/[|\-–—:·•]/)[0] || '').trim() ||
    brandToken.charAt(0).toUpperCase() + brandToken.slice(1);

  return {
    url: finalUrl,
    hostname: parsedFinal.hostname.replace(/^www\./, ''),
    companyName: cleanCompanyName.slice(0, 48),
    logos: uniqueLogos,
  };
}
