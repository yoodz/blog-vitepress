/**
 * 文章元信息工具：frontmatter 解析 + 字数统计
 *
 * 供两处共用，避免逻辑分叉：
 *  - scripts/generate-word-count.js        （开发/构建前，产出 docs/public/word-count.json）
 *  - docs/.vitepress/config.ts buildEnd    （构建后，产出 outDir/word-count.json）
 */

/** frontmatter 中表示“隐藏”的字段名 */
const HIDE_KEY = 'hide';
/** 阅读速度：字/分钟 */
const WORDS_PER_MINUTE = 400;

/**
 * 解析简单 YAML frontmatter（只处理博客场景需要的标量，不引入 gray-matter 依赖）
 *
 * 支持的写法：
 *   title: 你好
 *   title: "你好"
 *   title: '你好'
 *   hide: true / false / True / FALSE / yes / no / 1 / 0
 *   hide: "true"        （带引号的布尔值）
 *   categories: [a, b]  （行内数组）
 *   date: 2024-03-23
 *   date: 2024-03-23 10:30:00
 *
 * @param {string} content 完整 markdown 内容
 * @returns {{ data: Record<string, unknown>, body: string }}
 */
export function parseFrontmatter(content) {
  const empty = { data: {}, body: content };
  if (typeof content !== 'string' || !content) return empty;

  // 必须是以 --- 开头的块才能算 frontmatter（允许 BOM 与开头空行）
  const normalized = content.replace(/^\uFEFF/, '');
  const match = /^\s*---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(normalized);
  if (!match) return empty;

  const data = {};
  for (const rawLine of match[1].split(/\r?\n/)) {
    const line = rawLine.trim();
    // 跳过空行、注释、以及嵌套结构（博客 frontmatter 用不到嵌套）
    if (!line || line.startsWith('#')) continue;

    const sep = line.indexOf(':');
    if (sep <= 0) continue;

    const key = line.slice(0, sep).trim();
    const rawValue = line.slice(sep + 1).trim();
    if (!key) continue;

    data[key] = parseScalar(rawValue);
  }

  return { data, body: normalized.slice(match[0].length) };
}

/**
 * 把 YAML 标量字符串转成合适的 JS 类型
 * @param {string} raw
 */
export function parseScalar(raw) {
  // 去掉行内注释（仅当值未加引号时）
  const unquotedCandidate = raw.replace(/\s+#.*$/, '').trim();

  // 空值 → null
  if (unquotedCandidate === '' || unquotedCandidate === '~' || unquotedCandidate === 'null') {
    return null;
  }

  // 引号包裹的字符串，原样取出内容
  const quoted = /^(["'])([\s\S]*)\1$/.exec(unquotedCandidate);
  if (quoted) {
    const inner = quoted[2].replace(new RegExp(`\\\\${quoted[1]}`, 'g'), quoted[1]);
    return inner;
  }

  // 布尔值（大小写不敏感）
  if (/^(true|yes|on)$/i.test(unquotedCandidate)) return true;
  if (/^(false|no|off)$/i.test(unquotedCandidate)) return false;

  // 行内数组：[a, b, "c"]
  if (/^\[.*\]$/.test(unquotedCandidate)) {
    const inner = unquotedCandidate.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => parseScalar(item.trim()));
  }

  return unquotedCandidate;
}

/**
 * 判断文章是否应在列表 / RSS / 字数统计中隐藏
 * 兼容 hide: true、hide: "true"、hide: yes、hide: 1 等历史写法
 * @param {Record<string, unknown>} data frontmatter 数据
 */
export function isHidden(data) {
  const value = data?.[HIDE_KEY];
  if (value === undefined || value === null) return false;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    return /^(true|yes|on|1)$/i.test(value.trim());
  }
  return false;
}

/** 判断 frontmatter 是否有有效标题（空标题等同没有） */
export function hasTitle(data) {
  const title = data?.title;
  return typeof title === 'string' ? title.trim().length > 0 : !!title;
}

/**
 * 剥离 markdown 语法，得到用于计数的纯文本
 * @param {string} markdown
 */
export function stripMarkdown(markdown) {
  return String(markdown || '')
    .replace(/^---[\s\S]*?---/, '')            // frontmatter 本身不计入
    .replace(/```[\s\S]*?```/g, '')            // 围栏代码块
    .replace(/~~~[\s\S]*?~~~/g, '')
    .replace(/`[^`\n]*`/g, '')                 // 行内代码
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')      // 图片
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')   // 链接保留文字
    .replace(/<[^>]+>/g, '')                   // HTML 标签
    .replace(/^#{1,6}\s+/gm, '')               // 标题符号
    .replace(/^>\s?/gm, '')                    // 引用符号
    .replace(/^\s*[-*+]\s+/gm, '')             // 列表符号
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/[*_~]/g, '')                     // 强调符号
    .replace(/\|/g, ' ');                      // 表格分隔符
}

/**
 * 统计字数：中文按字计，英文按单词计，同时排除代码 / 图片 / 链接地址
 * @param {string} markdown
 * @returns {{ chinese: number, english: number, total: number, readingTime: number }}
 */
export function countWords(markdown) {
  const text = stripMarkdown(markdown);

  // 中文：CJK 统一表意文字 + 中文标点
  const chineseMatches = text.match(/[\u4e00-\u9fff\u3400-\u4dbf\u3000-\u303f\uff00-\uffef]/g);
  const chinese = chineseMatches ? chineseMatches.length : 0;

  // 英文：连续字母组成的单词（含带连字符的合成词，按一个词计）
  const englishMatches = text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g);
  const english = englishMatches ? englishMatches.length : 0;

  const total = chinese + english;

  return {
    chinese,
    english,
    total,
    readingTime: Math.max(1, Math.ceil(total / WORDS_PER_MINUTE)),
  };
}

/**
 * 生成字数统计映射表
 *
 * 只保留规范 URL 一种 key。历史上同时写入 `/x`、`/x.html`、`/x/` 三种，
 * 导致 JSON 体积翻三倍，且消费方需要猜 key。读取方应统一用 normalizeUrl 处理。
 *
 * @param {Array<{ url: string, content: string }>} pages
 * @returns {Record<string, { words: number, readingTime: number }>}
 */
export function buildWordCountMap(pages) {
  /** @type {Record<string, { words: number, readingTime: number }>} */
  const map = {};

  for (const page of pages) {
    const key = normalizeUrl(page.url);
    if (!key) continue;
    const { total, readingTime } = countWords(page.content);
    map[key] = { words: total, readingTime };
  }

  return map;
}

/**
 * 归一化文章 URL：去掉 .html / 结尾斜杠，首页统一为 '/'
 * @param {string} url
 */
export function normalizeUrl(url) {
  if (!url) return '';
  let normalized = String(url).trim();
  if (!normalized.startsWith('/')) normalized = '/' + normalized;
  normalized = normalized.replace(/\.html$/, '');
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized || '/';
}
