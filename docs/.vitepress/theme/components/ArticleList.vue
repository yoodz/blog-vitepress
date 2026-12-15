<!-- 首页文章列表 -->
<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted, nextTick, watchEffect } from "vue";
import { useData, withBase, useRoute, useRouter } from "vitepress";
import { useBrowserLocation, useMediaQuery } from "@vueuse/core";
import { data } from "../posts.data.js";
import { useCurrentCategoryKey, useCurrentPageKey } from "../configProvider";
import ArticleCard from "./ArticleCard.vue";
import { reInitPv } from '../utils/index.js'

const route = useRoute();
const router = useRouter();

const location = useBrowserLocation();

// 获得当前页面的分类
const categoryKey = useCurrentCategoryKey();

const visitObj = ref<Record<string, number>>({});

const currentCategory = computed(() => categoryKey.value);
const pageSize = 12;
const posts = ref(
  data.map((post) => ({
    url: post.url,
    title: post.title,
    cover: post.cover,
    date: post.date,
    categories: post.categories || [],
    hit: 0, // 添加 hit 字段并初始化为 0
  }))
);

const filteredPosts = computed(() => {
  if (currentCategory.value === "hot") {
    return sortPostsByHit(posts.value);
  } else {
    return currentCategory.value
      ? posts.value.filter((post) =>
        post.categories.includes(currentCategory.value)
      )
      : posts.value;
  }
});

const pageTotal = computed(() =>
  Math.ceil(filteredPosts.value.length / pageSize)
);

// 获得当前页面的页码
const pageKey = useCurrentPageKey();

// 移动端使用滚动加载，记录已加载的页数
const isMobile = useMediaQuery("(max-width: 767px)");
const loadedPages = ref(1);

const articleList = computed(() => {
  if (isMobile.value) {
    return filteredPosts.value.slice(0, loadedPages.value * pageSize);
  }
  const start = (pageKey.value - 1) * pageSize;
  const end = start + pageSize;
  return filteredPosts.value.slice(start, end);
});
const hasNextPage = computed(() => pageKey.value < pageTotal.value);
const hasPrevPage = computed(() => pageKey.value > 1);

// 移动端是否还有更多文章可以加载
const hasMore = computed(
  () => articleList.value.length < filteredPosts.value.length
);

const loadMore = () => {
  if (!isMobile.value || !hasMore.value) return;
  loadedPages.value += 1;
};

// 滚动到接近底部时自动加载下一页
const handleInfiniteScroll = () => {
  if (!isMobile.value || !hasMore.value) return;
  const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
  if (scrollHeight - scrollTop - clientHeight < 400) {
    loadMore();
  }
};

// 切换分类时重置加载进度
watch(currentCategory, () => {
  loadedPages.value = 1;
});

const scrollToTop = () => {
  if (typeof window !== "undefined") {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }
};

const sortPostsByHit = (posts: Array<{ url: string; title: string; cover: string; date: { time: number }; categories: string[]; hit: number }>) => {
  // 先过滤出有 hit 值的文章并排序
  const postsWithHits = posts.filter((post) => post.hit > 0).sort((a, b) => b.hit - a.hit);
  // 如果没有文章有 hit 值，则按日期降序显示所有文章
  if (postsWithHits.length === 0) {
    return posts.sort((a, b) => b.date.time - a.date.time);
  }
  return postsWithHits;
};

const changePage = (page: number) => {
  pageKey.value = page;
  const url = new URL(window.location.href);
  if (page === 1) {
    url.searchParams.delete('page');
  } else {
    url.searchParams.set('page', page.toString());
  }
  router.go(url.pathname + url.search);
  scrollToTop();
  reInitPv();
};

// 从 URL 初始化 page
const initFromUrl = () => {
  if (typeof window === 'undefined') return;
  
  const urlParams = new URLSearchParams(window.location.search);
  const page = urlParams.get('page');
  pageKey.value = page ? parseInt(page) : 1;
  loadedPages.value = pageKey.value;
};

const prevPage = () => {
  if (pageKey.value > 1) {
    changePage(pageKey.value - 1);
  }
  reInitPv();
};

const nextPage = () => {
  if (pageKey.value < pageTotal.value) {
    changePage(pageKey.value + 1);
  }
  reInitPv();
};

// 监听路由变化
watch(
  () => route?.query?.page,
  (newPage) => {
    if (newPage) {
      pageKey.value = parseInt(newPage as string) || 1;
    } else {
      pageKey.value = 1;
    }
  }
);

onMounted(() => {
  initFromUrl();
  window.addEventListener("scroll", handleInfiniteScroll, { passive: true });
  handleInfiniteScroll();
  
  // 获取访问数据
  nextTick().then(async () => {
    try {
      const res = await fetch(
        `${location.value.origin}/blogNewsApi/track-visit?slug=${route.path}`
      );
      const resJson = await res.json();
      visitObj.value = resJson.formattedObject;
    } catch (error) {
      // 
    }
  });
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleInfiniteScroll);
});

watch(
  visitObj,
  (newObj) => {
    posts.value.forEach(post => {
      if (newObj[post.url] !== undefined) {
        post.hit = newObj[post.url];
      }
    });
  },
  { immediate: true, deep: true }
);
</script>

<template>
  <div class="classes px-4 mx-auto -mt-4 md:px-0 max-w-7xl">
    <div class="w-full text-xl leading-normal text-gray-800 rounded-t md:text-2xl">
      <ul class="flex flex-wrap justify-start pt-6 -mx-3 md:pt-12 sd:mx-1 md:mx-0">
        <li class="flex flex-col flex-shrink w-1/2 px-0.5 py-1 sm:w-1/3 sm:px-1.5 sm:py-2 md:w-1/4 md:px-4 md:py-3 h-100 md:h-100 ld:h-40"
          v-for="({ url, title, date, cover, categories, hit }, index) of articleList" :key="url">
          <ArticleCard :url="url" :title="title" :date="date" :cover="cover" :categories="categories" :hit="hit"
            :count="visitObj[url] || 0" :priority="index === 0" />
        </li>
      </ul>
    </div>
    <div
      v-if="isMobile"
      class="py-5 text-center text-xs text-gray-400 dark:text-neutral-500"
    >
      {{ hasMore ? "下拉加载更多" : "没有更多了" }}
    </div>
    <div class="hidden md:flex justify-center mt-6 space-x-6 dark:text-gray-100">
      <ClientOnly>
        <button @click="prevPage()" type="button" :class="hasPrevPage
          ? 'bg-white dark:bg-zinc-800 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-zinc-800'
          : 'bg-gray-100 dark:bg-zinc-900 text-neutral-300'
          "
          class="inline-block bg-white dark:text-slate-300 shadow-md rounded px-6 pb-2 pt-2.5 text-xs font-medium uppercase leading-normal transition duration-150 ease-in-out">
          {{ !hasPrevPage ? "第一页" : "上一页" }}
        </button>
        <p class="text-center font-medium md:text-sm mt-2.5 w-12">
          <a class="inline-block underline decoration-pink-500 text-neutral-500 dark:text-neutral-500 cursor-pointer">{{
            pageKey }}</a><span class="text-neutral-900 dark:text-neutral-500">/</span><a
            class="inline-block underline decoration-indigo-500 text-neutral-500 dark:text-neutral-500 cursor-pointer">{{
              pageTotal }}</a>
        </p>
        <button type="button" :disabled="!hasNextPage" @click="nextPage()" :class="{
          'cursor-not-allowed': !hasNextPage,
          'bg-gray-100 dark:bg-zinc-900  text-neutral-300': !hasNextPage,
          'bg-white dark:bg-zinc-800 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-zinc-800 ':
            hasNextPage,
        }"
          class="inline-block bg-white rounded dark:text-slate-300 shadow-md px-6 pb-2 pt-2.5 text-xs font-medium uppercase leading-normal text-neutral-800 transition duration-150 ease-in-out">
          {{ !hasNextPage ? "结束" : "下一页" }}
        </button>
      </ClientOnly>
    </div>
  </div>
</template>