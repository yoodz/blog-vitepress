<!-- 列表里的文章卡片 -->
<script lang="ts">
// 模块级缓存：在组件实例之间共享，从详情页返回列表时直接展示图片，避免闪白
const loadedImageCache = new Set<string>();
</script>

<script setup lang="ts">
import { useData, withBase, useRoute, useRouter } from "vitepress";
const { frontmatter } = useData();
import { watch, nextTick, ref, onMounted, computed } from "vue";
import { getCoverAssets, getFormatNumber, formatShowDate } from "../utils";

const props = defineProps<{
  url: string;
  title: string;
  cover: string;
  date: Object;
  categories: string[];
  hit: number;
  count: number;
  // 首屏第一张封面：立即加载并提升优先级，其余懒加载
  priority?: boolean;
}>();

const hotArticleViews = 5000;
const route = useRoute();
const router = useRouter();
let timeoutHandle = null;
const imgRef = ref<HTMLImageElement | null>(null);

const imageLoaded = ref(false);
const imageError = ref(false);

const onImageLoad = () => {
  imageError.value = false;
  imageLoaded.value = true;
  loadedImageCache.add(previewImageUrl.value);
};

const onImageError = () => {
  imageError.value = true;
  imageLoaded.value = true; // 也设置图片为已加载，隐藏加载动画
};
const articleUrl = computed(() => {
  return withBase(props.url);
});
const coverAssets = computed(() => getCoverAssets(props.cover));
const previewImageUrl = computed(() => coverAssets.value.src);

// 图片之前已经加载过（例如从详情页返回），跳过骨架屏和淡入
if (loadedImageCache.has(previewImageUrl.value)) {
  imageLoaded.value = true;
}
const retryLoadImage = () => {
  // 仅首图（立即加载）需要超时兜底；懒加载图在进入视口前不会触发 load，
  // 固定超时会把它误判为失败，因此完全依赖 load/error 事件即可。
  if (!props.priority) return;
  clearTimeout(timeoutHandle);
  timeoutHandle = setTimeout(() => {
    if (!imageLoaded.value) {
      onImageError();
    }
  }, 5000);
};

const goCategory = (category: string) => {
  router.go(`?category=${category}`);
};

const hasNavQuery = computed(() => {
  // 如果url中有category或者 page 参数,则返回true
  const { searchParams } = new URL(window.location.href!);
  return searchParams.has("category") || searchParams.has("page");
});

onMounted(() => {
  // 当组件被挂载后
  nextTick(() => {
    if (imgRef.value?.complete && imgRef.value.naturalWidth > 0) {
      onImageLoad();
    }
    retryLoadImage();
  });
});
</script>

<!-- css module的用法 https://vue-loader.vuejs.org/zh/guide/css-modules.html#%E7%94%A8%E6%B3%95 -->
<template>
  <div
    class="flex flex-wrap no-underline hover:no-underline hover:rounded-t rounded-t md:h-56"
  >
      <a
        :href="articleUrl"
        class="relative w-full overflow-hidden aspect-[3/4] md:aspect-auto md:h-40 ld:h-40 bg-zinc-100 rounded-t dark:bg-neutral-900"
      >
        <img
          ref="imgRef"
          :src="coverAssets.src"
          :srcset="coverAssets.srcset"
          :sizes="coverAssets.sizes"
          width="576"
          height="324"
          :loading="priority ? 'eager' : 'lazy'"
          :fetchpriority="priority ? 'high' : undefined"
          decoding="async"
          @load="onImageLoad"
          @error="onImageError"
          :class="[
            'absolute',
            'top-0',
            'left-0',
            'object-cover',
            'w-full',
            'h-full',
            'md:w-72',
            'md:h-40',
            'duration-300',
            'ease-in',
            'rounded-t',
            {
              'opacity-0': !imageLoaded || (imageLoaded && imageError),
              'opacity-100': imageLoaded && !imageError,
            },
          ]"
        />

        <div
          v-if="!imageLoaded || imageError"
          :class="{ 'animate-pulse': !imageLoaded }"
          class="flex p-2 mt-6 space-x-4"
        >
          <span v-if="!imageError" class="relative flex w-10 h-10">
            <span
              class="absolute inline-flex w-full h-full rounded-full opacity-75 animate-ping bg-sky-100"
            ></span>
            <span
              class="relative inline-flex w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-600"
            ></span>
          </span>

          <div
            v-if="imageError"
            class="md:block w-0 h-0 mt-1 border-l-[20px] border-l-transparent border-t-[30px] border-t-slate-200 dark:border-t-slate-600 border-r-[20px] border-r-transparent"
          ></div>
          <div class="flex-1 py-1 space-y-6">
            <div
              class="h-8 rounded md:h-4 bg-slate-200 dark:bg-slate-600"
            ></div>
            <div class="space-y-3">
              <div class="grid grid-cols-3 gap-4">
                <div
                  class="h-8 col-span-2 rounded md:h-4 bg-slate-200 dark:bg-slate-600"
                ></div>
                <div
                  class="h-8 col-span-1 rounded md:h-4 bg-slate-200 dark:bg-slate-600"
                ></div>
              </div>
              <div
                class="h-8 rounded md:h-4 bg-slate-200 dark:bg-slate-600"
              ></div>
            </div>
          </div>
        </div>
      </a>
    <div class="w-full px-2 mt-1.5 md:px-6 md:mt-4">
        <a
          :href="articleUrl"
          class="h-auto text-sm antialiased font-medium text-gray-900 break-normal md:h-12 md:text-base hover:text-rose-400 dark:text-slate-200 line-clamp-2 font-fira"
        >
          {{ title }}
        </a>
    </div>
  </div>
  <div
    class="flex-none h-9 px-2 py-1.5 cursor-pointer mt-auto overflow-hidden bg-white rounded-t-none rounded-b shadow-lg dark:bg-zinc-800 md:h-12 md:px-6 md:py-3"
    @click="router.go(articleUrl)"
  >
    <div class="flex items-center justify-between">
      <p
        class="text-xs text-gray-400 dark:text-slate-400 md:text-sm"
      >
        {{ formatShowDate(date.formatShowDate) }}
      </p>
      <p
        class="text-xs text-gray-400 dark:text-slate-400 md:text-sm flex items-center justify-items-end"
      >
        <svg
          class="inline-block w-3 h-3 mr-1"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
          />
        </svg>
        <span class="artalk-pv-count" :data-page-key="url">{{ props.count }}</span>
      </p>
      <!-- 如果分类categories存在,则渲染第一个分类 -->
      <!-- <div v-if="categories" class="flex space-x-2">
        <span
          v-for="(category, index) of categories.slice(0, 1)"
          :key="index"
          @click="goCategory(category)"
          class="hidden inline-block px-2 py-0 mr-2 text-sm font-semibold text-gray-300 bg-transparent border rounded dark:text-slate-300">
          {{ category }}
        </span>
      </div> -->
    </div>
  </div>
</template>
../utils
