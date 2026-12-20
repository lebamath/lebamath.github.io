/*
 * 左侧栏目录（_includes/side_nav.html 的脚本）
 *
 * 把 .side-nav__src 里平铺的"标题 + 链接段落"（来自 chinese_version.md / english_version.md
 * 渲染出来的 HTML）整理成可折叠的目录树：
 *   标题 h1/h2/h3 -> <details class="side-nav__group">，低一级的标题嵌套在高一级里
 *   带链接的段落  -> <div class="side-nav__item">（第一个链接是文章，后面的是"视频"之类的附加链接）
 * 并且：
 *   - 高亮当前页面，并把它所在的各级分组展开；
 *   - 其余分组默认折叠，用户手动展开/折叠的状态按语言记在 localStorage；
 *   - 记住左侧栏的滚动位置，翻页后不会跳回顶部；
 *   - 首页（data-mode="both"）里，在侧栏里原地切换语言，并发出 'site:langchange' 事件通知首页正文；
 *   - 窄屏下左侧栏变成抽屉，由右下角的按钮打开。
 */
(function () {
  'use strict';

  var nav = document.getElementById('side-nav');
  if (!nav) return;

  var tree = document.getElementById('side-nav-tree');
  var toggleBtn = document.getElementById('side-nav-toggle');
  var backdrop = document.getElementById('side-nav-backdrop');
  var mode = nav.getAttribute('data-mode');

  var STATE_KEY = 'side-nav-open-v1';   // { zh: {分组路径: true}, en: {...} }，记的是"被用户展开的"分组
  var SCROLL_KEY = 'side-nav-scroll-v1';

  var LABELS = {
    zh: { expand: '全部展开', collapse: '全部折叠', home: '首页', toggle: '目录', aria: '目录' },
    en: { expand: 'Expand all', collapse: 'Collapse all', home: 'Home', toggle: 'Contents', aria: 'Contents' }
  };
  // 目录文字里的少量行内公式（$$\gamma$$ 之类）：侧栏不走 MathJax，直接换成对应的希腊字母
  var GREEK = {
    alpha: '\u03b1', beta: '\u03b2', gamma: '\u03b3', delta: '\u03b4', theta: '\u03b8',
    lambda: '\u03bb', mu: '\u03bc', sigma: '\u03c3', pi: '\u03c0', omega: '\u03c9'
  };

  var open = {};
  try { open = JSON.parse(localStorage.getItem(STATE_KEY)) || {}; } catch (e) { open = {}; }
  function saveOpen() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(open)); } catch (e) {}
  }

  function plain(text) {
    return text
      .replace(/\$\$\s*\\([a-zA-Z]+)\s*\$\$/g, function (m, name) { return GREEK[name] || m; })
      .replace(/^\.+/, '')          // 标题前面作为标记用的 "."（".返回主目录"、".GPU编程初步" 这类）不显示
      .replace(/\s+/g, ' ')
      .trim();
  }

  // 比较"是不是同一页"时抹掉 .html / .md / 末尾斜杠 / index 这些写法差异
  function normPath(p) {
    try { p = decodeURIComponent(p); } catch (e) {}
    p = p.replace(/\/index\.html?$/, '/').replace(/\.(html|md)$/, '').replace(/\/+$/, '');
    return p || '/';
  }
  var here = normPath(location.pathname);

  // ---- 把平铺的源 HTML 整理成目录树 -------------------------------------
  function buildTree(src, lang) {
    var root = document.createElement('div');
    root.className = 'side-nav__root';
    root.setAttribute('data-lang', lang);

    var stack = [{ level: 0, body: root, path: lang }];

    Array.prototype.forEach.call(src.children, function (node) {
      var m = /^H([1-6])$/.exec(node.tagName);
      if (m) {
        var level = +m[1];
        while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
        var parent = stack[stack.length - 1];
        var title = plain(node.textContent);
        var key = parent.path + '/' + title;

        var details = document.createElement('details');
        details.className = 'side-nav__group side-nav__group--' + (stack.length);
        details.setAttribute('data-key', key);
        var summary = document.createElement('summary');
        summary.className = 'side-nav__summary';
        summary.textContent = title;
        var body = document.createElement('div');
        body.className = 'side-nav__body';
        details.appendChild(summary);
        details.appendChild(body);
        parent.body.appendChild(details);
        stack.push({ level: level, body: body, path: key });
        return;
      }

      var links = node.querySelectorAll('a[href]');
      if (!links.length) return;   // 没有链接的说明文字不放进目录
      var item = document.createElement('div');
      item.className = 'side-nav__item';
      Array.prototype.forEach.call(links, function (a, i) {
        var link = document.createElement('a');
        link.href = a.getAttribute('href');
        link.textContent = plain(a.textContent);
        link.className = i === 0 ? 'side-nav__link' : 'side-nav__link side-nav__link--extra';
        item.appendChild(link);
      });
      stack[stack.length - 1].body.appendChild(item);
    });

    // 没有子内容的空分组（标题后面直接又是下一个标题、而且没有任何链接）不需要显示
    Array.prototype.forEach.call(root.querySelectorAll('.side-nav__group'), function (g) {
      g.setAttribute('data-empty', g.querySelector('.side-nav__link') ? '0' : '1');
    });
    Array.prototype.slice.call(root.querySelectorAll('.side-nav__group[data-empty="1"]')).forEach(function (g) {
      g.remove();
    });
    return root;
  }

  var roots = {};
  Array.prototype.forEach.call(tree.querySelectorAll('.side-nav__src'), function (src) {
    var lang = src.getAttribute('data-lang');
    roots[lang] = buildTree(src, lang);
    roots[lang].hidden = true;
    tree.replaceChild(roots[lang], src);
  });

  // 每种语言的目录前面加一条"首页"
  Object.keys(roots).forEach(function (lang) {
    var item = document.createElement('div');
    item.className = 'side-nav__item side-nav__item--home';
    var a = document.createElement('a');
    a.className = 'side-nav__link';
    a.href = '/index.html?lang=' + lang;
    a.textContent = LABELS[lang].home;
    item.appendChild(a);
    roots[lang].insertBefore(item, roots[lang].firstChild);
  });

  // ---- 当前页面高亮 + 展开所在分组 -----------------------------------------
  function markCurrent() {
    var found = null;
    Object.keys(roots).forEach(function (lang) {
      var map = open[lang] || {};
      Array.prototype.forEach.call(roots[lang].querySelectorAll('.side-nav__group'), function (g) {
        g.open = !!map[g.getAttribute('data-key')];
      });
      Array.prototype.forEach.call(roots[lang].querySelectorAll('.side-nav__link'), function (a) {
        if (a.parentNode.classList.contains('side-nav__item--home')) return;
        if (a.pathname && normPath(a.pathname) === here) {
          a.classList.add('is-current');
          a.setAttribute('aria-current', 'page');
          var g = a.closest('.side-nav__group');
          while (g) {            // 当前页面所在的各级分组都要展开（不写进 localStorage）
            g.open = true;
            g = g.parentNode.closest('.side-nav__group');
          }
          if (!found) found = a;
        }
      });
    });
    return found;
  }
  var current = markCurrent();

  // 用户手动展开/折叠：点 summary 之后（浏览器改完 open 属性之后）记下来
  tree.addEventListener('click', function (e) {
    var summary = e.target.closest('.side-nav__summary');
    if (!summary) return;
    var g = summary.parentNode;
    setTimeout(function () {
      var lang = g.closest('.side-nav__root').getAttribute('data-lang');
      var map = open[lang] || (open[lang] = {});
      if (g.open) { map[g.getAttribute('data-key')] = true; } else { delete map[g.getAttribute('data-key')]; }
      saveOpen();
    }, 0);
  });

  // ---- 语言 ---------------------------------------------------------------
  var activeLang = null;

  function setLang(lang) {
    if (!roots[lang]) return;
    activeLang = lang;
    Object.keys(roots).forEach(function (l) { roots[l].hidden = (l !== lang); });
    Array.prototype.forEach.call(nav.querySelectorAll('.side-nav__lang'), function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-lang') === lang);
    });
    Array.prototype.forEach.call(nav.querySelectorAll('.side-nav__tool'), function (b) {
      b.textContent = LABELS[lang][b.getAttribute('data-action')];
    });
    nav.setAttribute('aria-label', LABELS[lang].aria);
    // 只在某种语言下显示的元素（右侧栏的图书图片：data-only-lang="zh"）跟着当前语言显示/隐藏
    Array.prototype.forEach.call(document.querySelectorAll('[data-only-lang]'), function (el) {
      el.hidden = el.getAttribute('data-only-lang') !== lang;
    });
    toggleBtn.querySelector('.side-nav-toggle__label').textContent = LABELS[lang].toggle;
  }

  var initial;
  if (mode === 'both') {
    // 首页：与 index.md 里的规则保持一致（?lang=zh 显示中文，其余显示英文）
    initial = new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en';
  } else {
    initial = mode;
  }
  setLang(initial);

  if (mode === 'both') {
    document.addEventListener('site:langchange', function (e) {
      if (e.detail && e.detail.lang) setLang(e.detail.lang);
    });
    // 首页上点侧栏的语言链接：原地切换（不重新加载页面），把语言写回地址栏，并通知首页正文跟着切
    nav.addEventListener('click', function (e) {
      var a = e.target.closest('.side-nav__lang');
      if (!a) return;
      e.preventDefault();
      var lang = a.getAttribute('data-lang');
      setLang(lang);
      var url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
      document.dispatchEvent(new CustomEvent('site:langchange', { detail: { lang: lang } }));
    });
  }

  // ---- 全部展开 / 全部折叠 -------------------------------------------------
  Array.prototype.forEach.call(nav.querySelectorAll('.side-nav__tool'), function (btn) {
    btn.addEventListener('click', function () {
      var expand = btn.getAttribute('data-action') === 'expand';
      var map = open[activeLang] = {};
      Array.prototype.forEach.call(roots[activeLang].querySelectorAll('.side-nav__group'), function (g) {
        g.open = expand;
        if (expand) map[g.getAttribute('data-key')] = true;
      });
      saveOpen();
    });
  });

  // ---- 滚动位置：翻页后保持，没记录就把当前页面滚到可视区中间 ---------------
  function centerCurrent() {
    if (!current || current.offsetParent === null) return;
    var top = current.offsetTop - (tree.clientHeight - current.offsetHeight) / 2;
    tree.scrollTop = Math.max(0, top);
  }
  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY)); } catch (e) {}
  if (saved && saved.lang === activeLang && typeof saved.top === 'number') {
    tree.scrollTop = saved.top;
    // 保存的位置里看不到当前页面（比如是从首页直接搜到的）就居中显示
    if (current && current.offsetParent !== null) {
      var y = current.offsetTop - tree.scrollTop;
      if (y < 0 || y > tree.clientHeight - current.offsetHeight) centerCurrent();
    }
  } else {
    centerCurrent();
  }
  function saveScroll() {
    try { sessionStorage.setItem(SCROLL_KEY, JSON.stringify({ lang: activeLang, top: tree.scrollTop })); } catch (e) {}
  }
  window.addEventListener('pagehide', saveScroll);
  tree.addEventListener('click', function (e) { if (e.target.closest('a')) saveScroll(); });

  // ---- 窄屏抽屉 -------------------------------------------------------------
  function setDrawer(isOpen) {
    document.body.classList.toggle('side-nav-open', isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) centerCurrent();
  }
  toggleBtn.addEventListener('click', function () {
    setDrawer(!document.body.classList.contains('side-nav-open'));
  });
  backdrop.addEventListener('click', function () { setDrawer(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setDrawer(false);
  });
})();
