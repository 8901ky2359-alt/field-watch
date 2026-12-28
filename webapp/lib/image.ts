/** 長辺1600pxのJPEGに縮小する。撮影場所などの付加情報もここで消える。 */
export async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error('この写真は読み込めませんでした。JPEGかPNGでお試しください'); });
    const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, ng) => c.toBlob((b) => (b ? ok(b) : ng(new Error('写真を変換できませんでした'))), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}
export const photoUrl = (key: string) => `/api/image?key=${encodeURIComponent(key)}`;
