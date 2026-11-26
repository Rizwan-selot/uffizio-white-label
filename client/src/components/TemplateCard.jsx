import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Download, Maximize2, Loader2 } from 'lucide-react';

export default function TemplateCard({
  template,
  logo,
  companyName,
  onExpand,
}) {
  const captureRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  const TemplateComponent = template.component;

  const handleDownloadPng = async () => {
    if (!captureRef.current || downloading) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(captureRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const safeName = (companyName || 'whitelabel')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const link = document.createElement('a');
      link.download = `${safeName || 'brand'}-${template.id}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('PNG export failed:', err);
      alert('Could not export PNG for this template. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="bg-white border border-sb-cardBorder shadow-sb-card flex flex-col overflow-hidden">
      {/* Uffizio Card Header Bar */}
      <div className="h-[38px] px-3 bg-sb-tableHeader border-b border-[#ACACAC] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[12px] font-bold text-sb-textHeader truncate">
            {template.title}
          </span>
          <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-white border border-sb-inputBorder text-sb-textSecondary rounded-[2px] shrink-0">
            {template.category}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onExpand(template)}
            title="Inspect full-size preview"
            className="h-[24px] px-2 bg-white hover:bg-sb-muted border border-sb-inputBorder text-sb-textDark text-[11px] font-semibold rounded-[3px] inline-flex items-center gap-1 transition-colors"
          >
            <Maximize2 className="w-3 h-3 text-sb-primary" />
            Expand
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloading}
            title="Download branded preview as PNG"
            className="h-[24px] px-2.5 bg-sb-primary hover:bg-sb-hover disabled:opacity-60 text-white text-[11px] font-semibold rounded-[3px] inline-flex items-center gap-1 transition-colors"
          >
            {downloading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Download className="w-3 h-3" />
            )}
            PNG
          </button>
        </div>
      </div>

      {/* Template Preview Viewport */}
      <div className="p-3 bg-[#f7f8fa] flex-1 flex items-center justify-center">
        <div
          ref={captureRef}
          className="w-full overflow-hidden rounded-[4px] border border-sb-cellBorder bg-white shadow-sm"
        >
          <TemplateComponent logo={logo} companyName={companyName} />
        </div>
      </div>
    </div>
  );
}
