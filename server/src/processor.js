import sharp from 'sharp';
import { safeFetch, sanitizeSvg } from './security.js';

const MAX_LOGO_DIMENSION = 1200;

/**
 * Processes a raw logo candidate (external image URL, external SVG URL, or inline SVG)
 * into a high-quality, safe, ready-to-render data URL with preserved aspect ratio & transparency.
 */
export async function processLogoCandidate(candidate) {
  try {
    // 1. Inline SVG
    if (candidate.type === 'inline-svg' && candidate.svgMarkup) {
      const safeSvg = sanitizeSvg(
        candidate.svgMarkup,
        candidate.width || 200,
        candidate.height || 60
      );
      if (!safeSvg) return null;

      const base64 = Buffer.from(safeSvg, 'utf8').toString('base64');
      return {
        id: candidate.id,
        dataUrl: `data:image/svg+xml;base64,${base64}`,
        format: 'svg',
        sourceType: 'inline-svg',
        sourceUrl: candidate.sourceUrl || null,
        width: Math.round(candidate.width || 200),
        height: Math.round(candidate.height || 60),
        hasAlpha: true,
        alt: candidate.alt || '',
        score: candidate.score,
        detectionReason: candidate.reason,
        surfaceHint: candidate.surfaceHint || 'neutral',
      };
    }

    // 2. Data URI embedded directly in <img src="data:image/..."> or CSS background
    if (candidate.url && candidate.url.startsWith('data:image/')) {
      return await processDataUriCandidate(candidate);
    }

    // 3. External URL (PNG, JPG, WebP, SVG, AVIF, GIF)
    if (!candidate.url) return null;

    const { buffer, contentType, finalUrl } = await safeFetch(candidate.url, {
      timeoutMs: 10000,
      maxBytes: 5 * 1024 * 1024,
    });

    const looksLikeSvg =
      contentType.includes('image/svg') ||
      finalUrl.toLowerCase().split('?')[0].endsWith('.svg') ||
      buffer.subarray(0, 300).toString('utf8').trimStart().startsWith('<svg') ||
      buffer.subarray(0, 300).toString('utf8').includes('<svg');

    if (looksLikeSvg) {
      const safeSvg = sanitizeSvg(
        buffer.toString('utf8'),
        candidate.width || 200,
        candidate.height || 60
      );
      if (!safeSvg) return null;

      const base64 = Buffer.from(safeSvg, 'utf8').toString('base64');
      return {
        id: candidate.id,
        dataUrl: `data:image/svg+xml;base64,${base64}`,
        format: 'svg',
        sourceType: candidate.type === 'css-bg' ? 'css-bg-svg' : 'external-svg',
        sourceUrl: finalUrl,
        width: Math.round(candidate.width || 200),
        height: Math.round(candidate.height || 60),
        hasAlpha: true,
        alt: candidate.alt || '',
        score: candidate.score,
        detectionReason: candidate.reason,
        surfaceHint: candidate.surfaceHint || 'neutral',
      };
    }

    // Raster image processing with Sharp (preserves colors, transparency, aspect ratio)
    const image = sharp(buffer, { failOn: 'none' });
    const meta = await image.metadata();

    if (!meta.width || !meta.height) return null;

    // Reject tiny icons (< 24px) or huge full-page hero banners (> 2400px or overly tall photos)
    if (meta.width < 24 || meta.height < 16) return null;
    const aspect = meta.width / meta.height;
    if (aspect < 0.25 || aspect > 14) return null;

    let outputBuffer = buffer;
    let outputFormat = meta.format || 'png';
    let finalWidth = meta.width;
    let finalHeight = meta.height;

    const needsResize = meta.width > MAX_LOGO_DIMENSION || meta.height > MAX_LOGO_DIMENSION;
    const supportedBrowserFormat = ['png', 'jpeg', 'webp'].includes(outputFormat);

    if (needsResize || !supportedBrowserFormat) {
      const pipeline = sharp(buffer, { failOn: 'none' }).resize({
        width: MAX_LOGO_DIMENSION,
        height: MAX_LOGO_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true,
      });

      // Preserve transparency with PNG; keep JPEG only if opaque JPEG
      if (outputFormat === 'jpeg' && !meta.hasAlpha) {
        outputBuffer = await pipeline.jpeg({ quality: 92 }).toBuffer();
        outputFormat = 'jpeg';
      } else {
        outputBuffer = await pipeline.png({ compressionLevel: 6 }).toBuffer();
        outputFormat = 'png';
      }

      const resizedMeta = await sharp(outputBuffer).metadata();
      finalWidth = resizedMeta.width || finalWidth;
      finalHeight = resizedMeta.height || finalHeight;
    }

    const mime = outputFormat === 'jpeg' ? 'image/jpeg' : `image/${outputFormat}`;
    return {
      id: candidate.id,
      dataUrl: `data:${mime};base64,${outputBuffer.toString('base64')}`,
      format: outputFormat === 'jpeg' ? 'jpg' : outputFormat,
      sourceType: candidate.type,
      sourceUrl: finalUrl,
      width: finalWidth,
      height: finalHeight,
      hasAlpha: Boolean(meta.hasAlpha),
      alt: candidate.alt || '',
      score: candidate.score,
      detectionReason: candidate.reason,
      surfaceHint: candidate.surfaceHint || 'neutral',
    };
  } catch {
    return null;
  }
}

async function processDataUriCandidate(candidate) {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+)(;base64)?,(.*)$/s.exec(candidate.url);
  if (!match) return null;

  const mime = match[1].toLowerCase();
  const isBase64 = Boolean(match[2]);
  const payload = match[3];

  if (mime === 'image/svg+xml') {
    const rawSvg = isBase64
      ? Buffer.from(payload, 'base64').toString('utf8')
      : decodeURIComponent(payload);
    const safeSvg = sanitizeSvg(rawSvg, candidate.width || 200, candidate.height || 60);
    if (!safeSvg) return null;

    return {
      id: candidate.id,
      dataUrl: `data:image/svg+xml;base64,${Buffer.from(safeSvg, 'utf8').toString('base64')}`,
      format: 'svg',
      sourceType: 'data-svg',
      sourceUrl: null,
      width: Math.round(candidate.width || 200),
      height: Math.round(candidate.height || 60),
      hasAlpha: true,
      alt: candidate.alt || '',
      score: candidate.score,
      detectionReason: candidate.reason,
      surfaceHint: candidate.surfaceHint || 'neutral',
    };
  }

  if (!isBase64) return null;
  const buffer = Buffer.from(payload, 'base64');
  if (buffer.byteLength > 3 * 1024 * 1024) return null;

  const meta = await sharp(buffer, { failOn: 'none' }).metadata();
  if (!meta.width || !meta.height || meta.width < 24 || meta.height < 16) return null;

  const format = meta.format === 'jpeg' ? 'jpg' : (meta.format || 'png');
  return {
    id: candidate.id,
    dataUrl: candidate.url,
    format,
    sourceType: candidate.type,
    sourceUrl: null,
    width: meta.width,
    height: meta.height,
    hasAlpha: Boolean(meta.hasAlpha),
    alt: candidate.alt || '',
    score: candidate.score,
    detectionReason: candidate.reason,
    surfaceHint: candidate.surfaceHint || 'neutral',
  };
}
