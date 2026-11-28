import { customTokenizer } from './theme/utils/index'
import path from 'path'
import { writeFileSync, readFileSync } from 'fs'
import { Feed } from 'feed'
import { defineConfig, createContentLoader, type SiteConfig } from 'vitepress'
import { countWords, normalizeUrl } from '../../scripts/lib/postMeta.js'

const hostname: string = 'https://www.afunny.top'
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
    // 预加载字体（不阻塞渲染）
    [
      "link",
      {
        rel: "preload",
        href: "https://chinese-fonts-cdn.deno.dev/packages/lxgwwenkai/dist/LXGWWenKai-Regular/result.css",
        as: "style",
      },
    ],
    // 异步加载字体（media=print 不阻塞，onload 后改为 all）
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
    // Open Graph / Facebook
    [
      "meta",
      {
        property: "og:type",
        content: "website"
      }
    ],
    [
      "meta",
      {
        property: "og:locale",
        content: "zh_CN"
      }
    ],
    [
      "meta",
      {
        property: "og:site_name",
        content: "程序员大勇"
      }
    ],
    [
      "meta",
      {
        property: "og:image",
        content: "https://upyun.afunny.top/202411062304650.jpg"
      }
    ],
    [
      "meta",
      {
        property: "og:image:width",
        content: "1200"
      }
    ],
    [
      "meta",
      {
        property: "og:image:height",
        content: "630"
      }
    ],
    // Twitter Card
    [
      "meta",
      {
        name: "twitter:card",
        content: "summary_large_image"
      }
    ],
    [
      "meta",
      {
        name: "twitter:image",
        content: "https://upyun.afunny.top/202411062304650.jpg"
      }
    ],
    [
      "link",
      {
        rel: "stylesheet",
        href: "https://chinese-fonts-cdn.deno.dev/packages/lxgwwenkai/dist/LXGWWenKai-Regular/result.css",
        media: "print",
        onload: "this.media='all'",
      },
    ],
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
      message: '本网站由<a href="https://www.upyun.com/?utm_source=lianmeng&utm_medium=referral" target="__blank"><img style="display: inline;width: 40px;transform: translateY(-1px);" src="https://upyun.afunny.top/202409202028300.webp" /></a>提供CDN加速/存储服务｜<a href="http://beian.miit.gov.cn/" style="text-decoration:none;" target="__blank">沪ICP备2026008718号</a>｜<a href="https://www.afunny.top/feed.xml" style="text-decoration:none;" target="__blank">RSS</a>',
      // copyright: 'Copyright © 2019-present Evan You'
    }
  },
  cleanUrls: true,
  lang: "zh-CN",
  sitemap: {
    hostname: 'https://www.afunny.top'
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
            link: 'https://www.afunny.top/about-blog'
          }
        ],
        date: new Date(frontmatter?.date)
      })
    }
  
    writeFileSync(path.join(config.outDir, 'feed.xml'), feed.rss2(), { encoding: 'utf-8' })
  }
})
