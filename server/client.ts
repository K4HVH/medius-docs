// A client's address as the rate limits count it. One home network gets a whole IPv6 /64, so a /64 counts as
// one client.
export const clientOf = (ip: string): string => {
  const a = ip.split('%')[0].toLowerCase();
  if (!a.includes(':')) return a;
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(a);
  if (v4) return v4[1];
  const [head, tail] = a.split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
};

const hostname = (h: string | null | undefined): string | undefined => {
  if (!h) return undefined;
  try {
    return new URL(`http://${h.split(',')[0].trim()}`).hostname;
  } catch {
    return undefined;
  }
};

// A browser on another site could post here too. A proxy in front may rewrite Host, so the forwarded host
// counts as well, and so does Sec-Fetch-Site: same-origin.
export const sameSite = (req: Request): boolean => {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  if (req.headers.get('sec-fetch-site') === 'same-origin') return true;
  let host: string;
  try {
    host = new URL(origin).hostname;
  } catch {
    return false;
  }
  return [req.headers.get('x-forwarded-host'), req.headers.get('host'), new URL(req.url).host].some((h) => hostname(h) === host);
};
