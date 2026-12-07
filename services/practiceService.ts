/**
 * practiceService — 口语练习服务（阶梯式：单词 → 例句）
 *
 * 每个单词分两个阶段：
 *   Stage 'word'    → 练习单词本身
 *   Stage 'sentence' → 练习唯一例句
 *
 * 评分策略：ISE 百分制总分用于正式发音成绩；IAT 只用于内容反馈。
 * 静音、解析失败和网络错误不生成发音成绩。
 *
 * 数据库同步：
 *   - wordScore  → masteryScore（单词掌握度）
 *   - sentenceScore → sentenceMastery（例句掌握度）
 *
 * 跨页面通信：
 *   - _pendingEvaluationScores: 模块级缓存，供 evaluation-summary 页面读取
 *   - savePendingScores(): practice.tsx 完成时调用，存储成绩数据
 *   - getPendingScores()/clearPendingScores(): evaluation-summary.tsx 读取/清除
 */
import { evaluateWithISE } from './iflytekService';
import { sanitizeSentence } from './textCleaner';
import { describeSpeechContent } from './speechContentAlignment';
import { getVocabulary, updateMastery, updateSentenceMastery, VocabEntry } from './vocabularyService';

export interface CardScore {
  id: string;
  word: string;
  wordScore: number;      // 单词阶段得分（真实反馈型）
  sentenceScore: number;  // 例句阶段得分（真实反馈型）
  /** v2 只记录可信 ISE 发音成绩。旧记录无标记，按旧口径展示。 */
  scoreVersion?: 2;
  wordStatus?: 'ise' | 'iat' | 'unattempted';
  sentenceStatus?: 'ise' | 'iat' | 'unattempted';
}

export interface PracticeSession {
  words: VocabEntry[];
  currentIndex: number;
  scores: CardScore[];
  completed: boolean;
}

export type TaskStage = 'word' | 'sentence';

// ====== 跨页面成绩传递缓存 ======
/** 模块级缓存，供 evaluation-summary 页面读取 */
let _pendingEvaluationScores: CardScore[] = [];

/**
 * 保存成绩数据（由 practice.tsx 在完成时调用）
 */
export function savePendingScores(scores: CardScore[]): void {
  _pendingEvaluationScores = [...scores];
}

/**
 * 获取待展示的成绩数据（由 evaluation-summary.tsx 在 mount 时调用）
 */
export function getPendingScores(): CardScore[] {
  return _pendingEvaluationScores;
}

/**
 * 清除待展示的成绩数据
 */
export function clearPendingScores(): void {
  _pendingEvaluationScores = [];
}

// ====== 跨页面预加载 Session 缓存（"再练一组"用） ======
/**
 * 供 evaluation-summary 的"再练一组"按钮使用：
 *   1. 在跳转前先调用 fetchNextPracticeSet() 预取新单词
 *   2. 将结果存入此缓存
 *   3. practice.tsx mount 时消费此缓存，避免重复请求
 */
let _pendingSession: PracticeSession | null = null;

/**
 * 预存下一组练习 session（由 evaluation-summary 调用）
 */
export function setPendingSession(session: PracticeSession): void {
  _pendingSession = session;
}

/**
 * 消费并清空预存的 session（由 practice.tsx initSession 调用）
 * 如果有预存 session，直接返回；否则返回 null（由调用方 fallback 到 fetchNextPracticeSet）
 */
export function consumePendingSession(): PracticeSession | null {
  const s = _pendingSession;
  _pendingSession = null;
  return s;
}

/**
 * Fisher-Yates 洗牌算法（无偏随机）
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * 获取当前练习的单词
 */
export function getCurrentWord(session: PracticeSession): VocabEntry | null {
  if (session.completed || session.currentIndex >= session.words.length) {
    return null;
  }
  return session.words[session.currentIndex];
}

/**
 * 跳过当前单词/例句
 * 不记录得分，直接移到下一个单词
 * 如果是单词阶段但当前单词的例句阶段尚未完成，直接将阶段还原为 word
 * 如果是最后一个单词且跳过，则结束本轮
 * @returns 更新后的 session
 */
export function skipCard(session: PracticeSession): PracticeSession {
  const nextIndex = session.currentIndex + 1;
  const completed = nextIndex >= session.words.length;

  // 如果当前单词还未有任何分数记录，仍用原 scores
  // 如果已有了 wordScore 但还没 sentenceScore，保留已得的 wordScore
  return {
    ...session,
    currentIndex: nextIndex,
    completed,
  };
}

/**
 * 获取当前单词的唯一例句（仅 phrases[0]）
 */
export function getCurrentSentence(session: PracticeSession): string {
  const word = getCurrentWord(session);
  if (word?.phrases && word.phrases.length > 0) {
    // 兜底清洗：历史数据可能残留下划线，展示/朗读/评测前统一去除
    return sanitizeSentence(word.phrases[0].e);
  }
  return '';
}

// ISE 总分是唯一的正式发音分。独立 IAT 文本仅用于内容反馈。
// 以下兼容导出保留旧调用签名，但不再混合文本相似度与发音成绩。
export function calculateRealWordScore(_transcribedText: string, _targetText: string, rawScore: number): number {
  return Math.round(Math.max(0, Math.min(100, rawScore)));
}

export function calculateRealSentenceScore(_transcribedText: string, _targetText: string, rawScore: number): number {
  return Math.round(Math.max(0, Math.min(100, rawScore)));
}

/** ISE 总分作为正式发音分；IAT 只比较独立听写的内容，不生成发音分。 */
export async function evaluateSpeech(
  audioUri: string,
  targetText: string,
  stage?: 'word' | 'sentence'
): Promise<{
  score: number;
  isEmpty: boolean;
  source: 'ise' | 'iat';
  valid: boolean;
  errorReason?: string;
  contentFeedback?: string;
  detail?: {
    rawScore: number;
    transcribedText: string;
    words?: Array<{ text: string; score: number; errorType?: string }>;
  };
}> {
  // 使用讯飞 ISE WebSocket API 进行语音评测（发音评分引擎）
  const result = await evaluateWithISE(audioUri, targetText, stage);

  const rawScore = result.score;
  const transcribedText = result.source === 'iat' ? (result.recognized || '').trim() : '';
  const words = result.detail?.words?.map(w => ({
    text: w.text,
    score: w.score,
    errorType: w.errorType,
  }));

  // 调试日志
  console.log(`[practiceService] [Raw Score]: ${rawScore}`);
  console.log(`[practiceService] [IsSilent]: ${result.isSilent}`);

  if (result.source === 'iat' && !transcribedText && result.errorReason) {
    throw new Error(`NO_RECOGNIZED_CONTENT: ${result.errorReason}`);
  }
  if (result.isSilent || (result.source === 'iat' && !transcribedText)) {
    return { score: 0, isEmpty: true, source: result.source, valid: false,
      errorReason: 'EMPTY_AUDIO', detail: { rawScore, transcribedText, words } };
  }

  if (!result.valid) throw new Error(result.errorReason || 'ASSESSMENT_INVALID');
  const contentFeedback = result.source === 'iat'
    ? describeSpeechContent(targetText, transcribedText) : undefined;

  return {
    score: result.source === 'ise' ? Math.round(rawScore) : 0,
    isEmpty: false,
    source: result.source,
    valid: result.source === 'ise',
    errorReason: result.errorReason,
    contentFeedback,
    detail: {
      rawScore,
      transcribedText,
      words,
    },
  };
}

/** 仅对连接中断与超时重试同一段录音；静音、解析及拒绝不自动重试。 */
export async function evaluateSpeechWithRetry(
  audioUri: string,
  targetText: string,
  stage?: 'word' | 'sentence',
  maxRetries: number = 1
): Promise<{
  score: number;
  detail?: {
    rawScore: number;
    transcribedText: string;
    words?: Array<{ text: string; score: number; errorType?: string }>;
  };
  retried: boolean;
  isEmpty: boolean;
  source: 'ise' | 'iat';
  valid: boolean;
  errorReason?: string;
  contentFeedback?: string;
}> {
  for (let attempt = 0; attempt <= Math.max(0, maxRetries); attempt++) {
    console.log(`[practiceService] 🔄 评测尝试 ${attempt + 1}/${maxRetries + 1}`);

    try {
      const result = await evaluateSpeech(audioUri, targetText, stage);
      // 有效的 ISE 0 分同样是正式结果；静音才要求重录。
      if (!result.isEmpty) {
        console.log(`[practiceService] ✅ 第 ${attempt + 1} 次评测成功: score=${result.score}`);
        return {
          ...result,
          retried: attempt > 0,
          isEmpty: false,
        };
      }

      // 静音和录音无效需要重新录制；重复提交同一文件无意义。
      return { ...result, retried: attempt > 0 };
    } catch (err: any) {
      console.error(`[practiceService] ❌ 第 ${attempt + 1} 次评测异常:`, err.message);

      // 只重试连接中断、超时等瞬时错误。解析、拒绝和空录音不重试。
      if (/超时|timeout|连接失败|WebSocket 意外关闭|network/i.test(err.message || '') && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }

      // 其他错误直接抛出
      throw err;
    }
  }

  throw new Error('ASSESSMENT_INVALID');
}

/**
 * 记录得分并处理阶段流转
 *
 * @param session 当前会话
 * @param stage 当前阶段 'word' | 'sentence'
 * @param score 得分
 * @returns { updatedSession, action }
 *   action: 'advance_to_sentence' | 'advance_to_next_card' | 'session_complete'
 */
export async function recordStageScore(
  session: PracticeSession,
  stage: TaskStage,
  score: number
): Promise<{
  updatedSession: PracticeSession;
  action: 'advance_to_sentence' | 'advance_to_next_card' | 'session_complete';
}> {
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    throw new Error('INVALID_ISE_SCORE');
  }
  const current = getCurrentWord(session);
  if (!current) {
    return { updatedSession: session, action: 'session_complete' };
  }

  // 查找或创建 CardScore
  let newScores = [...session.scores];
  let idx = newScores.findIndex((s) => s.id === current.id);

  if (idx === -1) {
    newScores.push({
      id: current.id,
      word: current.word,
      wordScore: 0,
      sentenceScore: 0,
      scoreVersion: 2,
      wordStatus: 'unattempted',
      sentenceStatus: 'unattempted',
    });
    idx = newScores.length - 1;
  }

  // 记录得分（无论分数多少，均正常通过，不强制重试）
  if (stage === 'word') {
    if (newScores[idx].wordStatus === 'ise') return { updatedSession: session, action: 'advance_to_sentence' };
    newScores[idx] = { ...newScores[idx], wordScore: score, wordStatus: 'ise', scoreVersion: 2 };

    // 写回数据库（单词掌握度）
    try {
      await updateMastery(current.id, score);
    } catch (err) {
      console.warn('[practiceService] updateMastery 失败:', err);
    }

    const updatedSession = { ...session, scores: newScores };
    return { updatedSession, action: 'advance_to_sentence' };
  }

  // stage === 'sentence'
  if (newScores[idx].sentenceStatus === 'ise') return { updatedSession: session, action: session.completed ? 'session_complete' : 'advance_to_next_card' };
  newScores[idx] = { ...newScores[idx], sentenceScore: score, sentenceStatus: 'ise', scoreVersion: 2 };

  // 写回数据库（例句掌握度）
  const sentenceText = getCurrentSentence(session);
  try {
    await updateSentenceMastery(current.id, score, sentenceText);
  } catch (err) {
    console.warn('[practiceService] updateSentenceMastery 失败:', err);
  }

  const nextIndex = session.currentIndex + 1;
  const completed = nextIndex >= session.words.length;
  const updatedSession = { ...session, scores: newScores, currentIndex: nextIndex, completed };

  if (completed) {
    return { updatedSession, action: 'session_complete' };
  }
  return { updatedSession, action: 'advance_to_next_card' };
}

/** IAT 仅确认完成内容识别，不写发音分、掌握分或高分统计。 */
export function recordContentOnlyStage(session: PracticeSession, stage: TaskStage): {
  updatedSession: PracticeSession;
  action: 'advance_to_sentence' | 'advance_to_next_card' | 'session_complete';
} {
  const current = getCurrentWord(session);
  if (!current) return { updatedSession: session, action: 'session_complete' };
  const scores = [...session.scores];
  let index = scores.findIndex(s => s.id === current.id);
  if (index < 0) {
    scores.push({ id: current.id, word: current.word, wordScore: 0, sentenceScore: 0,
      scoreVersion: 2, wordStatus: 'unattempted', sentenceStatus: 'unattempted' });
    index = scores.length - 1;
  }
  if (stage === 'word') {
    if (scores[index].wordStatus !== 'unattempted') return { updatedSession: session, action: 'advance_to_sentence' };
    scores[index] = { ...scores[index], wordStatus: 'iat' };
    return { updatedSession: { ...session, scores }, action: 'advance_to_sentence' };
  }
  if (scores[index].sentenceStatus !== 'unattempted') return { updatedSession: session, action: session.completed ? 'session_complete' : 'advance_to_next_card' };
  scores[index] = { ...scores[index], sentenceStatus: 'iat' };
  const currentIndex = session.currentIndex + 1;
  const completed = currentIndex >= session.words.length;
  return { updatedSession: { ...session, scores, currentIndex, completed },
    action: completed ? 'session_complete' : 'advance_to_next_card' };
}

/**
 * 生成评测评语（中文多级反馈）
 *
 * 5 个等级，覆盖 0-100 分。同时返回星级（1-5），
 * 用于在界面上替代裸分数展示，降低评分误差带来的负面感受。
 */
export function getScoreFeedback(score: number): {
  level: string;
  feedback: string;
  color: string;
  /** 星级 1-5，用于替代裸分数展示 */
  stars: number;
} {
  if (score >= 92) {
    return {
      level: '出色 🌟',
      feedback: '本次跟读评测得分很高，继续保持。',
      color: '#2ECC71',
      stars: 5,
    };
  }
  if (score >= 85) {
    return {
      level: '优秀 👍',
      feedback: '本次跟读评测表现不错，继续保持。',
      color: '#27AE60',
      stars: 4,
    };
  }
  if (score >= 75) {
    return {
      level: '良好 ✅',
      feedback: '再跟着示范音读一遍，留意每个词。',
      color: '#3498DB',
      stars: 3,
    };
  }
  if (score >= 60) {
    return {
      level: '不错 💪',
      feedback: '可以放慢速度，分段跟读。',
      color: '#F39C12',
      stars: 2,
    };
  }
  return {
    level: '再试一次 🔄',
    feedback: '这次得分较低，可以听示范后重读。',
    color: '#E67E22',
    stars: 1,
  };
}

/** 仅使用 ISE 明确提供的逐词错误标签，不从总分猜测音素、重音或语调。 */
export function getIseEvidenceFeedback(words?: Array<{ text: string; errorType?: string }>): string | null {
  const word = words?.find(w => ['miss', 'replace', 'extra', 'backtrack'].includes(w.errorType || ''));
  if (!word) return null;
  const name = word.text ? `“${word.text}”` : '这个词';
  switch (word.errorType) {
    case 'miss': return `${name}可能漏读了，请听示范后补读。`;
    case 'replace': return `${name}的读法与示范有差异，可以单独练习。`;
    case 'extra': return `${name}附近可能有增读，按原句顺序再读一遍。`;
    case 'backtrack': return `${name}附近有回读，试着连贯读完。`;
    default: return null;
  }
}

/**
 * 生成星级字符串（★☆），用于替代裸分数展示
 */
export function getScoreStars(score: number): string {
  const { stars } = getScoreFeedback(score);
  return '★'.repeat(stars) + '☆'.repeat(5 - stars);
}

/**
 * 整组“出色”：全部正式 ISE 阶段达到与单项最高星级一致的 92 分。
 */
export function isAllPerfect(scores: CardScore[], expectedCount = scores.length): boolean {
  if (scores.length === 0 || scores.length !== expectedCount) return false;
  return scores.every((s) => s.wordStatus === 'ise' && s.sentenceStatus === 'ise' && s.wordScore >= 92 && s.sentenceScore >= 92);
}

/**
 * 计算总平均分
 */
export function getAverageScore(scores: CardScore[]): number {
  const all = scores.flatMap(s => s.scoreVersion === 2
    ? [s.wordStatus === 'ise' ? s.wordScore : null, s.sentenceStatus === 'ise' ? s.sentenceScore : null]
    : [s.wordScore, s.sentenceScore]).filter((score): score is number => score !== null);
  return all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : 0;
}

export function getScoredStageCount(scores: CardScore[]): number {
  return scores.reduce((count, s) => count + (s.scoreVersion === 2
    ? Number(s.wordStatus === 'ise') + Number(s.sentenceStatus === 'ise') : 2), 0);
}

/** 高分奖励只看整组所有正式 ISE 阶段的均分；未评、IAT 均不凑分。 */
export function getPracticeRewardScore(scores: CardScore[]): number | null {
  return scores.length > 0 && scores.every(s => s.scoreVersion === 2 && s.wordStatus === 'ise' && s.sentenceStatus === 'ise')
    ? getAverageScore(scores) : null;
}

/**
 * fillSkippedScores — 为 session 中所有单词补全 CardScore 记录
 *
 * 跳过单词的数字字段仅用于旧调用兼容，状态明确标记为未尝试：
 *   - 成绩统计对象（Result Object）结构完整
 *   - evaluation-summary 页面不会因数据缺失而显示空状态
 *
 * @param session 当前练习会话（可能有跳过的单词缺少分数记录）
 * @returns 补全后的 CardScore 数组
 */
export function fillSkippedScores(session: PracticeSession): CardScore[] {
  const filled: CardScore[] = [];

  for (const word of session.words) {
    const existing = session.scores.find((s) => s.id === word.id);
    if (existing) {
      filled.push(existing);
    } else {
      // 跳过的单词 → 未尝试；占位数字不参与新版均分和奖励
      filled.push({
        id: word.id,
        word: word.word,
        wordScore: 0,
        sentenceScore: 0,
        scoreVersion: 2,
        wordStatus: 'unattempted',
        sentenceStatus: 'unattempted',
      });
    }
  }

  return filled;
}

/**
 * 初始化一次练习会话
 * 每组最多抽取 5 个单词，优先低分词
 */
export async function startPractice(): Promise<PracticeSession> {
  const all = await getVocabulary();

  if (all.length === 0) {
    return { words: [], currentIndex: 0, scores: [], completed: true };
  }

  const count = Math.min(all.length, 5);
  const shuffled = [...all].sort(() => Math.random() - 0.5);

  const needPractice = shuffled.filter(
    (w) => (w as any).masteryScore !== undefined && (w as any).masteryScore < 80
  );
  const rest = shuffled.filter((w) => !needPractice.includes(w));
  const selected = [...needPractice, ...rest].slice(0, count);

  return {
    words: selected,
    currentIndex: 0,
    scores: [],
    completed: false,
  };
}

/**
 * fetchNextPracticeSet — 智能抽取下一组练习单词
 */
export async function fetchNextPracticeSet(): Promise<PracticeSession> {
  const all = await getVocabulary();
  console.log('[practiceService] fetchNextPracticeSet -- getVocabulary returned ' + all.length + ' words');

  if (all.length === 0) {
    console.log('[practiceService] fetchNextPracticeSet -- no words, returning empty session');
    return { words: [], currentIndex: 0, scores: [], completed: true };
  }

  // 步骤 1：分离"从未评测"和"已评测"的单词
  const neverPracticed = all.filter(
    (w) => w.masteryScore === undefined
  );
  const everPracticed = all.filter(
    (w) => w.masteryScore !== undefined
  );

  // 步骤 2：按优先级选取
  if (neverPracticed.length > 0) {
    const shuffled = shuffleArray(neverPracticed);
    const selected = shuffled.slice(0, 5);

    console.log(
      `[practiceService] fetchNextPracticeSet — 选取 ${selected.length}/${neverPracticed.length} 个未评测单词`,
      selected.map((w) => `${w.word}(masteryScore=undefined)`).join(', ')
    );

    return {
      words: selected,
      currentIndex: 0,
      scores: [],
      completed: false,
    };
  }

  // 步骤 3：所有单词都已评测过 → 按 masteryScore 从低到高排序，取最低的 5 个
  const sortedByLowScore = [...everPracticed].sort(
    (a, b) => (a.masteryScore ?? 100) - (b.masteryScore ?? 100)
  );
  const selected = sortedByLowScore.slice(0, 5);

  console.log(
    `[practiceService] fetchNextPracticeSet — 从 ${everPracticed.length} 个已评测单词中选取分数最低的 ${selected.length} 个`,
    selected.map((w) => `${w.word}(${w.masteryScore})`).join(', ')
  );

  return {
    words: selected,
    currentIndex: 0,
    scores: [],
    completed: false,
  };
}
