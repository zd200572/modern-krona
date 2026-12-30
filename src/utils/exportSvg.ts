import type { PngBackground } from '../types/taxonomy';

const EXPORT_FONT_STACK = "'Inter', Arial, Helvetica, sans-serif";

/**
 * Clone an SVG node and inline all essential typography & presentation styles
 * so the exported SVG renders identically in Adobe Illustrator, Inkscape,
 * Affinity Designer, and browsers without depending on external CSS.
 */
function cloneAndInlineStyles(svgElement: SVGSVGElement, size = 960): SVGSVGElement {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(size));
  clone.setAttribute('height', String(size));

  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', '-450 -450 900 900');
  }

  // Embed clean font fallback rules inside <defs>
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  styleEl.textContent = `
    text, tspan {
      font-family: ${EXPORT_FONT_STACK};
    }
  `;
  defs.appendChild(styleEl);
  clone.insertBefore(defs, clone.firstChild);

  const origNodes = svgElement.querySelectorAll('path, circle, text, tspan, g');
  const cloneNodes = clone.querySelectorAll('path, circle, text, tspan, g');

  origNodes.forEach((origEl, index) => {
    const targetEl = cloneNodes[index] as SVGElement | undefined;
    if (!targetEl) return;

    const computed = window.getComputedStyle(origEl);
    const tag = origEl.tagName.toLowerCase();

    // Strip interactive-only CSS properties
    targetEl.style.removeProperty('cursor');
    targetEl.style.removeProperty('transition');
    targetEl.style.removeProperty('user-select');

    if (tag === 'path' || tag === 'circle') {
      if (computed.fill) targetEl.setAttribute('fill', computed.fill);
      if (computed.fillOpacity) targetEl.setAttribute('fill-opacity', computed.fillOpacity);
      if (computed.stroke && computed.stroke !== 'none') {
        targetEl.setAttribute('stroke', computed.stroke);
        targetEl.setAttribute('stroke-width', computed.strokeWidth || '1');
      }
      if (computed.opacity && computed.opacity !== '1') {
        targetEl.setAttribute('opacity', computed.opacity);
      }
    }

    if (tag === 'text' || tag === 'tspan') {
      targetEl.setAttribute('font-family', EXPORT_FONT_STACK);
      if (computed.fontSize) targetEl.setAttribute('font-size', computed.fontSize);
      if (computed.fontWeight) targetEl.setAttribute('font-weight', computed.fontWeight);
      if (computed.fontStyle && computed.fontStyle !== 'normal') {
        targetEl.setAttribute('font-style', computed.fontStyle);
      }
      if (computed.fill) targetEl.setAttribute('fill', computed.fill);
      if (computed.fillOpacity) targetEl.setAttribute('fill-opacity', computed.fillOpacity);
      if (computed.opacity && computed.opacity !== '1') {
        targetEl.setAttribute('opacity', computed.opacity);
      }
      if (computed.textAnchor) targetEl.setAttribute('text-anchor', computed.textAnchor);
      if (computed.dominantBaseline) {
        targetEl.setAttribute('dominant-baseline', computed.dominantBaseline);
      }
    }
  });

  return clone;
}

function sanitizeBaseName(baseName: string): string {
  return baseName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_') || 'modern_krona';
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function renderSvgToCanvas(
  svgElement: SVGSVGElement,
  background: PngBackground,
  scale = 3
): Promise<HTMLCanvasElement> {
  const baseSize = 960;
  const cloned = cloneAndInlineStyles(svgElement, baseSize);
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(cloned);

  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = baseSize * scale;
    canvas.height = baseSize * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to initialize 2D canvas context for export.');
    }

    if (background === 'white') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Build a standards-compliant PDF 1.4 binary wrapping a high-resolution JPEG image
 * on an 8x8 inch (576x576 pt) publication figure page with clean 24pt margins.
 */
function buildSingleImagePdf(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushText = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  const pageSizePt = 576; // 8 in x 8 in
  const marginPt = 24;
  const drawSizePt = pageSizePt - marginPt * 2;
  const contentStream = `q\n${drawSizePt} 0 0 ${drawSizePt} ${marginPt} ${marginPt} cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);

  // PDF Header + binary marker
  pushText('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const offsets: number[] = [0];

  // 1: Catalog
  offsets.push(byteLength);
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(byteLength);
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(byteLength);
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageSizePt} ${pageSizePt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode JPEG)
  offsets.push(byteLength);
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  // 5: Page Content Stream
  offsets.push(byteLength);
  pushText(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText('endstream\nendobj\n');

  // Cross-reference table
  const xrefOffset = byteLength;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushText(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const output = new Uint8Array(byteLength);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }

  return new Blob([output], { type: 'application/pdf' });
}

/**
 * Export the current Sunburst SVG with inlined styles & fonts for Adobe Illustrator / Inkscape.
 */
export function exportSvgFile(svgElement: SVGSVGElement, baseName = 'modern-krona'): void {
  const cloned = cloneAndInlineStyles(svgElement, 960);
  const serializer = new XMLSerializer();
  const svgString =
    '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' +
    serializer.serializeToString(cloned);

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${sanitizeBaseName(baseName)}_sunburst.svg`);
}

/**
 * Export a 3x high-resolution (300 DPI publication grade, 2880x2880) PNG
 * with either a crisp pure-white or transparent background.
 */
export async function exportPngFile(
  svgElement: SVGSVGElement,
  baseName = 'modern-krona',
  background: PngBackground = 'white',
  scale = 3
): Promise<void> {
  const canvas = await renderSvgToCanvas(svgElement, background, scale);

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas PNG encoding failed.'));
      },
      'image/png',
      1.0
    );
  });

  const bgSuffix = background === 'white' ? 'white' : 'transparent';
  triggerDownload(pngBlob, `${sanitizeBaseName(baseName)}_sunburst_3x_${bgSuffix}.png`);
}

/**
 * Export a publication-grade 300+ DPI PDF (8x8 in figure page, 2880x2880 embedded image)
 * completely client-side with zero external dependencies.
 */
export async function exportPdfFile(
  svgElement: SVGSVGElement,
  baseName = 'modern-krona',
  scale = 3
): Promise<void> {
  const canvas = await renderSvgToCanvas(svgElement, 'white', scale);

  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas JPEG encoding failed for PDF export.'));
      },
      'image/jpeg',
      0.96
    );
  });

  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pdfBlob = buildSingleImagePdf(jpegBytes, canvas.width, canvas.height);
  triggerDownload(pdfBlob, `${sanitizeBaseName(baseName)}_sunburst.pdf`);
}
