"""
build_examples.py — 将 Tatoeba 开源例句库转换为本地 SQLite 例句库

用法：
    python scripts/build_examples.py

输入（放在 tatoeba/x/ 目录下）：
    eng.tsv     — 英文句子（id \t eng \t text）
    cmn.tsv     — 中文句子（id \t cmn \t text）
    links.csv   — 句子翻译链接（sentence_id \t translation_id）

输出：
    assets/examples.db

表结构：
    examples(word TEXT, en TEXT, cn TEXT)
    INDEX idx_examples_word ON examples(word)

设计说明：
    - 只保留「有中文翻译」的英文句子，保证每条例句都有中英对照
    - 从英文句子中提取单词（小写、纯字母、长度 >= 2），建立 word -> 例句 索引
    - 每个单词最多保留 MAX_PER_WORD 条例句，控制数据库体积
    - 过滤过长/过短句子，保证例句质量
"""
import csv
import os
import re
import sqlite3
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENG_PATH = os.path.join(BASE, 'tatoeba', 'x', 'eng.tsv')
CMN_PATH = os.path.join(BASE, 'tatoeba', 'x', 'cmn.tsv')
LINKS_PATH = os.path.join(BASE, 'tatoeba', 'x', 'links.csv')
DB_PATH = os.path.join(BASE, 'assets', 'examples.db')

MAX_PER_WORD = 3          # 每个单词最多保留的例句数
MIN_SENT_LEN = 4          # 英文句子最短字符数
MAX_SENT_LEN = 120        # 英文句子最长字符数
MIN_WORD_LEN = 2          # 单词最短长度
CHUNK = 20000             # 批量提交大小

# 只保留纯字母单词（含连字符/撇号），小写
WORD_RE = re.compile(r"[a-zA-Z][a-zA-Z'-]*")


def load_sentences(path, lang):
    """读取句子文件，返回 {id: text}"""
    print(f'📖 读取句子: {path}')
    result = {}
    with open(path, 'r', encoding='utf-8') as f:
        for line in f:
            parts = line.rstrip('\n').split('\t', 2)
            if len(parts) != 3:
                continue
            sid, lg, text = parts
            if lg != lang:
                continue
            result[sid] = text
    print(f'   ✅ {lang} 句子数: {len(result)}')
    return result


def load_links(path):
    """读取 links.csv，返回 {eng_id: [cmn_id, ...]}（仅保留英文->中文方向）"""
    print(f'📖 读取链接: {path}')
    # 先收集所有 (a, b) 对
    pairs = []
    with open(path, 'r', encoding='utf-8') as f:
        reader = csv.reader(f, delimiter='\t')
        for row in reader:
            if len(row) < 2:
                continue
            try:
                a, b = int(row[0]), int(row[1])
            except ValueError:
                continue
            pairs.append((a, b))
    print(f'   ✅ 链接对数: {len(pairs)}')
    return pairs


def build():
    for p in (ENG_PATH, CMN_PATH, LINKS_PATH):
        if not os.path.isfile(p):
            print(f'❌ 未找到输入文件: {p}')
            sys.exit(1)

    eng = load_sentences(ENG_PATH, 'eng')
    cmn = load_sentences(CMN_PATH, 'cmn')
    pairs = load_links(LINKS_PATH)

    # 建立 英文id -> 中文id 映射（只保留双方都存在、且英文句子长度合适的）
    print('🔗 建立英中对照映射...')
    eng_to_cmn = {}
    for a, b in pairs:
        sa, sb = str(a), str(b)
        if sa in eng and sb in cmn:
            eng_to_cmn.setdefault(sa, sb)

    print(f'   ✅ 有中文翻译的英文句子数: {len(eng_to_cmn)}')

    # 删除旧数据库
    if os.path.isfile(DB_PATH):
        os.remove(DB_PATH)
        print('🗑️ 移除旧数据库')

    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE examples (
            word TEXT NOT NULL,
            en   TEXT NOT NULL,
            cn   TEXT NOT NULL
        )
    ''')

    word_count = {}   # word -> 已写入条数
    batch = []
    total_rows = 0
    processed = 0

    for eng_id, cn_id in eng_to_cmn.items():
        en_text = eng[eng_id].strip()
        cn_text = cmn[cn_id].strip()
        if not en_text or not cn_text:
            continue
        if not (MIN_SENT_LEN <= len(en_text) <= MAX_SENT_LEN):
            continue

        # 提取该句子中的唯一单词
        words = set()
        for m in WORD_RE.findall(en_text):
            w = m.lower().strip("'-")
            if len(w) >= MIN_WORD_LEN:
                words.add(w)

        for w in words:
            if word_count.get(w, 0) >= MAX_PER_WORD:
                continue
            batch.append((w, en_text, cn_text))
            word_count[w] = word_count.get(w, 0) + 1
            total_rows += 1

        processed += 1
        if len(batch) >= CHUNK:
            c.executemany('INSERT INTO examples(word, en, cn) VALUES (?,?,?)', batch)
            conn.commit()
            batch = []
            print(f'  ⏳ 已处理句子 {processed}, 写入 {total_rows} 行', end='\r')

    if batch:
        c.executemany('INSERT INTO examples(word, en, cn) VALUES (?,?,?)', batch)
        conn.commit()

    print()
    print(f'✅ 写入 {total_rows} 条例句，覆盖 {len(word_count)} 个单词')

    # 建索引
    print('🔨 创建索引...')
    c.execute('CREATE INDEX idx_examples_word ON examples(word)')
    conn.commit()

    c.execute('SELECT COUNT(*) FROM examples')
    cnt = c.fetchone()[0]
    c.execute('SELECT word, en, cn FROM examples LIMIT 3')
    samples = c.fetchall()
    conn.close()

    size = os.path.getsize(DB_PATH)
    print(f'✅ 完成！数据库: {DB_PATH}')
    print(f'   📦 大小: {size / 1024 / 1024:.2f} MB')
    print(f'   📊 记录数: {cnt}')
    print(f'   📝 示例:')
    for w, en, cn in samples:
        print(f'       - {w}: {en[:50]} | {cn[:30]}')


if __name__ == '__main__':
    build()
