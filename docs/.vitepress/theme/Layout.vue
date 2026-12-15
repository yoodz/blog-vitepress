<script setup lang="ts">
import { onMounted, nextTick, watch, ref } from "vue";
import DefaultTheme from "vitepress/theme";
import mediumZoom from "medium-zoom";
import { useRouter } from "vitepress";

import ArticleList from "./components/ArticleList.vue";
import ArticleMeta from "./components/ArticleMeta.vue";
import CategoryNav from "./components/CategoryNav.vue";
import SvgIcon from "./components/SvgIcon.vue";
const { Layout } = DefaultTheme;

let router: any = null;
try {
  router = useRouter();
} catch {
  // ignore
}

const initImagesZoom = () => {
  mediumZoom(".main img:not(.pswp-gallery img)", {
    background: "var(--vp-image-bg)",
  });
};

// 返回顶部功能
const showBackToTop = ref(false);
const scrollToTop = () => {
  if (typeof window !== "undefined") {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }
};

const handleScroll = () => {
  if (typeof window !== "undefined") {
    showBackToTop.value = window.scrollY > 300;
  }
};

// 已移除 Service Worker：注销老用户浏览器中残留的旧 SW 并清理其缓存，
// 避免旧缓存继续返回旧版封面图/字体，导致新版本无法生效。
const cleanupLegacyServiceWorker = () => {
  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker.getRegistrations()
    .then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    })
    .catch(() => {});

  if (typeof caches !== 'undefined') {
    caches.keys()
      .then((keys) => {
        keys.filter((key) => key.startsWith('blog-cache-'))
          .forEach((key) => caches.delete(key));
      })
      .catch(() => {});
  }
};

onMounted(() => {
  initImagesZoom();
  cleanupLegacyServiceWorker();

  // 监听滚动事件，控制返回顶部按钮显示
  window.addEventListener('scroll', handleScroll);
  handleScroll(); // 初始检查
});

if (router) {
  watch(router.route, () => {
    nextTick(() => {
      initImagesZoom();
    });
  });
}
</script>

<template>
  <Layout>
    <template #nav-bar-title-after>
      <SvgIcon />
    </template>
    <template #doc-before>
      <ArticleMeta />
    </template>
    <template #doc-bottom> </template>
    <template #home-hero-before>
      <CategoryNav />
    </template>
    <template #home-hero-after>
      <!-- 首页文章列表模块 -->
      <ArticleList />
    </template>
    <template #layout-bottom>
      <!-- 返回顶部按钮 -->
      <ClientOnly>
        <button
          @click="scrollToTop"
          v-show="showBackToTop"
          class="fixed bottom-8 right-8 p-3 rounded-full bg-white text-black-400 shadow-lg hover:bg-white-600 transition-all duration-300 hover:scale-110"
          aria-label="返回顶部"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/>
          </svg>
        </button>
      </ClientOnly>
    </template>
  </Layout>
</template>