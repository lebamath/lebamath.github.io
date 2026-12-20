---
layout: default
title: 首页 · Home
ad_lang: en
sidebar: both
---

<!--
  首页正文只放一句介绍，文章目录全部在左侧栏（见 _includes/side_nav.html）。
  中英文两句都先放在页面里，下面的脚本按 ?lang=zh|en（默认英文，与左侧栏规则一致）只显示其中一句；
  左侧栏里切换语言时会发出 'site:langchange' 事件，这里跟着切换。
-->
<p class="home-intro" data-lang="zh">这是 B 站博主 "乐吧的数学" 的官方网页。视频对应的文章都将发表在这里。已经在 B 站和 知乎上发表的文章，将逐步归集到这个网站中。</p>

<p class="home-intro" data-lang="en">This is the official website of the YouTube channel <a href="https://www.youtube.com/@leba-math" target="_blank" rel="noopener">@leba-math</a>. The articles that accompany the videos are published here.</p>

<script>
(function () {
  function show(lang) {
    Array.prototype.forEach.call(document.querySelectorAll('.home-intro'), function (p) {
      p.hidden = p.getAttribute('data-lang') !== lang;
    });
  }
  show(new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en');
  document.addEventListener('site:langchange', function (e) {
    if (e.detail && e.detail.lang) show(e.detail.lang);
  });
})();
</script>
