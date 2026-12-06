/**
 * textCleaner — 文本预处理工具
 *
 * 用于在朗读（TTS）和口语评测（ISE）前，移除/替换可能导致
 * 朗读引擎读出特殊符号（如 "underscore"）的字符。
 *
 * 原则：
 *   - 仅修改传给「读音/评测」引擎的文本字符串
 *   - 不修改 UI 界面上显示的文本
 */

/**
 * 清除文本中的特殊符号，确保朗读/评测引擎不会读出无用字符
 *
 * 处理规则：
 * 1. 下划线 _ → 替换为空格
 * 2. 连续空格 → 合并为单个空格
 * 3. 首尾空格 → 去除
 *
 * @param text 原始文本（可能是包含下划线等符号的英文）
 * @returns 清理后的文本（仅用于语音朗读或评测打分参考）
 */
export function cleanTextForSpeech(text: string): string {
  if (!text) return text;

  return text
    // 下划线替换为空格
    .replace(/_/g, ' ')
    // 连续空格合并为单个空格
    .replace(/\s+/g, ' ')
    // 首尾去空格
    .trim();
}

/** 物品英文名使用空格分词，避免 AI 返回的 snake_case 进入界面和词库。 */
export function sanitizeObjectLabel(text: unknown): string {
  if (typeof text !== 'string') return '';
  return text.replace(/[_＿]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * 清洗「例句/翻译」文本 —— 用于数据入库与 UI 展示的源头治理
 *
 * 与 cleanTextForSpeech 的区别：
 *   - 下划线直接删除（而不是替换为空格），避免出现 "I _like_ it" → "I  like  it" 的多余空格
 *   - 同时清理其它常见的填空/占位符号（* ~ ` 以及连续的点）
 *   - 合并多余空格、修正标点前的空格
 *
 * 目标：任何进入数据库 / 进入 UI 的例句，都不允许携带下划线等标记符号。
 *
 * @param text 原始文本（AI 返回、词库返回、本地例句库返回）
 * @returns 清洗后的纯文本
 */
export function sanitizeSentence(text: string): string {
  if (!text || typeof text !== 'string') return '';

  return text
    // 下划线（含连续下划线）直接删除
    .replace(/_+/g, '')
    // 其它填空/强调占位符号删除
    .replace(/[*~`]+/g, '')
    // 连续 3 个及以上的点（省略号占位）压缩为单个省略号
    .replace(/\.{3,}/g, '...')
    // 全角/半角空白统一为普通空格
    .replace(/[\u00A0\u3000]/g, ' ')
    // 连续空格合并
    .replace(/\s+/g, ' ')
    // 标点前多余空格
    .replace(/\s+([,.!?;:，。！？；：])/g, '$1')
    // 首尾去空格
    .trim();
}

/**
 * 批量清洗例句数组（e=英文，c=中文）
 * 任一条清洗后为空则丢弃该条，保证不写入脏数据
 */
export function sanitizePhrases<T extends { e: string; c: string }>(phrases: T[]): T[] {
  if (!Array.isArray(phrases)) return [];
  return phrases
    .map((p) => ({
      ...p,
      e: sanitizeSentence(p?.e),
      c: sanitizeSentence(p?.c),
    }))
    .filter((p) => p.e.length > 0 && p.c.length > 0);
}
