import dns from 'node:dns/promises';
import net from 'node:net';
import * as cheerio from 'cheerio';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'broadcasthost',
  'metadata.google.internal',
  'metadata',
]);

const BLOCKED_SUFFIXES = [
  '.local',
  '.internal',
  '.localhost',
  '.home.arpa',
  '.localdomain',
];

function ipv4ToInt(ip) {
  return ip.split('.').reduce((acc, octet) => ((acc << 8) + Number(octet)) >>> 0, 0);
}

function isPrivateIPv4(ip) {
  const num = ipv4ToInt(ip);
  const ranges = [
    ['0.0.0.0', '0.255.255.255'],       // "This" network
    ['10.0.0.0', '10.255.255.255'],     // Private-Use (RFC 1918)
    ['100.64.0.0', '100.127.255.255'],  // Carrier-grade NAT (RFC 6598)
    ['127.0.0.0', '127.255.255.255'],   // Loopback
    ['169.254.0.0', '169.254.255.255'], // Link-local / Cloud metadata
    ['172.16.0.0', '172.31.255.255'],   // Private-Use (RFC 1918)
    ['192.0.0.0', '192.0.0.255'],       // IETF Protocol Assignments
    ['192.0.2.0', '192.0.2.255'],       // TEST-NET-1
    ['192.168.0.0', '192.168.255.255'], // Private-Use (RFC 1918)
    ['198.18.0.0', '198.19.255.255'],   // Benchmarking
    ['198.51.100.0', '198.51.100.255'], // TEST-NET-2
    ['203.0.113.0', '203.0.113.255'],   // TEST-NET-3
    ['224.0.0.0', '255.255.255.255'],   // Multicast & Reserved
  ];
  return ranges.some(([start, end]) => num >= ipv4ToInt(start) && num <= ipv4ToInt(end));
}

function isPrivateIPv6(ip) {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::' || normalized === '0:0:0:0:0:0:0:1') {
    return true;
  }
  // IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1)
  if (normalized.startsWith('::ffff:')) {
    const v4Part = normalized.slice(7);
    if (net.isIPv4(v4Part)) {
      return isPrivateIPv4(v4Part);
    }
  }
  // Unique local (fc00::/7 -> fc.. or fd..), Link-local (fe80::/10 -> fe8..feb), Multicast (ff00::/8)
  if (
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb') ||
    normalized.startsWith('ff')
  ) {
    return true;
  }
  return false;
}

export function isPrivateIp(ip) {
  const ipType = net.isIP(ip);
  if (ipType === 4) return isPrivateIPv4(ip);
  if (ipType === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * Validates and normalizes an external HTTP/HTTPS URL, blocking localhost,
 * private/internal hostnames, and private IP ranges via DNS resolution.
 */
export async function validateExternalUrl(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') {
    throw new SecurityError('Please enter a valid website URL.', 'INVALID_URL');
  }

  let trimmed = rawInput.trim();
  if (!trimmed) {
    throw new SecurityError('Please enter a valid website URL.', 'INVALID_URL');
  }

  // Allow users to type "uffizio.com" without scheme
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new SecurityError('The URL format is invalid. Example: https://uffizio.com', 'INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new SecurityError('Only HTTP and HTTPS URLs are allowed.', 'INVALID_PROTOCOL');
  }

  if (parsed.username || parsed.password) {
    throw new SecurityError('URLs containing credentials are not allowed.', 'INVALID_URL');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!hostname) {
    throw new SecurityError('URL must include a valid hostname.', 'INVALID_URL');
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    throw new SecurityError('Localhost and internal network addresses are blocked for security.', 'SSRF_BLOCKED');
  }

  // Direct IP check
  const bareHost = hostname.startsWith('[') && hostname.endsWith(']')
    ? hostname.slice(1, -1)
    : hostname;

  if (net.isIP(bareHost)) {
    if (isPrivateIp(bareHost)) {
      throw new SecurityError('Private or reserved IP addresses are blocked for security.', 'SSRF_BLOCKED');
    }
    return parsed.toString();
  }

  // Require at least one dot in public domain names
  if (!hostname.includes('.')) {
    throw new SecurityError('Please enter a full public domain name (e.g., https://example.com).', 'INVALID_URL');
  }

  // Resolve DNS to prevent DNS rebinding / private IP aliasing
  let addresses;
  try {
    addresses = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new SecurityError(`Could not resolve domain "${hostname}". Please verify the website URL.`, 'DNS_ERROR');
  }

  if (!addresses || addresses.length === 0) {
    throw new SecurityError(`Could not resolve domain "${hostname}".`, 'DNS_ERROR');
  }

  for (const record of addresses) {
    if (isPrivateIp(record.address)) {
      throw new SecurityError(
        `Access to "${hostname}" was blocked because it resolves to a private network address.`,
        'SSRF_BLOCKED'
      );
    }
  }

  return parsed.toString();
}

/**
 * Fetches an external resource safely, validating every redirect hop against SSRF.
 */
export async function safeFetch(url, { timeoutMs = 10000, maxRedirects = 5, maxBytes = 5 * 1024 * 1024 } = {}) {
  let currentUrl = await validateExternalUrl(url);

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response;
    try {
      response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        },
      });
    } finally {
      clearTimeout(timer);
    }

    // Handle 3xx redirects safely
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Redirect response missing Location header.');
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await validateExternalUrl(nextUrl);
      continue;
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${currentUrl}`);
    }

    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > maxBytes) {
      throw new Error('Asset exceeds maximum allowed size.');
    }

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > maxBytes) {
      throw new Error('Asset exceeds maximum allowed size.');
    }

    return {
      buffer: Buffer.from(arrayBuffer),
      contentType: (response.headers.get('content-type') || '').toLowerCase(),
      finalUrl: currentUrl,
    };
  }

  throw new Error('Too many redirects while fetching asset.');
}

const DISALLOWED_SVG_TAGS = [
  'script',
  'iframe',
  'object',
  'embed',
  'foreignObject',
  'foreignobject',
  'applet',
  'audio',
  'video',
  'canvas',
  'form',
  'input',
  'button',
  'link',
  'meta',
  'base',
];

/**
 * Strictly sanitizes SVG markup to prevent XSS / script execution / external resource loading
 * while preserving visual fidelity (paths, shapes, colors, gradients, viewBox).
 */
export function sanitizeSvg(rawSvg, fallbackWidth = 200, fallbackHeight = 60) {
  if (!rawSvg || typeof rawSvg !== 'string') return null;

  // Strip XML processing instructions / DOCTYPE / entity declarations (XXE prevention)
  const cleaned = rawSvg
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!ENTITY[^>]*>/gi, '')
    .replace(/<\?xml-stylesheet[^>]*\?>/gi, '')
    .trim();

  const $ = cheerio.load(cleaned, { xmlMode: true });
  const $svg = $('svg').first();
  if (!$svg.length) return null;

  // Remove dangerous elements
  for (const tag of DISALLOWED_SVG_TAGS) {
    $svg.find(tag).remove();
  }

  // Scrub dangerous attributes and CSS expressions from all elements
  $svg.find('*').addBack().each((_, el) => {
    const attribs = el.attribs || {};
    for (const [attrName, attrValue] of Object.entries(attribs)) {
      const lowerName = attrName.toLowerCase();
      const val = String(attrValue || '').trim();
      const lowerVal = val.toLowerCase();

      // Remove all event handlers (onload, onclick, onerror, etc.)
      if (lowerName.startsWith('on')) {
        $(el).removeAttr(attrName);
        continue;
      }

      // Block javascript:, vbscript:, or external href/xlink:href
      if (lowerName === 'href' || lowerName === 'xlink:href' || lowerName === 'src') {
        const isInternalFragment = val.startsWith('#');
        const isSafeImageData = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val);
        if (!isInternalFragment && !isSafeImageData) {
          $(el).removeAttr(attrName);
        }
        continue;
      }

      // Scrub dangerous CSS inside style attributes
      if (lowerName === 'style') {
        if (/javascript:|expression\s*\(|@import|url\s*\(\s*['"]?\s*https?:/i.test(lowerVal)) {
          $(el).removeAttr(attrName);
        }
        continue;
      }

      if (/javascript:|vbscript:/i.test(lowerVal)) {
        $(el).removeAttr(attrName);
      }
    }
  });

  // Also sanitize <style> blocks inside SVG
  $svg.find('style').each((_, el) => {
    const cssText = $(el).text() || '';
    if (/@import|javascript:|expression\s*\(|url\s*\(\s*['"]?\s*https?:/i.test(cssText)) {
      $(el).remove();
    }
  });

  // Ensure xmlns and viewBox are present for standalone rendering
  if (!$svg.attr('xmlns')) {
    $svg.attr('xmlns', 'http://www.w3.org/2000/svg');
  }

  if (!$svg.attr('viewBox')) {
    const w = parseFloat($svg.attr('width')) || Math.round(fallbackWidth) || 200;
    const h = parseFloat($svg.attr('height')) || Math.round(fallbackHeight) || 60;
    $svg.attr('viewBox', `0 0 ${w} ${h}`);
  }

  return $.xml($svg);
}

export class SecurityError extends Error {
  constructor(message, code = 'SECURITY_ERROR') {
    super(message);
    this.name = 'SecurityError';
    this.code = code;
    this.statusCode = 400;
  }
}
