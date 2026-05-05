import { describe, expect, it } from "vitest";
import {
  classifyFile,
  isAcceptedMimeType,
  MAX_FILE_BYTES,
  validateFile,
} from "@/features/upload/lib/file-validation";

function makeFile(opts: { name?: string; type: string; size: number }): File {
  const blob = new Blob([new Uint8Array(opts.size)], { type: opts.type });
  return new File([blob], opts.name ?? "sample", { type: opts.type });
}

describe("isAcceptedMimeType", () => {
  it("accepts PDF, JPG, PNG, WEBP, HEIC, HEIF, CSV", () => {
    expect(isAcceptedMimeType("application/pdf")).toBe(true);
    expect(isAcceptedMimeType("image/png")).toBe(true);
    expect(isAcceptedMimeType("image/jpeg")).toBe(true);
    expect(isAcceptedMimeType("image/webp")).toBe(true);
    expect(isAcceptedMimeType("image/heic")).toBe(true);
    expect(isAcceptedMimeType("image/heif")).toBe(true);
    expect(isAcceptedMimeType("text/csv")).toBe(true);
  });

  it("rejects unsupported image types and everything else", () => {
    expect(isAcceptedMimeType("image/gif")).toBe(false);
    expect(isAcceptedMimeType("image/bmp")).toBe(false);
    expect(isAcceptedMimeType("image/tiff")).toBe(false);
    expect(isAcceptedMimeType("video/mp4")).toBe(false);
    expect(isAcceptedMimeType("application/octet-stream")).toBe(false);
    expect(isAcceptedMimeType("")).toBe(false);
  });
});

describe("classifyFile", () => {
  it("maps MIME types to source file types", () => {
    expect(classifyFile("application/pdf")).toBe("pdf");
    expect(classifyFile("image/png")).toBe("image");
    expect(classifyFile("image/jpeg")).toBe("image");
    expect(classifyFile("image/webp")).toBe("image");
    expect(classifyFile("image/heic")).toBe("image");
    expect(classifyFile("image/heif")).toBe("image");
    expect(classifyFile("text/csv")).toBe("csv");
    expect(classifyFile("video/mp4")).toBeNull();
    expect(classifyFile("image/gif")).toBeNull();
  });
});

describe("validateFile", () => {
  it("returns NO_FILE for null", () => {
    expect(validateFile(null)?.code).toBe("NO_FILE");
  });

  it("returns INVALID_FILE_TYPE for unsupported MIME", () => {
    const file = makeFile({ type: "image/gif", size: 1024 });
    const err = validateFile(file);
    expect(err?.code).toBe("INVALID_FILE_TYPE");
    expect(err?.status).toBe(415);
  });

  it("returns FILE_TOO_LARGE when over the limit", () => {
    const file = makeFile({ type: "application/pdf", size: MAX_FILE_BYTES + 1 });
    const err = validateFile(file);
    expect(err?.code).toBe("FILE_TOO_LARGE");
    expect(err?.status).toBe(413);
  });

  it("returns null for a well-formed PDF under the limit", () => {
    const file = makeFile({ type: "application/pdf", size: 50_000 });
    expect(validateFile(file)).toBeNull();
  });

  it("returns null for a CSV right at the limit", () => {
    const file = makeFile({ type: "text/csv", size: MAX_FILE_BYTES });
    expect(validateFile(file)).toBeNull();
  });

  it.each([
    "image/webp",
    "image/heic",
    "image/heif",
  ])("accepts %s under the limit", (mime) => {
    const file = makeFile({ type: mime, size: 200_000 });
    expect(validateFile(file)).toBeNull();
  });

  it("rejects unsupported image formats with INVALID_FILE_TYPE", () => {
    for (const mime of ["image/bmp", "image/tiff", "image/gif", "video/mp4"]) {
      const file = makeFile({ type: mime, size: 1024 });
      expect(validateFile(file)?.code).toBe("INVALID_FILE_TYPE");
    }
  });
});
