// Lightweight zero-dependency GIF89a animated GIF encoder with 6-6-6 / 3-3-2 palette & LZW compression.

class ByteWriter {
  public bytes: number[] = [];
  writeByte(b: number) {
    this.bytes.push(b & 0xff);
  }
  writeShort(s: number) {
    this.bytes.push(s & 0xff, (s >> 8) & 0xff);
  }
  writeASCII(str: string) {
    for (let i = 0; i < str.length; i++) {
      this.bytes.push(str.charCodeAt(i));
    }
  }
  writeBytes(arr: number[]) {
    for (let i = 0; i < arr.length; i++) {
      this.bytes.push(arr[i] & 0xff);
    }
  }
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = endCode + 1;
  const maxTable = 4096;

  let dict = new Map<number, number>();
  const output: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const emit = (code: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      output.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  const reset = () => {
    dict = new Map();
    codeSize = minCodeSize + 1;
    nextCode = endCode + 1;
  };

  emit(clearCode);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      emit(prefix);
      if (nextCode < maxTable) {
        dict.set(key, nextCode++);
        if (nextCode > 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
      } else {
        emit(clearCode);
        reset();
      }
      prefix = k;
    }
  }
  emit(prefix);
  emit(endCode);
  if (bitCount > 0) {
    output.push(bitBuffer & 0xff);
  }
  return output;
}

// Build a uniform 6x6x6 + 40 grayscale = 256-color palette for fast, artifact-clean liquid gradients
function buildGlobalPalette(): Uint8Array {
  const palette = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx * 3] = Math.round((r / 5) * 255);
        palette[idx * 3 + 1] = Math.round((g / 5) * 255);
        palette[idx * 3 + 2] = Math.round((b / 5) * 255);
        idx++;
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i / 39) * 255);
    palette[idx * 3] = v;
    palette[idx * 3 + 1] = v;
    palette[idx * 3 + 2] = v;
    idx++;
  }
  return palette;
}

function quantizeFrame(rgba: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];

    // Quantize to 6x6x6 cube with simple spatial dithering bias for smoother dark gradients
    const dither = (((i % width) ^ Math.floor(i / width)) & 1 ? 10 : -10);
    const rq = Math.max(0, Math.min(5, Math.round(((r + dither) / 255) * 5)));
    const gq = Math.max(0, Math.min(5, Math.round(((g + dither) / 255) * 5)));
    const bq = Math.max(0, Math.min(5, Math.round(((b + dither) / 255) * 5)));
    out[i] = rq * 36 + gq * 6 + bq;
  }
  return out;
}

export async function encodeAnimatedGif(
  captureFrame: () => HTMLCanvasElement,
  options?: {
    width?: number;
    height?: number;
    frames?: number;
    delayMs?: number;
    onProgress?: (ratio: number) => void;
  }
): Promise<Blob> {
  const frameCount = options?.frames ?? 18;
  const delayMs = options?.delayMs ?? 95;
  const delayCs = Math.max(2, Math.round(delayMs / 10));

  const first = captureFrame();
  const aspect = first.width / Math.max(1, first.height);
  const targetW = options?.width ?? 360;
  const targetH = options?.height ?? Math.max(120, Math.round(targetW / aspect));

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = targetW;
  tempCanvas.height = targetH;
  const ctx = tempCanvas.getContext('2d', { willReadFrequently: true })!;

  const writer = new ByteWriter();
  writer.writeASCII('GIF89a');
  writer.writeShort(targetW);
  writer.writeShort(targetH);
  // Global color table flag (1) + color res (7) + sort (0) + table size (7 => 256)
  writer.writeByte(0xf7);
  writer.writeByte(0); // bg color index
  writer.writeByte(0); // pixel aspect ratio

  const palette = buildGlobalPalette();
  for (let i = 0; i < palette.length; i++) {
    writer.writeByte(palette[i]);
  }

  // NETSCAPE2.0 looping extension
  writer.writeBytes([0x21, 0xff, 0x0b]);
  writer.writeASCII('NETSCAPE2.0');
  writer.writeBytes([0x03, 0x01, 0x00, 0x00, 0x00]);

  for (let f = 0; f < frameCount; f++) {
    const src = f === 0 ? first : captureFrame();
    ctx.drawImage(src, 0, 0, targetW, targetH);
    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const indices = quantizeFrame(imgData.data, targetW, targetH);

    // Graphic Control Extension
    writer.writeBytes([0x21, 0xf9, 0x04, 0x04]);
    writer.writeShort(delayCs);
    writer.writeBytes([0x00, 0x00]);

    // Image Descriptor
    writer.writeByte(0x2c);
    writer.writeShort(0);
    writer.writeShort(0);
    writer.writeShort(targetW);
    writer.writeShort(targetH);
    writer.writeByte(0);

    // Image Data
    const minCodeSize = 8;
    writer.writeByte(minCodeSize);
    const lzw = lzwEncode(indices, minCodeSize);
    for (let offset = 0; offset < lzw.length; offset += 255) {
      const chunk = lzw.slice(offset, offset + 255);
      writer.writeByte(chunk.length);
      writer.writeBytes(chunk);
    }
    writer.writeByte(0x00);

    options?.onProgress?.((f + 1) / frameCount);
    await new Promise((res) => setTimeout(res, Math.max(40, delayMs * 0.7)));
  }

  writer.writeByte(0x3b); // GIF trailer
  return new Blob([new Uint8Array(writer.bytes)], { type: 'image/gif' });
}
