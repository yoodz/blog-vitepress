import { customTokenizer } from './theme/utils/index'
import path from 'path'
import { writeFileSync, readFileSync, readdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { Feed } from 'feed'
import { defineConfig, createContentLoader, type SiteConfig, type HeadConfig } from 'vitepress'
import { countWords, normalizeUrl } from '../../scripts/lib/postMeta.js'

const hostname: string = 'https://blog.afunny.top'
const defaultOgImage = 'https://upyun.afunny.top/202411062304650.jpg'

// 构建期同步扫描文章日期，供 sitemap 的 lastmod 使用。
// 直接读 frontmatter，避免引入额外的异步 content loader 依赖。
const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lastmodMap: Record<string, string> = {}
const hiddenPages = new Set<string>()
for (const file of readdirSync(docsDir)) {
  if (!file.endsWith('.md')) continue
  const raw = readFileSync(path.join(docsDir, file), 'utf-8')
  const name = `/${file.replace(/\.md$/, '')}`
  const match = raw.match(/^---[\s\S]*?^date:\s*["']?(\d{4}-\d{2}-\d{2})/m)
  if (match) lastmodMap[name] = match[1]
  // 隐藏页与无标题的组件页不进入 sitemap，避免浪费抓取预算。
  if (/^hide:\s*true/m.test(raw) || !/^title:\s*\S/m.test(raw)) hiddenPages.add(name)
}

// VitePress 的 page 形如 'micro-frontends.md'，cleanUrls 开启后需去掉 .md。
function pagePathname(page: string): string {
  const clean = page.replace(/\.md$/, '')
  return clean === 'index' ? '/' : `/${clean}`
}
// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "Afunny | 程序员大勇",
  description: "程序员大勇的独立博客，来自上海，程序员，前端工程师，旅行摄影和内容创作者，内容设计互联网，编程，摄影，旅行，生活方式等领域",
  appearance: false,
  head: [
    [
      "meta",
      {
        name: "keywords",
        content:
          "科技,旅行,生活方式,程序员,互联网,自媒体,摄影师,编程,前端,前端工程师,独立博客,Vlog",
      },
    ],
    [
      "meta",
      {
        name: "baidu-site-verification",
        content: "codeva-9LKj1PdHvb",
      },
    ],
    ['link',{rel:'icon',href:'/icon.jpg'}],
    // 霞鹜文楷已改为本地自托管子集（见 theme/style.css 的 @font-face），
    // 原外部字体 CDN 域名已失效，移除该外部依赖。
    [
      "link",
      {
        rel: "preload",
        href: "/fonts/lxgwwenkai-regular-subset.woff2",
        as: "font",
        type: "font/woff2",
        crossorigin: "anonymous",
      },
    ],
    [
      "link",
      {
        rel: "manifest",
        href: "/manifest.json"
      }
    ],
    [
      "meta",
      {
        name: "theme-color",
        content: "#3eaf7c"
      }
    ],
    [
      "meta",
      {
        name: "apple-mobile-web-app-capable",
        content: "yes"
      }
    ],
    [
      "meta",
      {
        name: "apple-mobile-web-app-status-bar-style",
        content: "default"
      }
    ],
    [
      "link",
      {
        rel: "apple-touch-icon",
        href: "/icon.jpg"
      }
    ],
    // OG / Twitter 标签改由 transformHead 按页面动态生成，
    // 静态版本会让所有页面共用同一个 title/description/image。
    // [
    //   "script",
    //   {
    //     defer: "",
    //     src: "https://c.afunny.top:4446/dist/Artalk.js",
    //   },
    // ],
    // [
    //   "script",
    //   {
    //     defer: "",
    //     src: "https://s.afunny.top:4445/script.js",
    //     "data-website-id": "bb19a7b4-aa5b-4b9f-a62a-2cfe4cf07532"
    //   },
    // ],
    [
      "script",
      {
        async: "",
        src: "https://www.googletagmanager.com/gtag/js?id=G-VSBWGKGKS9",
      },
    ],
    [
      "script",
      {},
      "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', 'G-VSBWGKGKS9');",
    ],
  ],
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: '首页', link: '/' },
      { text: '归档', link: '/archive' },
      { text: '说说', link: '/shuoshuo' },
      { text: '我的项目', link: '/project' },
      { text: '关于', link: '/about-blog' }
    ],

    outline: { // 大纲配置
      level: 'deep', // 展示h2-h6的标题
      label: "本文导览"
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/yoodz' }
    ],
    search: {
      provider: 'local',
      options: {
        _render(src, env, md) {
          const html = md.render(src, env)
          if (env.frontmatter?.title)
            return md.render(`# ${env.frontmatter.title}`) + html
          return html
        },
        locales: {
          root: {
            translations: {
              button: {
                buttonText: '搜索文档',
                buttonAriaLabel: '搜索文档'
              },
              modal: {
                noResultsText: '无法找到相关结果',
                displayDetails: '显示详细信息',
                resetButtonTitle: '清除查询条件',
                backButtonTitle: '返回搜索结果',
                footer: {
                  selectText: '选择',
                  selectKeyAriaLabel: 'enter',
                  navigateText: '切换',
                  navigateUpKeyAriaLabel: 'up arrow',
                  navigateDownKeyAriaLabel: 'down arrow',
                  closeText: '关闭',
                  closeKeyAriaLabel: 'escape'
                }
              }
            }
          }
        },

        miniSearch: {
          options: {
            tokenize: customTokenizer // 使用自定义分词器
          },
          searchOptions: {

          },
        },
      },
      // provider: 'algolia',
      // options: {
      //   appId: '6YIA30YW3V',
      //   apiKey: '455f6d870f6e5d0185c02e106333bd54',
      //   indexName: 'afunny',
      //   locales: {
      //     zh: {
      //       placeholder: '搜索文档',
      //       translations: {
      //         button: {
      //           buttonText: '搜索文档',
      //           buttonAriaLabel: '搜索文档'
      //         },
      //         modal: {
      //           searchBox: {
      //             resetButtonTitle: '清除查询条件',
      //             resetButtonAriaLabel: '清除查询条件',
      //             cancelButtonText: '取消',
      //             cancelButtonAriaLabel: '取消'
      //           },
      //           startScreen: {
      //             recentSearchesTitle: '搜索历史',
      //             noRecentSearchesText: '没有搜索历史',
      //             saveRecentSearchButtonTitle: '保存至搜索历史',
      //             removeRecentSearchButtonTitle: '从搜索历史中移除',
      //             favoriteSearchesTitle: '收藏',
      //             removeFavoriteSearchButtonTitle: '从收藏中移除'
      //           },
      //           errorScreen: {
      //             titleText: '无法获取结果',
      //             helpText: '你可能需要检查你的网络连接'
      //           },
      //           footer: {
      //             selectText: '选择',
      //             navigateText: '切换',
      //             closeText: '关闭',
      //             searchByText: '搜索提供者'
      //           },
      //           noResultsScreen: {
      //             noResultsText: '无法找到相关结果',
      //             suggestedQueryText: '你可以尝试查询',
      //             reportMissingResultsText: '你认为该查询应该有结果？',
      //             reportMissingResultsLinkText: '点击反馈'
      //           }
      //         }
      //       }
      //     }
      //   }
      // }
    },
    footer: {
      message: '<a href="http://beian.miit.gov.cn/" style="text-decoration:none;" target="__blank">沪ICP备2026008718号</a>｜<a href="https://blog.afunny.top/feed.xml" style="text-decoration:none;" target="__blank">RSS</a>',
      // copyright: 'Copyright © 2019-present Evan You'
    }
  },
  cleanUrls: true,
  lang: "zh-CN",
  sitemap: {
    hostname: 'https://blog.afunny.top',
    transformItems: (items) =>
      items
        // 隐藏页与组件页不进入 sitemap，节省抓取预算。
        .filter((item) => {
          const slug = item.url.replace(`${hostname}/`, '').replace(/\/$/, '')
          return !hiddenPages.has(`/${slug}`)
        })
        .map((item) => {
          const slug = item.url.replace(`${hostname}/`, '').replace(/\/$/, '')
          const lastmod = lastmodMap[`/${slug}`]
          return lastmod ? { ...item, lastmod } : item
        }),
  },
  markdown: {
    lineNumbers: true,
    image: {
      // 启用图片懒加载，首屏外的图片延迟加载
      lazyLoading: true
    },
  },
  vite: {
    // publicDir 默认就是 'public'，相对于 docs 目录
    // 如果需要自定义，可以设置为相对于 docs 目录的路径
    server: {
      fs: {
        // 允许访问项目根目录
        allow: ['..']
      }
    }
  },
  // 按页面动态生成 canonical / OG / 结构化数据。
  // context.title/description 已由 VitePress 用 frontmatter 覆盖，可直接复用。
  transformHead: (ctx) => {
    const { frontmatter } = ctx.pageData
    const pathname = pagePathname(ctx.page)
    const canonical = `${hostname}${pathname}`
    const isArticle = Boolean(frontmatter.title) && Boolean(frontmatter.date) && !frontmatter.hide
    // ctx.title 已由 VitePress 拼好完整标题（含站点名），直接使用避免重复。
    const pageTitle = ctx.title
    const cover = typeof frontmatter.cover === 'string' && frontmatter.cover
      ? frontmatter.cover
      : defaultOgImage

    const head: HeadConfig[] = [
      ['link', { rel: 'canonical', href: canonical }],
      ['meta', { property: 'og:type', content: isArticle ? 'article' : 'website' }],
      ['meta', { property: 'og:locale', content: 'zh_CN' }],
      ['meta', { property: 'og:site_name', content: '程序员大勇' }],
      ['meta', { property: 'og:title', content: pageTitle }],
      ['meta', { property: 'og:description', content: ctx.description }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { property: 'og:image', content: cover }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ['meta', { name: 'twitter:title', content: pageTitle }],
      ['meta', { name: 'twitter:description', content: ctx.description }],
      ['meta', { name: 'twitter:image', content: cover }],
    ]

    if (isArticle) {
      const published = new Date(frontmatter.date).toISOString()
      head.push(['meta', { property: 'article:published_time', content: published }])
      head.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: frontmatter.title,
          description: ctx.description,
          image: [cover],
          datePublished: published,
          dateModified: published,
          author: {
            '@type': 'Person',
            name: '程序员大勇',
            url: `${hostname}/about-blog`,
          },
          publisher: {
            '@type': 'Organization',
            name: '程序员大勇',
            logo: { '@type': 'ImageObject', url: `${hostname}/icon.jpg` },
          },
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
          inLanguage: 'zh-CN',
          keywords: Array.isArray(frontmatter.tags)
            ? frontmatter.tags.join(', ')
            : (typeof frontmatter.tags === 'string' ? frontmatter.tags : ''),
        }),
      ])
    } else {
      head.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Afunny | 程序员大勇',
          url: hostname,
          description: ctx.description,
          inLanguage: 'zh-CN',
          publisher: {
            '@type': 'Person',
            name: '程序员大勇',
            url: `${hostname}/about-blog`,
          },
        }),
      ])
    }

    // 面包屑：所有非首页页面都加上，帮助搜索引擎理解站点层级。
    if (pathname !== '/') {
      head.push([
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: '首页', item: `${hostname}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: frontmatter.title || ctx.title,
              item: canonical,
            },
          ],
        }),
      ])
    }

    return head
  },
  buildEnd: async (config: SiteConfig) => {
    const feed = new Feed({
      title: '程序员大勇',
      description: '程序员大勇的独立博客，来自上海，程序员，前端工程师，旅行摄影和内容创作者，内容设计互联网，编程，摄影，旅行，生活方式等领域',
      id: hostname,
      link: hostname,
      language: 'zh',
      image: 'https://upyun.afunny.top/202411062304650.jpg',
      favicon: `${hostname}/favicon.ico`,
      copyright: 'Copyright (c) 2023-present, dayong'
    })

    // You might need to adjust this if your Markdown files
    // are located in a subfolder
    const posts = (await createContentLoader('*.md', {
      excerpt: true,
      render: true
    }).load()).filter(item => item.frontmatter.title && !item.frontmatter.hide)

    posts.sort(
      (a, b) =>
        +new Date(b.frontmatter.date as string) -
        +new Date(a.frontmatter.date as string)
    )

    // 计算字数统计并写入 JSON 文件
    // 与 scripts/generate-word-count.js 共用 scripts/lib/postMeta.js 的解析与计数逻辑
    const wordCountMap: Record<string, { words: number; readingTime: number }> = {}

    for (const post of posts) {
      const filePath = path.join(config.srcDir, post.url.replace(/\/$/, '') + '.md')
      try {
        const rawContent = readFileSync(filePath, 'utf-8')
        const { total, readingTime } = countWords(rawContent)
        wordCountMap[normalizeUrl(post.url)] = { words: total, readingTime }
      } catch (error) {
        console.warn(`[word-count] 无法读取文件: ${filePath}`, error)
      }
    }

    // 只写入输出目录，build 时输出目录肯定存在
    writeFileSync(
      path.join(config.outDir, 'word-count.json'),
      JSON.stringify(wordCountMap, null, 2),
      { encoding: 'utf-8' }
    )
  
    for (const { url, excerpt, frontmatter, html } of posts) {
      if (frontmatter?.hide) continue
      feed.addItem({
        title: frontmatter.title,
        id: `${hostname}${url}`,
        link: `${hostname}${url}`,
        description: frontmatter?.description,
        // content: html,
        author: [
          {
            name: 'dayong',
            email: 'developer.vip@outlook.com',
            link: 'https://blog.afunny.top/about-blog'
          }
        ],
        date: new Date(frontmatter?.date)
      })
    }
  
    writeFileSync(path.join(config.outDir, 'feed.xml'), feed.rss2(), { encoding: 'utf-8' })
  }
})
