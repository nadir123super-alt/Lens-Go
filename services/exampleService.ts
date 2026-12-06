/**
 * exampleService — 本地例句库查询服务（SQLite + expo-file-system）
 *
 * 数据来源：Tatoeba 开源例句库（英中对照），由 scripts/build_examples.py 生成 assets/examples.db
 *
 * 策略（与 dictionaryService 一致）：
 *   1. app 启动时把 assets/examples.db 复制到文档目录
 *   2. 使用 expo-sqlite 打开文档目录中的数据库
 *   3. 按单词查询例句（毫秒级）
 *
 * 用途：
 *   在「共享词库(shared_word_bank) 未命中」与「AI 生成」之间增加一层本地字典查询，
 *   优先返回 Tatoeba 已有的标准例句，避免每次都调用 AI，降低延迟。
 *
 *   查询顺序（拍照识别模块）：
 *     shared_word_bank → 本地例句库（本服务）→ AI 生成
 */
import { copyAsync, documentDirectory, downloadAsync, getInfoAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';

export interface ExampleResult {
  en: string;
  cn: string;
}

// ── SQLite 单例 ──
let _db: import('expo-sqlite').SQLiteDatabase | null = null;
let _dbReady = false;
let _dbInitPromise: Promise<void> | null = null;

const DB_FILENAME = 'examples.db';
const DB_DEST_DIR = documentDirectory;

/**
 * 将 bundled asset 中的 examples.db 复制到文档目录
 */
async function copyDatabaseFromAsset(): Promise<string> {
  const destUri = DB_DEST_DIR + DB_FILENAME;
  console.log('[examples] 目标路径:', destUri);

  // 1. 如果已存在且大小 > 0，跳过
  const destInfo = await getInfoAsync(destUri);
  if (destInfo.exists && (destInfo as any).size > 0) {
    console.log('[examples] 数据库已存在，跳过复制。大小:', (destInfo as any).size, 'bytes');
    return destUri;
  }

  // 2. 获取 asset URI
  const Asset = require('expo-asset').Asset;
  const asset = Asset.fromModule(require('@/assets/examples.db'));
  await asset.downloadAsync();
  const assetUri: string = asset.localUri ?? asset.uri;
  console.log('[examples] Asset URI:', assetUri);

  if (!assetUri) {
    throw new Error('无法获取 examples.db 的 asset URI');
  }

  // 3. 根据源协议选择传输方式
  if (assetUri.startsWith('file://')) {
    await copyAsync({ from: assetUri, to: destUri });
    console.log('[examples] ✅ copyAsync 完成');
  } else {
    const result = await downloadAsync(assetUri, destUri);
    console.log('[examples] ✅ downloadAsync 完成, status:', result.status);
  }
  return destUri;
}

/**
 * 初始化例句库（幂等）
 */
export async function initExamples(): Promise<void> {
  if (Platform.OS === 'web') { _dbReady = true; return; }
  if (_dbReady) return;
  if (_dbInitPromise) return _dbInitPromise;

  _dbInitPromise = (async () => {
    try {
      const dbPath = await copyDatabaseFromAsset();
      console.log('[examples] 打开数据库:', dbPath);
      const SQLite = require('expo-sqlite');
      _db = await SQLite.openDatabaseAsync(dbPath);
      await _db!.getFirstAsync('SELECT 1 FROM examples LIMIT 1');
      console.log('[examples] ✅ 本地例句库就绪');
      _dbReady = true;
    } catch (err) {
      console.error('[examples] ❌ SQLite 加载失败:', err);
      // Failed asset copy/open can be transient after startup or an OTA download.
      // Let the next lookup retry instead of permanently disabling local examples.
      _dbReady = false;
    }
  })();

  try {
    await _dbInitPromise;
  } finally {
    if (!_dbReady) _dbInitPromise = null;
  }
}

/**
 * 按单词查询本地例句库
 *
 * @param word  英文单词（大小写不敏感）
 * @param limit 最多返回条数（默认 2）
 * @returns 例句数组（{en, cn}）；未命中或出错返回空数组
 */
export async function findExamples(word: string, limit: number = 2): Promise<ExampleResult[]> {
  if (!word) return [];
  const normalized = word.toLowerCase().trim();
  if (!normalized) return [];

  try {
    // 确保数据库已初始化
    if (!_dbReady) {
      await initExamples();
    }
    if (!_db) return [];

    const rows = await _db.getAllAsync<{ en: string; cn: string }>(
      'SELECT en, cn FROM examples WHERE word = ? LIMIT ?',
      [normalized, limit]
    );

    if (!rows || rows.length === 0) {
      return [];
    }

    console.log(`📖 [exampleService] 本地例句库命中: ${word} (${rows.length} 条)`);
    return rows.map(r => ({ en: r.en, cn: r.cn }));
  } catch (err: any) {
    console.warn(`⚠️ [exampleService] 查询例句失败: ${err?.message || err}`);
    return [];
  }
}
