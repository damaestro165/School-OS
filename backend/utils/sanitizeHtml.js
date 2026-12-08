const BLOCKED_TAG_BLOCKS = /<(script|style|iframe|object|embed|svg|math|form|textarea|select|button)\b[^>]*>[\s\S]*?<\/\1>/gi;
const BLOCKED_SINGLE_TAGS = /<\/?(script|style|iframe|object|embed|svg|math|form|input|textarea|select|button|base|meta|link)\b[^>]*>/gi;
const EVENT_HANDLER_ATTR = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_URI_ATTR = /\s+(href|src|xlink:href|formaction|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;

const isSafeUri = (rawValue = '') => {
  const normalized = String(rawValue).replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (!normalized) return true;
  if (normalized.startsWith('http://') || normalized.startsWith('https://') || normalized.startsWith('/') || normalized.startsWith('#') || normalized.startsWith('mailto:') || normalized.startsWith('tel:')) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=]+$/i.test(normalized)) {
    return true;
  }
  return false;
};

const sanitizeHtml = (html = '') => {
  if (typeof html !== 'string' || !html) return '';

  return html
    .replace(BLOCKED_TAG_BLOCKS, '')
    .replace(BLOCKED_SINGLE_TAGS, '')
    .replace(EVENT_HANDLER_ATTR, '')
    .replace(DANGEROUS_URI_ATTR, (match, attr, dQuoted, sQuoted, unquoted) => {
      const val = dQuoted ?? sQuoted ?? unquoted ?? '';
      return isSafeUri(val) ? match : ` ${attr}="#"`;
    });
};

module.exports = { sanitizeHtml };
