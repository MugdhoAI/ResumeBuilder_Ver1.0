import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createPdfFromJpeg } from "../src/lib/pdf-export.ts";

const jpeg = new Blob([Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])]);
const readPdf = async (blob) =>
  Buffer.from(await blob.arrayBuffer()).toString("latin1");

describe("createPdfFromJpeg", () => {
  it("writes a PDF whose xref offsets point at each object", async () => {
    const blob = await createPdfFromJpeg(jpeg, 1588, 2246);
    const pdf = await readPdf(blob);

    assert.equal(blob.type, "application/pdf");
    assert.ok(pdf.startsWith("%PDF-1.4\n"));
    assert.ok(pdf.endsWith("%%EOF"));
    assert.ok(!pdf.includes("/Annots"));

    const offsets = [...pdf.matchAll(/^(\d{10}) 00000 n /gm)].map((match) =>
      Number(match[1]),
    );
    assert.equal(offsets.length, 5);
    offsets.forEach((offset, index) => {
      assert.ok(pdf.startsWith(`${index + 1} 0 obj\n`, offset));
    });
  });

  it("adds one escaped link annotation per link", async () => {
    const pdf = await readPdf(
      await createPdfFromJpeg(jpeg, 1588, 2246, [
        { url: "https://example.com/a(b)", left: 0, top: 0, width: 10, height: 10 },
      ]),
    );

    assert.ok(pdf.includes("/Annots [6 0 R]"));
    assert.ok(pdf.includes("/URI (https://example.com/a\\(b\\))"));
  });
});
