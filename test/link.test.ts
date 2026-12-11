import { describe, expect, it } from 'vitest';
import { LINK_PARAM, parseLinkParam, renderSvg, sampleDrill, sourceToLinkParam, stringifySource } from '../src/index.js';

/* A diagram in a link: the fragment is untrusted input, like pasted text. */
const b64url = (text: string): string => Buffer.from(text, 'utf8').toString('base64url');

describe('sourceToLinkParam and parseLinkParam', () => {
  it('carries a source through a link and back, unchanged', () => {
    const source = { ...sampleDrill(), title: 'Dink – “soft” ✓' };
    const param = sourceToLinkParam(source);
    expect(param).toMatch(/^source=[A-Za-z0-9_-]+$/);
    const back = parseLinkParam('#' + param);
    expect(back?.ok).toBe(true);
    if (back?.ok) expect(stringifySource(back.source)).toBe(stringifySource(source));
  });

  it('gives the same text for the same source', () => {
    expect(sourceToLinkParam(sampleDrill())).toBe(sourceToLinkParam(sampleDrill()));
  });

  it('reads the parameter with a leading #, a leading ? or neither, and beside other parameters', () => {
    const param = sourceToLinkParam(sampleDrill());
    for (const text of ['#' + param, '?' + param, param, '#theme=dark&' + param]) {
      expect(parseLinkParam(text)?.ok).toBe(true);
    }
  });

  it('reads an exported SVG as well as JSON', () => {
    const r = parseLinkParam(`${LINK_PARAM}=${b64url(renderSvg(sampleDrill()))}`);
    expect(r?.ok).toBe(true);
  });

  it('returns null when the link has no source parameter', () => {
    expect(parseLinkParam('')).toBeNull();
    expect(parseLinkParam('#examples')).toBeNull();
    expect(parseLinkParam('#theme=dark')).toBeNull();
  });

  it('refuses a value that is not base64url, not UTF-8 or not a diagram', () => {
    const key = (text: string): string | undefined => {
      const r = parseLinkParam(text);
      return r && !r.ok ? r.errors[0]?.key : undefined;
    };
    expect(key('#source=***')).toBe('not_json');
    expect(key('#source=abcde')).toBe('not_json');
    expect(key(`#source=${Buffer.from([0xff, 0xfe]).toString('base64url')}`)).toBe('not_json');
    expect(key('#source=')).toBe('empty_input');
    expect(key(`#source=${b64url('{"format":"other"}')}`)).toBe('wrong_format');
    expect(key(`#source=${b64url('<svg/>')}`)).toBe('no_svg_source');
  });
});
