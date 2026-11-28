/**
 * 生成字数统计文件 docs/public/word-count.json
 *
 * 开发与构建前自动运行（见 package.json 的 dev / build 脚本）。
 * 解析逻辑复用 scripts/lib/postMeta.js，与 config.ts 的 buildEnd 保持一致。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseFrontmatter,
  isHidden,
  hasTitle,
  buildWordCountMap,
} from './lib/postMeta.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.join(__dirname, '../docs');
const outputFile = path.join(docsDir, 'public/word-count.json');

/** 不参与扫描的目录 */
const IGNORED_DIRS = new Set(['node_modules', '.vitepress', 'public']);

/**
 * 递归收集 markdown 文件，返回 { 绝对路径, 相对 docs 的 url }
 * @param {string} dir
 * @param {string} baseDir
 * @returns {Array<{ filePath: string, url: string }>}
 */
function collectMarkdownFiles(dir, baseDir = dir) {
  /** @type {Array<{ filePath: string, url: string }>} */
  const files = [];
  if (!fs.existsSync(dir)) return files;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    // 跳过隐藏文件 / 目录（含 .claude、.vitepress 等）
    if (entry.name.startsWith('.')) continue;

    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      files.push(...collectMarkdownFiles(fullPath, baseDir));
      continue;
    }

    if (!entry.name.endsWith('.md')) continue;

    const relativePath = path.relative(baseDir, fullPath).split(path.sep).join('/');
    // index.md → /，其他 → /xxx
    const url = '/' + relativePath.replace(/\.md$/, '').replace(/(^|\/)index$/, '');
    files.push({ filePath: fullPath, url });
  }

  return files;
}

function main() {
  console.log('开始扫描 markdown 文件...');

  const candidates = collectMarkdownFiles(docsDir);
  /** @type {Array<{ url: string, content: string }>} */
  const pages = [];
  const skipped = { hidden: [], noTitle: [], failed: [] };

  for (const { filePath, url } of candidates) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const { data } = parseFrontmatter(content);

      // 隐藏页不参与统计（隐藏语义由 isHidden 统一判断，兼容各种布尔写法）
      if (isHidden(data)) {
        skipped.hidden.push(filePath);
        continue;
      }

      // 无标题页不进入文章列表（如 archive.md / shuoshuo.md 这类纯组件页）
      if (!hasTitle(data)) {
        skipped.noTitle.push(filePath);
        continue;
      }

      pages.push({ url, content });
    } catch (error) {
      skipped.failed.push(filePath);
      console.warn(`读取失败: ${filePath} - ${error.message}`);
    }
  }

  const wordCountMap = buildWordCountMap(pages);

  for (const [url, { words, readingTime }] of Object.entries(wordCountMap)) {
    console.log(`${url}: ${words} 字，约 ${readingTime} 分钟`);
  }

  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, JSON.stringify(wordCountMap, null, 2), 'utf-8');

  console.log('\n====================');
  console.log(`字数统计已生成: ${path.relative(process.cwd(), outputFile)}`);
  console.log(
    `统计 ${pages.length} 篇 · 隐藏 ${skipped.hidden.length} 个 · 无标题 ${skipped.noTitle.length} 个 · 失败 ${skipped.failed.length} 个`
  );
  console.log('====================');
}

main();
