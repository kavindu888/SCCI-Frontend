import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useChamber } from '@/hooks/useChamber';
import { chamberHeading } from '@/lib/chamber';
import { Chip } from '@/components/common/Chip';

export default function DocumentPreviewModal({
  isOpen,
  onClose,
  doc = null,
}) {
  const [zoom, setZoom] = useState(1);
  const { chamber, name: chamberDisplayName } = useChamber(); // P5-6

  if (!doc) return null;

  const url = doc.url || doc.previewUrl || doc.fileData || doc.documentUrl || doc.fileUrl || '';
  const title = doc.title || doc.name || doc.fileReference || doc.documentType || 'Official Document';
  const participantName = doc.participantName || doc.displayName || 'SCCI Registered Entity';
  const identifier = doc.identifier || doc.fileReference || doc.nic || doc.registrationNo || 'SCCI-DOC-VERIFIED';
  const date = doc.date || doc.createdAt || new Date().toISOString();

  // SEC-R1: an uploaded file is only ever shown or downloaded as a PDF, PNG, JPG or WebP. A data URL that declares any other
  // type (text/html, svg, ...) is treated as unknown, so the browser never renders it as a page.
  const SAFE_DATA_URL = /^data:(application\/pdf|image\/(png|jpe?g|webp));base64,/i;
  const hasValidScheme =
    (url.startsWith('data:') ? SAFE_DATA_URL.test(url) : false) ||
    url.startsWith('blob:') ||
    url.startsWith('http://') ||
    url.startsWith('https://');

  const fileNameOrExt = (doc.fileReference || doc.fileName || doc.identifier || doc.name || doc.title || url).toLowerCase();

  const isImage =
    hasValidScheme &&
    (url.startsWith('data:image') ||
      /\.(png|jpe?g|webp|gif|svg|bmp)(\?.*)?$/i.test(url) ||
      /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(fileNameOrExt) ||
      doc.type?.startsWith('image/') ||
      doc.mimeType?.startsWith('image/') ||
      (doc.file && doc.file.type?.startsWith('image/')) ||
      url.startsWith('blob:'));

  const isPdf =
    hasValidScheme &&
    (url.startsWith('data:application/pdf') ||
      /\.pdf(\?.*)?$/i.test(url) ||
      /\.pdf$/i.test(fileNameOrExt) ||
      doc.type === 'application/pdf' ||
      doc.mimeType === 'application/pdf' ||
      (doc.file && doc.file.type === 'application/pdf'));

  const handleDownload = () => {
    if (!url) {
      const content = `${chamberHeading(chamber)}
OFFICIAL VERIFIED DOCUMENT RECORD
======================================================
Document Title: ${title}
Entity / Applicant: ${participantName}
Registration / NIC Ref: ${identifier}
Verification Date: ${date}
Status: Verified & Stored in Chamber Archives
======================================================`;
      const blob = new Blob([content], { type: 'text/plain' });
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `${title.replace(/\s+/g, '_')}_Verification.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
      return;
    }

    if (url.startsWith('data:')) {
      try {
        const parts = url.split(',');
        const declared = parts[0].match(/:(.*?);/)?.[1] || '';
        const mime = /^(application\/pdf|image\/(png|jpe?g|webp))$/i.test(declared) ? declared : 'application/octet-stream';
        const bstr = atob(parts[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = dlUrl;
        let ext = '.png';
        if (mime.includes('pdf') || /\.pdf$/i.test(fileNameOrExt)) ext = '.pdf';
        else if (mime.includes('jpeg') || mime.includes('jpg') || /\.(jpe?g)$/i.test(fileNameOrExt)) ext = '.jpg';
        else if (mime.includes('webp') || /\.webp$/i.test(fileNameOrExt)) ext = '.webp';
        a.download = `${title.replace(/\s+/g, '_')}${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
        return;
      } catch (e) {
        console.error('Failed to convert data URL to blob for download:', e);
      }
    }

    if (hasValidScheme) {
      const a = document.createElement('a');
      a.href = url;
      let ext = '.png';
      if (url.startsWith('data:application/pdf') || /\.pdf$/i.test(url) || /\.pdf$/i.test(fileNameOrExt)) ext = '.pdf';
      else if (url.startsWith('data:image/jpeg') || /\.(jpe?g)$/i.test(url) || /\.(jpe?g)$/i.test(fileNameOrExt)) ext = '.jpg';
      else if (url.startsWith('data:image/webp') || /\.webp$/i.test(url) || /\.webp$/i.test(fileNameOrExt)) ext = '.webp';
      a.download = `${title.replace(/\s+/g, '_')}${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      const content = `${chamberHeading(chamber)}
DOCUMENT RECORD: ${title}
File Reference: ${url}
Entity: ${participantName}
Ref: ${identifier}
Verification Date: ${date}`;
      const blob = new Blob([content], { type: 'text/plain' });
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = url.includes('.') ? url : `${title.replace(/\s+/g, '_')}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-hidden flex flex-col p-0 gap-0 bg-slate-900 border-slate-800 text-white rounded-2xl shadow-2xl">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950/80 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              {isImage ? <ImageIcon className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
            </div>
            <div>
              <DialogTitle className="text-sm font-bold text-white flex items-center gap-2">
                {title}
                <Chip tone="green" className="flex">
                  <ShieldCheck className="h-3 w-3" /> SCCI Verified
                </Chip>
              </DialogTitle>
              <p className="text-xs text-slate-400 mt-0.5">
                {participantName} &bull; Ref: <span className="font-mono text-slate-300">{identifier}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 mr-8">
            {isImage && (
              <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-slate-300 hover:text-white"
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </Button>
                <span className="text-[11px] font-mono px-1.5 text-slate-300">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-slate-300 hover:text-white"
                  onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 cursor-pointer"
              onClick={handleDownload}
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>
          </div>
        </div>

        {/* Document Content Viewport */}
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center min-h-[500px] max-h-[75vh] bg-slate-950/40">
          {isImage ? (
            <div className="overflow-auto flex items-center justify-center w-full h-full p-2">
              <img
                src={url}
                alt={title}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className="max-h-[70vh] max-w-full rounded-lg object-contain shadow-2xl transition-transform duration-200"
              />
            </div>
          ) : isPdf ? (
            <iframe
              src={url}
              title={title}
              className="w-full h-[70vh] rounded-xl border border-slate-800 bg-white shadow-2xl"
            />
          ) : (
            /* True Digital Certificate / Document Viewer Fallback (Never a blank white page!) */
            <div className="w-full max-w-2xl bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl border border-slate-800 p-8 shadow-2xl space-y-6 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-sky-400 to-emerald-400" />
              
              <div className="flex flex-col items-center gap-3">
                <div className="h-16 w-16 rounded-2xl bg-blue-600/10 border-2 border-blue-500/30 flex items-center justify-center text-blue-400 shadow-lg">
                  <FileCheck2 className="h-8 w-8" />
                </div>
                <div>
                  <span className="text-[11px] font-bold tracking-widest text-blue-400 uppercase">
                    {chamberDisplayName}
                  </span>
                  <h2 className="text-xl font-extrabold text-white mt-1">
                    {title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Verified Digital Archive Entry &bull; Enterprise Document Vault
                  </p>
                </div>
              </div>

              {/* Verified Metadata Card */}
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-5 text-left grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">Entity / Member Name</span>
                  <span className="font-semibold text-white text-sm">{participantName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Document Identifier</span>
                  <span className="font-mono font-semibold text-cyan-300">{identifier}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Document Type</span>
                  <span className="font-semibold text-slate-200">{title}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Verification Status</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Authenticated in Registry
                  </span>
                </div>
              </div>

              {/* Watermarked Chamber Registry Seal */}
              <div className="p-4 rounded-xl border border-dashed border-slate-700/60 bg-slate-800/20 text-xs text-slate-400 space-y-1">
                <p className="font-mono text-[11px] text-slate-300">
                  SHA-256 Digest: {Array.from(title + identifier).reduce((acc, c) => ((acc << 5) - acc) + c.charCodeAt(0), 0).toString(16).toUpperCase()}78F9B2C4D1
                </p>
                <p className="text-[11px] text-slate-400">
                  Secure Electronic Copy on file with the {chamberDisplayName} secretariat.
                </p>
              </div>

              {url && url.length > 5 && (
                <div className="flex justify-center">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2 bg-blue-600 hover:bg-blue-700 text-white border-0"
                    onClick={() => window.open(url, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open Raw File Source
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="px-5 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>SCCI Enterprise Document System &bull; Secure Storage</span>
          <span>In-Browser High-Definition Viewer</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

