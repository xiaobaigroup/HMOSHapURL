(function () {
  'use strict';

  var CONFIG_URLS = [
    'https://cdn.jsdelivr.net/gh/xiaobaigroup/HMOSHapURL@main/repo_config.json',
    'https://raw.githubusercontent.com/xiaobaigroup/HMOSHapURL/main/repo_config.json',
    'https://ghfast.top/https://raw.githubusercontent.com/xiaobaigroup/HMOSHapURL/main/repo_config.json'
  ];
  var DEEP_LINK_PREFIX = 'gitbox://import';
  var TAG_ORDER = ['工具', '网络', '浏览器', '影音', '串流', '游戏', '动漫', '插画', '小说', '短剧', '阅读', '开发'];
  var PAGE_SIZES = [12, 24, 48];
  var PAGE_SIZE_KEY = 'hmos-hap-page-size';

  function loadPageSize() {
    try {
      var saved = Number(window.localStorage.getItem(PAGE_SIZE_KEY));
      if (PAGE_SIZES.indexOf(saved) !== -1) {
        return saved;
      }
    } catch (e) {
      // localStorage 不可用时走默认值
    }
    return PAGE_SIZES[0];
  }

  var state = {
    repos: [],
    activeTag: '全部',
    keyword: '',
    page: 1,
    pageSize: loadPageSize(),
    loading: true,
    error: ''
  };
  var toastTimer = null;

  var els = {
    count: document.getElementById('count'),
    updated: document.getElementById('updated'),
    importAllBtn: document.getElementById('importAllBtn'),
    copyConfigBtn: document.getElementById('copyConfigBtn'),
    search: document.getElementById('search'),
    pageSize: document.getElementById('pageSize'),
    chips: document.getElementById('chips'),
    status: document.getElementById('status'),
    grid: document.getElementById('grid'),
    empty: document.getElementById('empty'),
    pager: document.getElementById('pager'),
    toast: document.getElementById('toast'),
    backTop: document.getElementById('backTop')
  };

  /** Fisher-Yates 洗牌：每次刷新页面随机展示顺序 */
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function toText(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function normalizeTags(raw) {
    var tags = [];
    if (Array.isArray(raw.tags)) {
      raw.tags.forEach(function (t) {
        var text = toText(t);
        if (text && tags.indexOf(text) === -1) {
          tags.push(text);
        }
      });
    } else {
      // 兼容旧字段 category（单值）
      var legacy = toText(raw.category);
      if (legacy) {
        tags.push(legacy);
      }
    }
    if (tags.length === 0) {
      tags.push('其它');
    }
    return tags;
  }

  function normalizeRepo(raw) {
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    var label = toText(raw.label);
    var url = toText(raw.url);
    if (!label || !url) {
      return null;
    }
    return {
      label: label,
      url: url,
      intro: toText(raw.intro),
      tags: normalizeTags(raw),
      submittedBy: toText(raw.submittedBy),
      remark: toText(raw.remark)
    };
  }

  function parseRepoUrl(url) {
    try {
      var u = new URL(url);
      var host = u.hostname.replace(/^www\./, '');
      var parts = u.pathname.split('/').filter(function (p) { return p !== ''; });
      var shortName = parts.length >= 2 ? parts.join('/') : (parts[0] || host);
      return { host: host, name: shortName };
    } catch (e) {
      return { host: '', name: url };
    }
  }

  function deepLinkForConfig(configUrl) {
    return DEEP_LINK_PREFIX + '?config=' + encodeURIComponent(configUrl);
  }

  function deepLinkForRepo(repo) {
    return DEEP_LINK_PREFIX + '?repo=' + encodeURIComponent(repo.url) +
      '&label=' + encodeURIComponent(repo.label);
  }

  function fetchConfig() {
    var index = 0;
    function tryNext() {
      if (index >= CONFIG_URLS.length) {
        return Promise.reject(new Error('所有配置地址均无法访问'));
      }
      var url = CONFIG_URLS[index++];
      return fetch(url, { cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) {
            throw new Error('HTTP ' + res.status);
          }
          return res.json();
        })
        .catch(function () {
          return tryNext();
        });
    }
    return tryNext();
  }

  function showToast(text) {
    if (!text) {
      return;
    }
    els.toast.textContent = text;
    els.toast.classList.add('show');
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastTimer = setTimeout(function () {
      els.toast.classList.remove('show');
    }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function triggerDeepLink(link) {
    showToast('正在唤起小白盒子…');
    window.location.href = link;
  }

  function formatTime(ms) {
    if (typeof ms !== 'number' || !isFinite(ms) || ms <= 0) {
      return '';
    }
    try {
      return '更新于 ' + new Date(ms).toLocaleDateString('zh-CN');
    } catch (e) {
      return '';
    }
  }

  function visibleRepos() {
    var keyword = state.keyword.toLowerCase();
    return state.repos.filter(function (repo) {
      if (state.activeTag !== '全部' && repo.tags.indexOf(state.activeTag) === -1) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      var parsed = parseRepoUrl(repo.url);
      return (repo.label + ' ' + repo.intro + ' ' + repo.remark + ' ' +
        repo.tags.join(' ') + ' ' + repo.url + ' ' + parsed.name).toLowerCase().indexOf(keyword) !== -1;
    });
  }

  function allTags() {
    var tags = ['全部'];
    TAG_ORDER.forEach(function (tag) {
      if (state.repos.some(function (r) { return r.tags.indexOf(tag) !== -1; }) && tags.indexOf(tag) === -1) {
        tags.push(tag);
      }
    });
    state.repos.forEach(function (r) {
      r.tags.forEach(function (tag) {
        if (tags.indexOf(tag) === -1) {
          tags.push(tag);
        }
      });
    });
    return tags;
  }

  function renderChips() {
    var tags = allTags();
    els.chips.textContent = '';
    tags.forEach(function (tag) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', tag === state.activeTag ? 'true' : 'false');
      btn.textContent = tag;
      btn.addEventListener('click', function () {
        state.activeTag = tag;
        state.page = 1;
        renderChips();
        renderGrid();
      });
      els.chips.appendChild(btn);
    });
  }

  /** 状态词须位于备注开头或分隔符后（如「已归档；分支：...」），括号内转述（如「原版（不活跃）」）不触发主卡片徽标 */
  function hasRemarkStatus(remark, status) {
    var pattern = new RegExp('(^|[；;，,。\\s])' + status);
    return pattern.test(remark);
  }

  function appendLinkified(parent, text) {
    var regex = /(https?:\/\/[^\s]+)/g;
    var lastIndex = 0;
    var match;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      var a = document.createElement('a');
      a.href = match[1];
      a.textContent = match[1];
      a.target = '_blank';
      a.rel = 'noopener';
      parent.appendChild(a);
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function buildCard(repo) {
    var parsed = parseRepoUrl(repo.url);
    var card = document.createElement('article');
    card.className = 'card';

    var head = document.createElement('div');
    head.className = 'card-head';

    var title = document.createElement('h2');
    title.className = 'card-title';
    title.textContent = repo.label;
    head.appendChild(title);

    repo.tags.forEach(function (tag, index) {
      var tagEl = document.createElement('span');
      tagEl.className = index === 0 ? 'tag' : 'tag tag-secondary';
      tagEl.textContent = tag;
      head.appendChild(tagEl);
    });

    if (hasRemarkStatus(repo.remark, '已归档')) {
      var archived = document.createElement('span');
      archived.className = 'tag tag-warn';
      archived.textContent = '已归档';
      head.appendChild(archived);
    }
    if (hasRemarkStatus(repo.remark, '不活跃')) {
      var inactive = document.createElement('span');
      inactive.className = 'tag tag-warn';
      inactive.textContent = '不活跃';
      head.appendChild(inactive);
    }
    card.appendChild(head);

    if (repo.intro) {
      var intro = document.createElement('p');
      intro.className = 'card-intro';
      intro.textContent = repo.intro;
      card.appendChild(intro);
    }

    var repoLink = document.createElement('a');
    repoLink.className = 'card-repo';
    repoLink.href = repo.url;
    repoLink.target = '_blank';
    repoLink.rel = 'noopener';
    if (parsed.host) {
      var hostTag = document.createElement('span');
      hostTag.className = 'repo-host';
      hostTag.textContent = parsed.host;
      repoLink.appendChild(hostTag);
    }
    var repoName = document.createElement('span');
    repoName.textContent = parsed.name;
    repoLink.appendChild(repoName);
    card.appendChild(repoLink);

    if (repo.remark) {
      var remark = document.createElement('p');
      remark.className = 'card-remark';
      appendLinkified(remark, repo.remark);
      card.appendChild(remark);
    }

    if (repo.submittedBy) {
      var submitter = document.createElement('p');
      submitter.className = 'card-submitter';
      submitter.appendChild(document.createTextNode('上架者：'));
      if (repo.submittedBy !== '网络收录' && /^[A-Za-z0-9-]+$/.test(repo.submittedBy)) {
        var submitterLink = document.createElement('a');
        submitterLink.href = 'https://github.com/' + repo.submittedBy;
        submitterLink.textContent = repo.submittedBy;
        submitterLink.target = '_blank';
        submitterLink.rel = 'noopener';
        submitter.appendChild(submitterLink);
      } else {
        submitter.appendChild(document.createTextNode(repo.submittedBy));
      }
      card.appendChild(submitter);
    }

    var actions = document.createElement('div');
    actions.className = 'card-actions';

    var importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.className = 'btn btn-primary btn-sm';
    importBtn.textContent = '一键导入';
    importBtn.addEventListener('click', function () {
      triggerDeepLink(deepLinkForRepo(repo));
    });
    actions.appendChild(importBtn);

    var openLink = document.createElement('a');
    openLink.className = 'btn btn-sm';
    openLink.href = repo.url;
    openLink.target = '_blank';
    openLink.rel = 'noopener';
    openLink.textContent = '打开仓库';
    actions.appendChild(openLink);

    card.appendChild(actions);
    return card;
  }

  function renderPager(totalItems, totalPages) {
    els.pager.textContent = '';
    if (totalItems === 0 || totalPages <= 1) {
      els.pager.hidden = true;
      return;
    }
    els.pager.hidden = false;

    var prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'page-btn';
    prev.textContent = '上一页';
    prev.disabled = state.page <= 1;
    prev.addEventListener('click', function () {
      if (state.page > 1) {
        state.page -= 1;
        renderGrid();
        scrollToGrid();
      }
    });
    els.pager.appendChild(prev);

    for (var p = 1; p <= totalPages; p++) {
      (function (pageNo) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'page-btn';
        btn.textContent = String(pageNo);
        if (pageNo === state.page) {
          btn.setAttribute('aria-current', 'page');
        }
        btn.addEventListener('click', function () {
          if (state.page !== pageNo) {
            state.page = pageNo;
            renderGrid();
            scrollToGrid();
          }
        });
        els.pager.appendChild(btn);
      })(p);
    }

    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'page-btn';
    next.textContent = '下一页';
    next.disabled = state.page >= totalPages;
    next.addEventListener('click', function () {
      if (state.page < totalPages) {
        state.page += 1;
        renderGrid();
        scrollToGrid();
      }
    });
    els.pager.appendChild(next);
  }

  function scrollToGrid() {
    var top = els.grid.getBoundingClientRect().top + window.pageYOffset - 90;
    try {
      window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
    } catch (e) {
      window.scrollTo(0, Math.max(top, 0));
    }
  }

  function renderGrid() {
    var list = visibleRepos();
    var pageSize = state.pageSize;
    var totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (state.page > totalPages) {
      state.page = totalPages;
    }
    if (state.page < 1) {
      state.page = 1;
    }
    var start = (state.page - 1) * pageSize;
    var pageList = list.slice(start, start + pageSize);

    els.grid.textContent = '';
    els.empty.hidden = list.length !== 0;
    pageList.forEach(function (repo) {
      els.grid.appendChild(buildCard(repo));
    });
    renderPager(list.length, totalPages);
  }

  function renderStatus() {
    if (state.loading) {
      els.status.className = 'status';
      els.status.textContent = '正在加载收藏集…';
      els.status.hidden = false;
      return;
    }
    if (state.error) {
      els.status.className = 'status error';
      els.status.textContent = '';
      els.status.appendChild(document.createTextNode('加载失败：' + state.error + ' '));
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn btn-sm retry';
      retry.textContent = '重试';
      retry.addEventListener('click', load);
      els.status.appendChild(retry);
      els.status.hidden = false;
      return;
    }
    els.status.hidden = true;
  }

  function renderMeta() {
    if (state.loading) {
      els.count.textContent = '正在加载…';
      els.updated.hidden = true;
      return;
    }
    if (state.error) {
      els.count.textContent = '加载失败';
      els.updated.hidden = true;
      return;
    }
    var tags = allTags();
    els.count.textContent = '收录 ' + state.repos.length + ' 个应用 · ' + (tags.length - 1) + ' 个标签';
  }

  function load() {
    state.loading = true;
    state.error = '';
    renderStatus();
    renderMeta();
    els.importAllBtn.disabled = true;
    els.copyConfigBtn.disabled = true;
    els.importAllBtn.textContent = '正在加载…';

    fetchConfig().then(function (data) {
      var rawRepos = data && Array.isArray(data.repos) ? data.repos : [];
      state.repos = shuffle(rawRepos.map(normalizeRepo).filter(function (r) { return r !== null; }));
      state.page = 1;
      state.loading = false;
      renderStatus();
      renderMeta();
      renderChips();
      renderGrid();

      var updatedText = formatTime(data.updateTime);
      els.updated.textContent = updatedText;
      els.updated.hidden = !updatedText;

      els.importAllBtn.disabled = false;
      els.importAllBtn.textContent = '一键导入到小白盒子';
      els.copyConfigBtn.disabled = false;
    }).catch(function (err) {
      state.loading = false;
      state.error = err && err.message ? err.message : '未知错误';
      renderStatus();
      renderMeta();
      els.grid.textContent = '';
      els.empty.hidden = true;
      els.pager.hidden = true;
      els.importAllBtn.textContent = '一键导入到小白盒子';
    });
  }

  els.importAllBtn.addEventListener('click', function () {
    triggerDeepLink(deepLinkForConfig(CONFIG_URLS[0]));
  });

  els.copyConfigBtn.addEventListener('click', function () {
    copyText(CONFIG_URLS[0]).then(function (ok) {
      showToast(ok ? '已复制导入链接' : '复制失败，请手动复制：' + CONFIG_URLS[0]);
    });
  });

  els.search.addEventListener('input', function () {
    state.keyword = els.search.value.trim();
    state.page = 1;
    renderGrid();
  });

  els.pageSize.addEventListener('change', function () {
    var selected = Number(els.pageSize.value);
    if (PAGE_SIZES.indexOf(selected) === -1) {
      return;
    }
    state.pageSize = selected;
    state.page = 1;
    try {
      window.localStorage.setItem(PAGE_SIZE_KEY, String(selected));
    } catch (e) {
      // 忽略存储失败
    }
    renderGrid();
  });

  window.addEventListener('scroll', function () {
    if (window.pageYOffset > 320) {
      els.backTop.classList.add('show');
    } else {
      els.backTop.classList.remove('show');
    }
  }, { passive: true });

  els.backTop.addEventListener('click', function () {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  });

  els.pageSize.value = String(state.pageSize);
  load();
})();
