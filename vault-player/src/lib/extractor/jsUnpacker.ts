/**
 * High-Speed Dean Edwards JavaScript Unpacker (eval(function(p,a,c,k,e,d)...))
 * Used to decrypt obfuscated video host HLS playlist links in < 10 milliseconds.
 */

export function unpackJS(packedCode: string): string {
  try {
    const evalRegex = /eval\(function\(p,a,c,k,e,r\)\{[\s\S]*?\}\('([\s\S]*?)',(\d+),(\d+),'([\s\S]*?)'\.split\('\|'\)/;
    const match = packedCode.match(evalRegex);

    if (!match) return packedCode;

    let [, p, aStr, cStr, kStr] = match;
    let a = parseInt(aStr, 10);
    let c = parseInt(cStr, 10);
    const k = kStr.split('|');

    const baseUnpack = (cc: number): string => {
      return (
        (cc < a ? '' : baseUnpack(Math.floor(cc / a))) +
        ((cc = cc % a) > 35 ? String.fromCharCode(cc + 29) : cc.toString(36))
      );
    };

    while (c--) {
      if (k[c]) {
        const keyword = baseUnpack(c);
        const regex = new RegExp('\\b' + keyword + '\\b', 'g');
        p = p.replace(regex, k[c]);
      }
    }

    return p;
  } catch (error) {
    console.error('Error unpacking JS code:', error);
    return packedCode;
  }
}

/**
 * Extracts raw .m3u8 or .mp4 video URL from unpacked JavaScript or HTML content
 */
export function extractMediaUrl(content: string): string | null {
  // Search for HLS .m3u8 URLs
  const m3u8Regex = /(https?:\/\/[^"'\s]+\.m3u8[^"'\s]*)/i;
  const m3u8Match = content.match(m3u8Regex);
  if (m3u8Match) return m3u8Match[1];

  // Search for direct MP4 URLs
  const mp4Regex = /(https?:\/\/[^"'\s]+\.mp4[^"'\s]*)/i;
  const mp4Match = content.match(mp4Regex);
  if (mp4Match) return mp4Match[1];

  return null;
}
