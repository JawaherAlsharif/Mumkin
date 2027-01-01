// Browser side. An email copied from an Arabic page can carry invisible
// direction marks. Remove them before the email is saved.
const INVISIBLE = /[\u200B\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanEmails(body) {
  if (body.search(INVISIBLE) === -1) return body;
  try {
    return JSON.stringify(
      JSON.parse(body, (key, value) => {
        if (typeof value !== 'string') return value;
        const clean = value.replace(INVISIBLE, '').trim();
        return EMAIL.test(clean) ? clean : value;
      }),
    );
  } catch {
    return body;
  }
}
