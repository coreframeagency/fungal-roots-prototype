// JPEG checks and metadata removal. Photos may carry GPS and camera data in EXIF; a hidden
// location must stay hidden, so every upload is rewritten without any metadata segments.
export const MAX_PHOTO_BYTES = 700 * 1024;
export const MAX_SIDE = 4096;

export function cleanJpeg(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('Photos must be JPEG files.');
  const out = [buf.subarray(0, 2)];
  let i = 2, width = 0, height = 0, sawScan = false;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff) throw new Error('That photo file is damaged.');
    while (buf[i] === 0xff && i < buf.length) i++;           // fill bytes
    const m = buf[i++];
    if (m === 0xd9) { out.push(Buffer.from([0xff, 0xd9])); break; }
    if (m >= 0xd0 && m <= 0xd7 || m === 0x01) { out.push(Buffer.from([0xff, m])); continue; }
    if (i + 2 > buf.length) throw new Error('That photo file is damaged.');
    const len = buf.readUInt16BE(i);
    if (len < 2 || i + len > buf.length) throw new Error('That photo file is damaged.');
    const seg = buf.subarray(i - 2, i + len);                 // marker bytes + length + payload
    if ((m === 0xc0 || m === 0xc1 || m === 0xc2) && len >= 7) { height = buf.readUInt16BE(i + 3); width = buf.readUInt16BE(i + 5); }
    const keep = m === 0xe0 || !(m >= 0xe1 && m <= 0xef || m === 0xfe);   // keep JFIF, drop EXIF, XMP, ICC, IPTC and comments
    if (keep) out.push(seg);
    i += len;
    if (m === 0xda) { sawScan = true; out.push(buf.subarray(i)); i = buf.length; break; } // entropy-coded data to the end
  }
  if (!sawScan || !width || !height) throw new Error('That photo file is damaged.');
  if (width > MAX_SIDE || height > MAX_SIDE) throw new Error('That photo is too large. The app shrinks photos before sending.');
  return { data: Buffer.concat(out), width, height };
}
