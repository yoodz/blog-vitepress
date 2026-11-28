/**
 * scripts/lib/postMeta.js 的单元测试
 *
 * 运行：node --test scripts/lib/
 * 重点覆盖旧脚本会出错的边界：hide 的各种写法、带引号的值、空标题、URL 归一化。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseFrontmatter,
  parseScalar,
  isHidden,
  hasTitle,
  stripMarkdown,
  countWords,
  normalizeUrl,
  buildWordCountMap,
} from './postMeta.js';

test('parseScalar: 布尔值大小写与多种写法', () => {
  assert.equal(parseScalar('true'), true);
  assert.equal(parseScalar('True'), true);
  assert.equal(parseScalar('TRUE'), true);
  assert.equal(parseScalar('yes'), true);
  assert.equal(parseScalar('false'), false);
  assert.equal(parseScalar('no'), false);
  assert.equal(parseScalar('"true"'), 'true'); // 带引号视为字符串
  assert.equal(parseScalar("'true'"), 'true');
});

test('parseScalar: 引号、空值、数组、行内注释', () => {
  assert.equal(parseScalar('"你好"'), '你好');
  assert.equal(parseScalar("'你好'"), '你好');
  assert.equal(parseScalar(''), null);
  assert.deepEqual(parseScalar('[code, jdi]'), ['code', 'jdi']);
  assert.deepEqual(parseScalar('["a", "b"]'), ['a', 'b']);
  assert.equal(parseScalar('2024-03-23  # 发布日期'), '2024-03-23');
  assert.equal(parseScalar('2024-03-23'), '2024-03-23');
});

test('parseFrontmatter: 正常解析并返回 body', () => {
  const src = '---\ntitle: 测试\ndate: 2024-03-23\nhide: true\n---\n正文内容';
  const { data, body } = parseFrontmatter(src);
  assert.equal(data.title, '测试');
  assert.equal(data.date, '2024-03-23');
  assert.equal(data.hide, true);
  assert.equal(body, '正文内容');
});

test('parseFrontmatter: 无 frontmatter 时原样返回', () => {
  const src = '# 标题\n正文';
  const { data, body } = parseFrontmatter(src);
  assert.deepEqual(data, {});
  assert.equal(body, src);
});

test('parseFrontmatter: 兼容 BOM 与 Windows 换行', () => {
  const src = '\uFEFF---\r\ntitle: x\r\nhide: true\r\n---\r\nbody';
  const { data } = parseFrontmatter(src);
  assert.equal(data.title, 'x');
  assert.equal(data.hide, true);
});

test('isHidden: 旧脚本漏判的写法全部覆盖', () => {
  assert.equal(isHidden({ hide: true }), true);
  assert.equal(isHidden({ hide: 'true' }), true);   // 旧脚本漏判
  assert.equal(isHidden({ hide: 'True' }), true);   // 旧脚本漏判
  assert.equal(isHidden({ hide: 'TRUE' }), true);   // 旧脚本漏判
  assert.equal(isHidden({ hide: ' yes ' }), true);  // 旧脚本漏判
  assert.equal(isHidden({ hide: 1 }), true);
  assert.equal(isHidden({ hide: false }), false);
  assert.equal(isHidden({ hide: 'false' }), false);
  assert.equal(isHidden({}), false);
  assert.equal(isHidden(null), false);
});

test('isHidden: 真实场景 hide:  true（两个空格）', () => {
  const { data } = parseFrontmatter('---\ntitle: t\nhide:  true\n---\n');
  assert.equal(isHidden(data), true);
});

test('hasTitle: 空标题视为无标题', () => {
  assert.equal(hasTitle({ title: '文章' }), true);
  assert.equal(hasTitle({ title: '   ' }), false);
  assert.equal(hasTitle({ title: '' }), false);
  assert.equal(hasTitle({}), false);
});

test('stripMarkdown: 移除代码块、图片、链接地址、HTML', () => {
  const src = [
    '```js',
    'const a = 1',
    '```',
    '正文[链接](https://x.com)结尾',
    '![图](https://img.png)',
    '<div class="x">',
  ].join('\n');
  const out = stripMarkdown(src);
  assert.ok(!out.includes('const a = 1'), '代码块应被移除');
  assert.ok(!out.includes('https://x.com'), '链接地址应被移除');
  assert.ok(out.includes('链接'), '链接文字应保留');
  assert.ok(!out.includes('img.png'), '图片应被移除');
  assert.ok(!out.includes('<div'), 'HTML 标签应被移除');
});

test('countWords: 中文按字、英文按词', () => {
  const r = countWords('你好世界 hello world');
  assert.equal(r.chinese, 4);
  assert.equal(r.english, 2);
  assert.equal(r.total, 6);
});

test('countWords: 带连字符的英文按一个词计', () => {
  const r = countWords('CI-CD and e-mail');
  assert.equal(r.english, 3); // CI-CD / and / e-mail
});

test('countWords: 阅读时间至少 1 分钟', () => {
  assert.equal(countWords('短').readingTime, 1);
  assert.equal(countWords('').readingTime, 1);
});

test('normalizeUrl: 去掉 .html 与结尾斜杠', () => {
  assert.equal(normalizeUrl('/a/b.html'), '/a/b');
  assert.equal(normalizeUrl('/a/b/'), '/a/b');
  assert.equal(normalizeUrl('a/b'), '/a/b');
  assert.equal(normalizeUrl('/'), '/');
  assert.equal(normalizeUrl(''), '');
});

test('buildWordCountMap: 同一文章不同写法合并为一个 key', () => {
  const pages = [
    { url: '/post/', content: '你好世界' },
    { url: '/post.html', content: '你好世界' },
  ];
  const map = buildWordCountMap(pages);
  assert.deepEqual(Object.keys(map), ['/post'], '不应产生重复 key');
  assert.equal(map['/post'].words, 4);
});
