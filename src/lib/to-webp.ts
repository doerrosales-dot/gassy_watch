import sharp from "sharp";

export async function convertBufferToWebp(input: Buffer): Promise<Buffer> {
  return sharp(input, { animated: false })
    .rotate() // honor EXIF orientation without changing intended framing
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}
