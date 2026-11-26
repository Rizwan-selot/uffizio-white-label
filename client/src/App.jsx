import React, { useState, useRef } from 'react';
import { toPng } from 'html-to-image';
import {
  LayoutGrid,
  Monitor,
  Smartphone,
  ShieldCheck,
  Bell,
  User,
  X,
  Download,
  Loader2,
} from 'lucide-react';
import LogoExtractorBar from './components/LogoExtractorBar.jsx';
import TemplateCard from './components/TemplateCard.jsx';
import LogoSlot from './components/LogoSlot.jsx';
import { TEMPLATE_REGISTRY } from './templates/registry.js';

export default function App() {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [extractedMeta, setExtractedMeta] = useState(null);
  const [logos, setLogos] = useState([]);
  const [selectedLogoId, setSelectedLogoId] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [expandedTemplate, setExpandedTemplate] = useState(null);
  const [modalDownloading, setModalDownloading] = useState(false);
  const modalCaptureRef = useRef(null);

  const activeLogo = logos.find((l) => l.id === selectedLogoId) || null;
  const companyName = extractedMeta?.companyName || '';

  const handleExtract = async (rawUrl) => {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) {
      setError('Please enter a valid website URL (e.g., https://uffizio.com).');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/extract-logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          data.error ||
            'Could not automatically extract a logo from this website. Please upload a logo manually.'
        );
        return;
      }

      if (!data.logos || data.logos.length === 0) {
        setError(
          'No company logo was found in the website header or navigation bar. Please upload a logo manually.'
        );
        return;
      }

      setExtractedMeta({
        url: data.url,
        hostname: data.hostname,
        companyName: data.companyName,
      });
      setLogos(data.logos);
      setSelectedLogoId(data.logos[0].id);
    } catch {
      setError(
        'Unable to reach the logo extraction backend. Ensure the Express server is running on port 4000, or upload a logo manually.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUploadLogo = (customLogo) => {
    setError('');
    setLogos((prev) => [customLogo, ...prev]);
    setSelectedLogoId(customLogo.id);
    if (!extractedMeta) {
      setExtractedMeta({
        url: '',
        hostname: 'Manual Upload',
        companyName: customLogo.alt?.replace(/\.[^.]+$/, '') || 'Custom Brand',
      });
    }
  };

  const handleReset = () => {
    setUrlInput('');
    setError('');
    setExtractedMeta(null);
    setLogos([]);
    setSelectedLogoId(null);
    setCategoryFilter('All');
  };

  const handleModalDownload = async () => {
    if (!modalCaptureRef.current || !expandedTemplate || modalDownloading) return;
    setModalDownloading(true);
    try {
      const dataUrl = await toPng(modalCaptureRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const safeName = (companyName || 'whitelabel')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const link = document.createElement('a');
      link.download = `${safeName || 'brand'}-${expandedTemplate.id}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Modal PNG export failed:', err);
    } finally {
      setModalDownloading(false);
    }
  };

  const filteredTemplates =
    categoryFilter === 'All'
      ? TEMPLATE_REGISTRY
      : TEMPLATE_REGISTRY.filter((t) => {
          if (categoryFilter === 'Web') return t.category === 'Web' || t.category === 'Web App';
          return t.category === categoryFilter;
        });

  const ExpandedComponent = expandedTemplate?.component || null;

  return (
    <div className="min-h-screen flex bg-sb-canvas text-sb-textDark font-sans">
      {/* Uffizio Fixed Left Navigation Rail (90px, #07163d) */}
      <aside className="hidden md:flex w-[90px] bg-sb-rail text-white flex-col items-center py-3 shrink-0 sticky top-0 h-screen">
        <LogoSlot
          logo={activeLogo}
          surface="circle-dark"
          className="w-[68px] h-[68px] mb-3"
        />

        {/* Account Utility Icons */}
        <div className="flex items-center gap-3 mb-4 text-white/85">
          <User className="w-4 h-4" />
          <div className="relative">
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-sb-stop absolute -top-0.5 -right-0.5" />
          </div>
        </div>

        {/* Navigation Filter Items */}
        <nav className="w-full flex flex-col">
          {[
            { id: 'All', label: 'All Screens', icon: LayoutGrid },
            { id: 'Web', label: 'Web', icon: Monitor },
            { id: 'Mobile', label: 'Mobile', icon: Smartphone },
            { id: 'Auth', label: 'Login', icon: ShieldCheck },
          ].map(({ id, label, icon: Icon }) => {
            const active = categoryFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCategoryFilter(id)}
                className={`w-full h-[76px] flex flex-col items-center justify-center gap-1.5 text-[12px] font-medium transition-colors ${
                  active ? 'bg-sb-cobalt text-white' : 'text-white/85 hover:bg-sb-cobalt/70'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Wrapper — Uffizio 10px 4-Side Outer Spacing (#eceef2) */}
      <div className="flex-1 min-w-0 p-[10px] flex flex-col">
        <div className="bg-white border border-sb-cardBorder shadow-sb-card flex-1 flex flex-col overflow-hidden">
          {/* Uffizio Top Header Bar (40px, #234292) */}
          <header className="h-[40px] bg-sb-primary px-4 flex items-center justify-between text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-[15px] font-semibold tracking-tight text-white truncate">
                Dynamic White-Label Preview Generator
              </h1>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold uppercase bg-white/15 rounded-[2px]">
                {TEMPLATE_REGISTRY.length} Ready-Made Templates
              </span>
            </div>
            <div className="text-[11px] text-white/85 hidden sm:block">
              {activeLogo
                ? `Active Brand: ${companyName || 'Custom Logo'}`
                : 'Enter a website URL or upload a logo to brand all templates'}
            </div>
          </header>

          {/* Single-Page Workspace Body */}
          <main className="p-4 space-y-4 bg-sb-canvas flex-1">
            {/* 1. URL Input, Loading, Error & Extracted Logo Controls */}
            <LogoExtractorBar
              urlInput={urlInput}
              setUrlInput={setUrlInput}
              onExtract={handleExtract}
              loading={loading}
              error={error}
              extractedMeta={extractedMeta}
              logos={logos}
              selectedLogoId={selectedLogoId}
              onSelectLogo={setSelectedLogoId}
              onUploadLogo={handleUploadLogo}
              onReset={handleReset}
            />

            {/* Mobile Filter Bar (visible on < md screens) */}
            <div className="flex md:hidden items-center gap-1.5 flex-wrap">
              {['All', 'Web', 'Mobile', 'Auth'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`h-[28px] px-3 text-[11px] font-semibold rounded-[4px] border ${
                    categoryFilter === cat
                      ? 'bg-sb-cobalt text-white border-sb-cobalt'
                      : 'bg-white text-sb-textSecondary border-sb-inputBorder'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* 2. White-Label Product Templates Grid */}
            <section aria-label="White-Label Product Templates">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[14px] font-semibold text-sb-textHeader">
                  White-Label Product Previews ({filteredTemplates.length})
                </h2>
                <span className="text-[11px] text-sb-textMuted">
                  Only the designated branding logo is replaced · Click PNG on any card to export
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {filteredTemplates.map((template) => (
                  <div key={template.id} className={template.spanClass}>
                    <TemplateCard
                      template={template}
                      logo={activeLogo}
                      companyName={companyName}
                      onExpand={setExpandedTemplate}
                    />
                  </div>
                ))}
              </div>
            </section>
          </main>
        </div>
      </div>

      {/* Full-Size Preview Modal */}
      {expandedTemplate && ExpandedComponent && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setExpandedTemplate(null)}
        >
          <div
            className="bg-white border border-sb-cardBorder shadow-sb-popup w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header (#234192) */}
            <div className="h-[40px] bg-sb-modal px-4 flex items-center justify-between text-white shrink-0">
              <span className="text-[14px] font-semibold">
                {expandedTemplate.title} — White-Label Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleModalDownload}
                  disabled={modalDownloading}
                  className="h-[26px] px-3 bg-sb-headerBtn hover:bg-sb-cobalt text-white text-[11px] font-semibold rounded-[3px] inline-flex items-center gap-1.5"
                >
                  {modalDownloading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Download PNG
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedTemplate(null)}
                  className="p-1 hover:bg-white/15 rounded-[3px]"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 bg-sb-canvas overflow-auto">
              <div
                ref={modalCaptureRef}
                className="bg-white border border-sb-cellBorder rounded-[4px] overflow-hidden"
              >
                <ExpandedComponent logo={activeLogo} companyName={companyName} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
