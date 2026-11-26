import React, { useRef } from 'react';
import {
  Globe,
  Loader2,
  Upload,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';

const ACCEPTED_MIME = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function sanitizeClientSvg(rawSvg) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) return null;

  const blockedTags = ['script', 'iframe', 'object', 'embed', 'foreignObject', 'link', 'meta'];
  blockedTags.forEach((tag) => {
    svg.querySelectorAll(tag).forEach((el) => el.remove());
  });

  svg.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on') || val.startsWith('javascript:') || val.startsWith('vbscript:')) {
        el.removeAttribute(attr.name);
      }
    }
  });

  if (!svg.getAttribute('xmlns')) {
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  return new XMLSerializer().serializeToString(svg);
}

export default function LogoExtractorBar({
  urlInput,
  setUrlInput,
  onExtract,
  loading,
  error,
  extractedMeta,
  logos,
  selectedLogoId,
  onSelectLogo,
  onUploadLogo,
  onReset,
}) {
  const fileInputRef = useRef(null);
  const activeLogo = logos.find((l) => l.id === selectedLogoId) || null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onExtract(urlInput);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ACCEPTED_MIME.includes(file.type)) {
      alert('Unsupported file format. Please upload PNG, JPG, WebP, or SVG.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      alert('File is too large. Maximum allowed size is 5 MB.');
      return;
    }

    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => {
        const safeSvg = sanitizeClientSvg(String(reader.result || ''));
        if (!safeSvg) {
          alert('Invalid SVG file.');
          return;
        }
        const dataUrl = `data:image/svg+xml;base64,${btoa(
          unescape(encodeURIComponent(safeSvg))
        )}`;
        onUploadLogo({
          id: `custom-${Date.now()}`,
          dataUrl,
          format: 'svg',
          sourceType: 'manual-upload',
          width: 240,
          height: 80,
          hasAlpha: true,
          alt: file.name,
          detectionReason: 'Manual upload',
        });
      };
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        onUploadLogo({
          id: `custom-${Date.now()}`,
          dataUrl,
          format: file.type.split('/')[1].replace('jpeg', 'jpg'),
          sourceType: 'manual-upload',
          width: img.naturalWidth,
          height: img.naturalHeight,
          hasAlpha: file.type !== 'image/jpeg',
          alt: file.name,
          detectionReason: 'Manual upload',
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white border border-sb-cardBorder shadow-sb-card">
      {/* Top Control Section */}
      <div className="p-4 border-b border-sb-divider">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <form onSubmit={handleSubmit} className="flex-1 max-w-3xl">
            <label
              htmlFor="website-url-input"
              className="block text-[12px] font-semibold text-sb-textDark mb-1.5"
            >
              Company Website URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Globe className="w-4 h-4 text-sb-textMuted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="website-url-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Enter company website (e.g., https://uffizio.com, https://stripe.com)"
                  disabled={loading}
                  className="w-full h-[34px] pl-8 pr-3 text-[12px] text-black bg-white border border-sb-inputBorder rounded-none focus:outline-none focus:border-sb-cobalt disabled:bg-sb-muted"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !urlInput.trim()}
                className="h-[34px] px-4 bg-sb-cobalt hover:bg-sb-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-[12px] font-semibold rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Extracting Logo...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate Preview
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-sb-textMuted mt-1.5">
              Renders the live site header &amp; navigation bar with Playwright + Cheerio. Favicons, browser tab icons, and social icons are strictly excluded.
            </p>
          </form>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="h-[34px] px-3 bg-white hover:bg-sb-muted text-sb-textDark border border-sb-inputBorder text-[12px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-sb-primary" />
              Upload Logo
            </button>
            {(logos.length > 0 || error || urlInput) && (
              <button
                type="button"
                onClick={onReset}
                disabled={loading}
                className="h-[34px] px-3 bg-white hover:bg-sb-muted text-sb-textSecondary border border-sb-inputBorder text-[12px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Loading Progress Banner */}
        {loading && (
          <div className="mt-3 p-3 bg-[#f0f4ff] border border-[#c7d6f7] flex items-center gap-2.5 text-[12px] text-sb-primary">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <div>
              <span className="font-semibold">Inspecting website header &amp; navigation bar...</span>{' '}
              <span className="text-sb-textSecondary">
                Rendering page in headless Chromium, locating company logo assets, and verifying image quality.
              </span>
            </div>
          </div>
        )}

        {/* Error Banner with Manual Upload Fallback */}
        {error && !loading && (
          <div className="mt-3 p-3 bg-[#fff5f5] border border-[#f5c2c2] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
            <div className="flex items-start gap-2 text-[#b42318]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Logo Extraction Failed</p>
                <p className="text-[#7a271a] mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-[30px] px-3 bg-sb-primary hover:bg-sb-hover text-white text-[12px] font-semibold rounded-[4px] inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Logo Manually
            </button>
          </div>
        )}
      </div>

      {/* Active Extracted Logo & Alternative Candidates Bar */}
      {activeLogo && !loading && (
        <div className="p-4 bg-[#fafbfc] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Active Logo Preview Box */}
            <div className="w-[180px] h-[64px] logo-checkerboard border border-sb-inputBorder p-2 flex items-center justify-center shrink-0">
              <img
                src={activeLogo.dataUrl}
                alt={activeLogo.alt || 'Extracted Company Logo'}
                className="max-w-full max-h-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sb-running shrink-0" />
                <span className="text-[13px] font-semibold text-sb-textDark truncate">
                  {extractedMeta?.companyName || 'Active Brand Logo'}
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-sb-tableHeader text-sb-textHeader rounded-[2px]">
                  {activeLogo.format}
                </span>
                {activeLogo.width > 0 && activeLogo.height > 0 && (
                  <span className="text-[11px] text-sb-textMuted">
                    {activeLogo.width} × {activeLogo.height}px
                  </span>
                )}
              </div>
              <p className="text-[11px] text-sb-textSecondary mt-1 truncate">
                Source:{' '}
                <span className="font-semibold">
                  {activeLogo.sourceType === 'manual-upload'
                    ? 'Manual Upload'
                    : extractedMeta?.hostname || activeLogo.sourceType}
                </span>
                {activeLogo.detectionReason ? ` · ${activeLogo.detectionReason}` : ''}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-semibold text-sb-cobalt hover:underline inline-flex items-center gap-1"
                >
                  <ImageIcon className="w-3 h-3" />
                  Replace / Upload Custom Logo
                </button>
              </div>
            </div>
          </div>

          {/* Alternative Detected Logos Selector */}
          {logos.length > 1 && (
            <div className="lg:border-l lg:border-sb-divider lg:pl-4">
              <p className="text-[11px] font-semibold text-sb-textSecondary mb-1.5">
                Detected Logos ({logos.length}) — click to switch:
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {logos.map((candidate, idx) => {
                  const isSelected = candidate.id === selectedLogoId;
                  return (
                    <button
                      key={candidate.id}
                      type="button"
                      onClick={() => onSelectLogo(candidate.id)}
                      title={`${candidate.format.toUpperCase()} (${candidate.width}×${candidate.height}) — ${candidate.detectionReason || ''}`}
                      className={`h-[44px] w-[88px] p-1.5 logo-checkerboard border transition-all flex items-center justify-center relative ${
                        isSelected
                          ? 'border-sb-cobalt ring-2 ring-sb-cobalt/30'
                          : 'border-sb-inputBorder hover:border-sb-primary opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={candidate.dataUrl}
                        alt={`Detected logo option ${idx + 1}`}
                        className="max-w-full max-h-full object-contain"
                      />
                      <span className="absolute bottom-0 right-0 px-1 text-[9px] font-bold uppercase bg-sb-rail/80 text-white leading-tight">
                        {candidate.format}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
