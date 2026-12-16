/**
 * Rules for participant names, shared by the form and the API route.
 *
 * A name ends up in an email sent from our domain to an address the caller
 * chose, so it must not be able to carry a message or a link. Names are
 * limited to letters, digits, spaces and a little punctuation, and anything
 * shaped like a domain ("evil.com") is refused because mail clients turn
 * bare domains into links.
 *
 * Patterns are built with `new RegExp` because the TS target (ES2017)
 * rejects `\p{…}` in regex literals.
 */

export const MAX_NAME_LENGTH = 40;

export const NAME_RULE_MESSAGE =
  "Names can only contain letters, numbers, spaces and . ' - (max 40 characters, no links).";

// Control and format characters (incl. bidi overrides) plus line/paragraph separators.
const INVISIBLE = new RegExp("[\\p{Cc}\\p{Cf}\\u2028\\u2029]", "gu");
const ALLOWED = new RegExp("^[\\p{L}\\p{M}\\p{N} .'’-]+$", "u");
const HAS_LETTER = new RegExp("\\p{L}", "u");
// "word.word" with no space after the dot, e.g. evil.com, www.evil.io
const DOMAIN_LIKE = new RegExp("[\\p{L}\\p{N}]\\.\\p{L}{2,}", "u");

/** Normalises a raw name: drops invisible characters, collapses whitespace, trims. */
export function cleanName(raw: string): string {
  return raw.normalize("NFKC").replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

/** Expects a name that already went through cleanName. */
export function isValidName(name: string): boolean {
  return (
    name.length > 0 &&
    name.length <= MAX_NAME_LENGTH &&
    ALLOWED.test(name) &&
    HAS_LETTER.test(name) &&
    !DOMAIN_LIKE.test(name)
  );
}
