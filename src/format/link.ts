import { errorMessage } from './parse.js';
import { parseText, stringifySource } from './open.js';
import type { DrillSource, ParseResult } from './types.js';

/** The name of the link parameter that carries a diagram. */
export const LINK_PARAM = 'source';

const toBase64Url = (text: string): string => {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (value: string): string | null => {
  if (!/^[A-Za-z0-9_-]*$/.test(value) || value.length % 4 === 1) return null;
  try {
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
};

/**
 * A diagram as a link parameter: `source=` and the JSON source in base64url. Put it after the
 * `#` of a page address, where it stays in the browser and is not sent to the server.
 */
export function sourceToLinkParam(source: DrillSource): string {
  const compact = JSON.stringify(JSON.parse(stringifySource(source)));
  return `${LINK_PARAM}=${toBase64Url(compact)}`;
}

/**
 * Reads a diagram from a fragment or a query string, with or without its leading `#` or `?`.
 * Returns `null` when there is no `source` parameter, so a page can tell "no diagram in this
 * link" from "a diagram that does not open".
 */
export function parseLinkParam(fragment: string): ParseResult | null {
  const params = new URLSearchParams(fragment.replace(/^[#?]/, ''));
  const value = params.get(LINK_PARAM);
  if (value === null) return null;
  const text = fromBase64Url(value);
  if (text === null) return { ok: false, errors: [{ key: 'not_json', path: '', message: errorMessage('not_json') }] };
  return parseText(text);
}
