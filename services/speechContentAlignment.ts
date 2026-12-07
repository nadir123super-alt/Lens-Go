/** Content comparison for independent ASR text. Never use this as a pronunciation score. */
export type AlignmentEdit = { kind: 'match' | 'missing' | 'extra' | 'replace'; expected?: string; heard?: string };

const contractions: Record<string, string> = {
  "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is',
  "it's": 'it is', "we're": 'we are', "they're": 'they are', "don't": 'do not',
  "doesn't": 'does not', "can't": 'cannot', "won't": 'will not', "isn't": 'is not',
  "aren't": 'are not', "didn't": 'did not', "i've": 'i have', "we've": 'we have',
  "i'll": 'i will', "you'll": 'you will', "that's": 'that is', "there's": 'there is',
};

export function tokenizeSpeech(text: string): string[] {
  const words = text.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z]+(?:'[a-z]+)?|\d+/g) ?? [];
  return words.flatMap(word => (contractions[word] ?? word).split(' '));
}

export function alignSpeechContent(target: string, heard: string): {
  completeness: number;
  exact: boolean;
  edits: AlignmentEdit[];
} {
  const a = tokenizeSpeech(target);
  const b = tokenizeSpeech(heard);
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    dp[i][j] = Math.min(dp[i-1][j] + 1, dp[i][j-1] + 1, dp[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  }
  const edits: AlignmentEdit[] = [];
  let i = a.length, j = b.length;
  while (i || j) {
    if (i && j && a[i-1] === b[j-1] && dp[i][j] === dp[i-1][j-1]) {
      edits.push({ kind: 'match', expected: a[--i], heard: b[--j] });
    } else if (i && j && dp[i][j] === dp[i-1][j-1] + 1) {
      edits.push({ kind: 'replace', expected: a[--i], heard: b[--j] });
    } else if (i && dp[i][j] === dp[i-1][j] + 1) {
      edits.push({ kind: 'missing', expected: a[--i] });
    } else {
      edits.push({ kind: 'extra', heard: b[--j] });
    }
  }
  edits.reverse();
  return { completeness: a.length ? Math.round(100 * Math.max(0, 1 - dp[a.length][b.length] / Math.max(a.length, b.length))) : 0,
    exact: dp[a.length][b.length] === 0, edits };
}

/** ASR 内容比对只描述听写结果；不能据此推断发音、重音或语调。 */
export function describeSpeechContent(target: string, heard: string): string {
  const result = alignSpeechContent(target, heard);
  if (result.exact) return '识别内容与目标一致；本次没有发音成绩。';
  const first = result.edits.find(edit => edit.kind !== 'match');
  let issue = '请核对识别内容';
  if (first?.kind === 'missing') issue = `识别结果缺少“${first.expected}”`;
  if (first?.kind === 'replace') issue = `目标“${first.expected}”被识别为“${first.heard}”`;
  if (first?.kind === 'extra') issue = `识别结果多出“${first.heard}”`;
  return `识别内容完整度 ${result.completeness}%；${issue}。这可能受识别误差影响，本次没有发音成绩。`;
}
