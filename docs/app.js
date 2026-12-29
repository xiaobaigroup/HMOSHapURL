(function () {
  'use strict';

  var CONFIG_URLS = [
    'https://cdn.jsdelivr.net/gh/xiaobaigroup/HMOSHapURL@main/repo_config.json',
    'https://raw.githubusercontent.com/xiaobaigroup/HMOSHapURL/main/repo_config.json',
    'https://ghfast.top/https://raw.githubusercontent.com/xiaobaigroup/HMOSHapURL/main/repo_config.json'
  ];
  var DEEP_LINK_PREFIX = 'gitbox://import';
  var CATEGORY_ORDER = ['工具', '浏览器', '影音', '串流', '动漫', '阅读', '开发'];

  var state = {
    repos: [],
    activeCategory: '全部',
    keyword: '',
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
    chips: document.getElementById('chips'),
    status: document.getElementById('status'),
    grid: document.getElementById('grid'),
    empty: document.getElementById('empty'),
    toast: document.getElementById('toast')
  };

  function toText(value) {
    return typeof value === 'string' ? value.trim() : '';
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
      category: toText(raw.category) || '其它',
      remark: toText(raw.remark)
    };
  }

  function parseRepoUrl(url) {
    try {
      var u = new URL(url);
      var host = u.hostname.replace(/^www\./, '');
      var parts = u.pathname.split('/').filter(function (p) { return p !== ''; });
      var shortName = parts.length >= 2 ? parts[0] + '/' + parts[1] : (parts[0] || host);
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
      if (state.activeCategory !== '全部' && repo.category !== state.activeCategory) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      var parsed = parseRepoUrl(repo.url);
      return (repo.label + ' ' + repo.intro + ' ' + repo.remark + ' ' +
        repo.category + ' ' + repo.url + ' ' + parsed.name).toLowerCase().indexOf(keyword) !== -1;
    });
  }

  function renderChips() {
    var categories = ['全部'];
    CATEGORY_ORDER.forEach(function (cat) {
      if (state.repos.some(function (r) { return r.category === cat; }) && categories.indexOf(cat) === -1) {
        categories.push(cat);
      }
    });
    state.repos.forEach(function (r) {
      if (categories.indexOf(r.category) === -1) {
        categories.push(r.category);
      }
    });

    els.chips.textContent = '';
    categories.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', cat === state.activeCategory ? 'true' : 'false');
      btn.textContent = cat;
      btn.addEventListener('click', function () {
        state.activeCategory = cat;
        renderChips();
        renderGrid();
      });
      els.chips.appendChild(btn);
    });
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

    var category = document.createElement('span');
    category.className = 'tag';
    category.textContent = repo.category;
    head.appendChild(category);

    if (repo.remark.indexOf('已归档') !== -1) {
      var archived = document.createElement('span');
      archived.className = 'tag tag-warn';
      archived.textContent = '已归档';
      head.appendChild(archived);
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

  function renderGrid() {
    var list = visibleRepos();
    els.grid.textContent = '';
    els.empty.hidden = list.length !== 0;
    list.forEach(function (repo) {
      els.grid.appendChild(buildCard(repo));
    });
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
    var categories = [];
    state.repos.forEach(function (r) {
      if (categories.indexOf(r.category) === -1) {
        categories.push(r.category);
      }
    });
    els.count.textContent = '收录 ' + state.repos.length + ' 个应用 · ' + categories.length + ' 个分类';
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
      state.repos = rawRepos.map(normalizeRepo).filter(function (r) { return r !== null; });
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
    renderGrid();
  });

  load();
})();
