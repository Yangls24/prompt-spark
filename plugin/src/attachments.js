// No path or URL fetching: only content explicitly supplied by the active composer/user.
export const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024;
export function validateAttachments(value = []) {
  if (!Array.isArray(value) || value.length > 8) throw new Error('附件最多 8 个，请减少附件后重试。');
  let bytes = 0;
  return value.map(item => {
    if (!item || typeof item !== 'object' || typeof item.name !== 'string' || item.name.length > 200) throw new Error('附件信息无效。');
    const name = item.name || '未命名附件';
    if (item.type === 'image') {
      if (typeof item.dataUrl !== 'string' || !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(item.dataUrl)) throw new Error('图片附件格式无效，仅支持 PNG、JPEG、WebP、GIF。');
      const size = Math.ceil(item.dataUrl.split(',')[1].length * 3 / 4);
      if (size > 4 * 1024 * 1024) throw new Error('单张图片超过 4 MiB，请压缩后重试。');
      bytes += size;
      if (bytes > MAX_ATTACHMENT_BYTES) throw new Error('附件合计超过 12 MiB，请减少附件后重试。');
      return { name, type: 'image', dataUrl: item.dataUrl };
    }
    if (item.type === 'text') {
      if (typeof item.text !== 'string' || item.text.length > 60000) throw new Error('单个文本附件最多 60,000 字符。');
      bytes += new TextEncoder().encode(item.text).length;
      if (bytes > MAX_ATTACHMENT_BYTES) throw new Error('附件合计超过 12 MiB。');
      return { name, type: 'text', text: item.text };
    }
    if (item.type === 'unavailable' && typeof item.reason === 'string' && item.reason.length <= 400) return { name, type: 'unavailable', reason: item.reason };
    throw new Error('附件类型无效。');
  });
}
