/** Offline dictionary metadata used to enrich saved words without changing their meaning. */
export interface WordMetadataSource {
  translation: string;
  definition: string;
}

const POS_PATTERN = /^(modal|prep|pron|conj|adv|adj|aux|det|art|num|int|vi|vt|ad|n|v|a|s)\.\s*/i;
const normalizePos = (pos: string) => ['s', 'ad', 'a'].includes(pos) ? 'adj' : pos;
const newlines = (value: string) => value.replace(/\\n+/g, '\n');
const cleanMeaning = (value: string) => value.replace(/\[[^\]]*\]/g, '').replace(/[（(][^）)]*[）)]/g, '').replace(/[\s。.!！?？:：]/g, '').trim();

/** Preserve the dictionary's transcription; only add the conventional enclosing slashes. */
export function formatWordPhonetic(value: string): string {
  const text = value.trim();
  if (!text || /^(?:null|undefined|n\/a|[-—])$/i.test(text)) return '';
  if ((text.startsWith('/') && text.endsWith('/')) || (text.startsWith('[') && text.endsWith(']'))) return text;
  return `/${text}/`;
}

/**
 * Prefer the part of speech whose Chinese meaning matches the saved translation.
 * With no meaning match, only use a single unambiguous dictionary part of speech.
 * Keep genuinely ambiguous or missing entries unlabelled instead of defaulting to noun.
 */
export function findWordPartOfSpeech(meaning: string, source: WordMetadataSource): string | null {
  const meanings = newlines(meaning).split(/[,，;；\n]/).map(cleanMeaning).filter(Boolean);
  const entries: { pos: string; meanings: string[] }[] = [];
  for (const line of newlines(source.translation).split('\n')) {
    const match = line.trim().match(POS_PATTERN);
    if (match) {
      entries.push({
        pos: normalizePos(match[1].toLowerCase()),
        meanings: line.trim().replace(POS_PATTERN, '').split(/[,，;；]/).map(cleanMeaning).filter(Boolean),
      });
    }
  }
  const matched = new Set(entries.filter(entry => entry.meanings.some(candidate => meanings.some(saved =>
    saved === candidate || (Math.min(saved.length, candidate.length) >= 2 && (saved.includes(candidate) || candidate.includes(saved)))
  ))).map(entry => entry.pos));
  if (matched.size === 1) return [...matched][0];
  if (matched.size > 1) return null;

  const all = new Set(entries.map(entry => entry.pos));
  // Some dictionary rows, such as laptop, only mark the English definition.
  if (!all.size) for (const line of newlines(source.definition).split('\n')) {
    const match = line.trim().match(POS_PATTERN);
    if (match) all.add(normalizePos(match[1].toLowerCase()));
  }
  return all.size === 1 ? [...all][0] : null;
}
