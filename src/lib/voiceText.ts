/**
 * The text exactly as Mansoor's voice says it (no emoji, bullets or direction marks, single spaces, at most 400
 * characters). The recorder (scripts/make-voice.ts) and the page use this same function, so a recorded line is
 * found again by its text.
 */
const MARKS = /[⁦-⁩]/g;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;
const JOINERS = /️|‍/g;

export const speechText = (t: string) =>
  t
    .replace(MARKS, '')
    .replace(EMOJI, '')
    .replace(JOINERS, '')
    .replace(/[•*_#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);
