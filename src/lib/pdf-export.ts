/**
 * Generates a valid PDF/1.4 binary stream programmatically.
 * Embeds the high-resolution JPEG image directly as an XObject stream (/DCTDecode)
 * and maps all document hyperlinks as clickable URI Annotations (/Annots).
 */
export const createPdfFromJpeg = async (
  jpegBlob: Blob,
  imageWidth: number,
  imageHeight: number,
  links: Array<{ url: string; left: number; top: number; width: number; height: number }> = [],
) => {
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pageWidth = 595.28; // Standard A4 width in PostScript points
  const pageHeight = 841.89; // Standard A4 height in PostScript points
  
  // Fit image to page bounds maintaining aspect ratio
  const scale = Math.min(pageWidth / imageWidth, pageHeight / imageHeight);
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  const offsetX = (pageWidth - drawWidth) / 2;
  const offsetY = (pageHeight - drawHeight) / 2;

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  // Appends textual string to the PDF builder buffer
  const pushText = (value: string) => {
    const bytes = encoder.encode(value);
    chunks.push(bytes);
    byteLength += bytes.length;
  };

  // Appends raw binary bytes (like image streams) to the PDF buffer
  const pushBytes = (value: Uint8Array) => {
    chunks.push(value);
    byteLength += value.length;
  };

  // Marks the beginning of a PDF object definition for the cross-reference table (xref)
  const startObject = (id: number) => {
    offsets[id] = byteLength;
    pushText(`${id} 0 obj\n`);
  };

  // 1. Write standard PDF header
  pushText("%PDF-1.4\n");

  // 2. Catalog object referencing the root pages collection
  startObject(1);
  pushText("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 3. Pages registry object holding the layout list
  startObject(2);
  pushText("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 4. Page structure descriptor linking content, resources, and optional hyperlinks
  startObject(3);
  let pageObj = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R`;
  if (links.length > 0) {
    const annotIds = links.map((_, i) => `${6 + i} 0 R`).join(" ");
    pageObj += ` /Annots [${annotIds}]`;
  }
  pageObj += " >>\nendobj\n";
  pushText(pageObj);

  // 5. Image metadata dictionary and binary stream embedding
  startObject(4);
  pushText(
    `<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushText("\nendstream\nendobj\n");

  // 6. Graphics command stream mapping coordinates to render the image properly
  const content = `q\n${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${offsetX.toFixed(2)} ${offsetY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(content);

  startObject(5);
  pushText(`<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText("endstream\nendobj\n");

  // 7. Write interactive Hyperlink Annotations mapping DOM bounding coordinates to the PDF layout
  links.forEach((link, i) => {
    startObject(6 + i);
    const domWidth = imageWidth / 2;
    const domHeight = imageHeight / 2;
    
    // Scale ratios translating DOM pixel space to PDF layout point space
    const scaleX = pageWidth / domWidth;
    const scaleY = pageHeight / domHeight;

    // PDF coordinate system originates from the bottom-left corner of standard pages
    const pdfLeft = link.left * scaleX;
    const pdfTop = (domHeight - (link.top + link.height)) * scaleY;
    const pdfRight = (link.left + link.width) * scaleX;
    const pdfBottom = (domHeight - link.top) * scaleY;

    // Escape any parenthesis inside the URI to prevent corrupting PDF syntax
    const safeUrl = link.url.replace(/[()]/g, "\\$&");

    pushText(
      `<< /Type /Annot /Subtype /Link /Rect [${pdfLeft.toFixed(2)} ${pdfTop.toFixed(2)} ${pdfRight.toFixed(2)} ${pdfBottom.toFixed(2)}] /Border [0 0 0] /A << /S /URI /URI (${safeUrl}) >> >>\nendobj\n`,
    );
  });

  // 8. Output cross-reference table (xref) for quick file index lookups
  const xrefOffset = byteLength;
  const totalObjects = 5 + links.length;
  pushText(`xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`);
  for (let index = 1; index <= totalObjects; index += 1) {
    pushText(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
  }

  // 9. Conclude PDF stream with file trailer structure
  pushText(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );

  return new Blob(chunks.map((chunk) => Uint8Array.from(chunk)), {
    type: "application/pdf",
  });
};
