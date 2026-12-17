/* 易经六十四卦 · 离线全典 —— 前端逻辑（纯原生 JS，无任何外部请求） */
(function () {
  'use strict';
  var HEX = window.YJ_HEX, KNOW = window.YJ_KNOW;
  var BY_NO = {}, BY_BITS = {}, TRI = {};
  HEX.forEach(function (h) { BY_NO[h.no] = h; BY_BITS[h.binary] = h; TRI[h.upper.name] = h.upper; TRI[h.lower.name] = h.lower; });
  var XT = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
  var WX_ORDER = ['木', '火', '土', '金', '水'];
  var SHENG = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  var KE = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
  var POSC = ['初', '二', '三', '四', '五', '上'];
  var STAGE = ['', '事之始：宜潜伏蓄力、谨守其初。', '事之渐：居下卦之中，多主内部协作与积累。', '下卦之终、内外交接：多凶惧，须惕厉自省。', '上卦之始、近尊之位：多疑惧，宜审慎自处。', '上卦之中、尊位：多主成事与决断。', '事之终、一卦之极：物极则变，宜知退守。'];
  var DOMAINS = [
    ['overall', '人生整体', '人', '发展趋势 · 核心课题 · 内在修养 · 处世智慧'],
    ['career', '事业', '业', '发展 · 职场 · 创业 · 管理 · 合作 · 领导力'],
    ['wealth', '财运', '财', '积累 · 投资 · 收入 · 资源 · 风险 · 守与进'],
    ['love', '感情', '情', '单身 · 恋爱 · 婚姻 · 相处 · 进退'],
    ['social', '人际关系', '交', '朋友 · 家庭 · 伙伴 · 贵人 · 小人'],
    ['study', '学业与成长', '学', '学习 · 考试 · 积累 · 思维 · 自我认知'],
    ['health', '健康与身心', '身', '身心 · 节奏 · 情绪 · 休养（仅传统文化参考）'],
    ['decision', '决策与行动', '断', '进退 · 守成 · 改变 · 合作 · 机会与风险'],
    ['timing', '时间与阶段', '时', '从六爻看事情的阶段性变化']
  ];

  /* ---------------- 本地存储 ---------------- */
  var DB = {
    get: function (k, d) { try { var v = localStorage.getItem('yj_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('yj_' + k, JSON.stringify(v)); } catch (e) { } }
  };
  var S = {
    favs: {}, favLines: {}, notes: DB.get('notes', {}), history: DB.get('history', []),
    theme: DB.get('theme', 'auto'), fs: DB.get('fs', 'm'), tab: 'overview'
  };
  DB.get('favs', []).forEach(function (n) { S.favs[n] = 1; });
  DB.get('favlines', []).forEach(function (k) { S.favLines[k] = 1; });
  function saveFavs() { DB.set('favs', Object.keys(S.favs).map(Number)); }
  function saveFavLines() { DB.set('favlines', Object.keys(S.favLines)); }

  /* ---------------- 基础工具 ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1600);
  }
  function applyTheme() {
    var t = S.theme;
    if (t === 'auto') t = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    try { if (window.YJNative && window.YJNative.onTheme) window.YJNative.onTheme(t); } catch (e) { }
    var sizes = { s: '14.5px', m: '16px', l: '18px' };
    document.documentElement.style.setProperty('--fs', sizes[S.fs] || '16px');
  }
  if (window.matchMedia) {
    try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (S.theme === 'auto') applyTheme(); }); } catch (e) { }
  }
  function guaHTML(bits, cls) {
    var s = '<span class="gua ' + (cls || '') + '">';
    for (var i = bits.length - 1; i >= 0; i--) s += '<i class="ln ' + (bits[i] ? 'yang' : 'yin') + '"></i>';
    return s + '</span>';
  }
  function yinyang(bits) {
    var y = 0; bits.forEach(function (b) { y += b; });
    var arr = bits.map(function (b, i) { return ['初', '二', '三', '四', '五', '上'][i] + (b ? (i === 0 && bits.length === 6 && false ? '九' : '九') : '六'); });
    return { yang: y, yin: bits.length - y };
  }
  function lineNames(bits) {
    return bits.map(function (b, i) { return POSC[i] + (b ? '九' : '六'); }).join(' · ');
  }
  function triStr(t) { return t.name + ' ' + t.sym + ' ' + t.nature; }
  function triD(dir, t) { return dir + '：' + t.ht_dir; }

  /* ---------------- 卦变计算 ---------------- */
  function hByBits(b) { return BY_BITS[b.join('')]; }
  function flipped(h, set) { return hByBits(h.bits.map(function (v, i) { return set[i] ? 1 - v : v; })); }
  function cuoOf(h) { return hByBits(h.bits.map(function (v) { return 1 - v; })); }
  function zongOf(h) { return hByBits(h.bits.slice().reverse()); }
  function huOf(h) { var b = h.bits; return hByBits([b[1], b[2], b[3], b[2], b[3], b[4]]); }

  /* 梅花体用五行关系（上卦为用、下卦为体） */
  function tiYong(h) {
    var ti = h.lower.wuxing, yong = h.upper.wuxing;
    if (ti === yong) return { r: '比和', t: '体用比和：上下卦同气，事多顺遂，主客同心。' };
    if (SHENG[yong] === ti) return { r: '用生体', t: '用生体：外卦生内卦，得外来之助，多主吉。' };
    if (SHENG[ti] === yong) return { r: '体生用', t: '体生用：内卦生外卦，主耗泄精力、付出多而回报缓。' };
    if (KE[ti] === yong) return { r: '体克用', t: '体克用：内卦克外卦，我能制事，虽劳而有功。' };
    return { r: '用克体', t: '用克体：外卦克内卦，外力相压，多主受制，宜守。' };
  }

  /* ---------------- 六爻分析 ---------------- */
  function lineFacts(h, i) {
    var b = h.bits, yang = b[i] === 1, pos = i + 1;
    var isYangPos = pos % 2 === 1;
    var dewei = (yang === isYangPos);
    var zhong = (pos === 2 || pos === 5);
    var partner = pos <= 3 ? pos + 3 : pos - 3;
    var ying = b[partner - 1] !== b[i];
    var rels = [];
    if (i > 0) {
      var belowYang = b[i - 1] === 1;
      if (yang && !belowYang) rels.push('乘柔（阳居阴上，顺）');
      else if (!yang && belowYang) rels.push('乘刚（阴在阳上，逆）');
      else rels.push('与下邻' + (yang === belowYang ? '不比（同' + (yang ? '阳' : '阴') + '）' : '比（阴阳相邻）'));
    } else rels.push('居初，无下邻');
    if (i < 5) {
      var upYang = b[i + 1] === 1;
      if (!yang && upYang) rels.push('承阳（阴承阳，顺）');
      else if (yang && !upYang) rels.push('承阴（阳承阴，逆）');
      if (yang !== upYang) rels.push('与上邻比（阴阳相亲）'); else rels.push('与上邻不比（同' + (yang ? '阳' : '阴') + '）');
    } else rels.push('居上，无上邻');
    var inner = pos <= 3;
    var txt = [];
    txt.push('爻位：' + POSC[pos - 1] + '爻，' + (inner ? '属下卦（内卦），主内在、起始与内部之事' : '属上卦（外卦），主外在、后段与外部之事') + '。');
    txt.push('阴阳与得位：' + (yang ? '阳爻' : '阴爻') + '居' + (isYangPos ? '阳位（奇数位）' : '阴位（偶数位）') + '，' + (dewei ? '得位（当位），行事合乎其分' : '失位（不当位），所处与本性不尽相合') + '。');
    txt.push('中正：' + (zhong ? '居' + (pos === 2 ? '下卦' : '上卦') + '之中，得中' : '不居中位') + (dewei && zhong ? '，是中正之爻，最为美善。' : (zhong ? '，虽不得位而能守中，亦可取。' : '。')));
    txt.push('应：与' + POSC[partner - 1] + '爻' + (ying ? '阴阳相应（有应援，得助）' : '同为' + (yang ? '阳' : '阴') + '爻，无应（不相与，须自立）') + '。');
    txt.push('承乘比：' + rels.join('；') + '。');
    txt.push('发展阶段：' + STAGE[pos]);
    return { dewei: dewei, zhong: zhong, ying: ying, partner: partner, yang: yang, rels: rels, text: txt, inner: inner };
  }

  /* ---------------- 路由 ---------------- */
  // 回主页：替换当前历史记录，避免在卦内切换标签后返回仍停留在卦页
  function goHome() { location.replace(location.pathname + location.search + '#/home'); }
  window.YJGoHome = goHome;
  var state = { route: 'home', no: 0, tab: 'overview', kid: '', activeEl: -1, bian: { no: 0, flip: {} } };
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    var p = h.split('/').filter(Boolean);
    if (!p.length) return { route: 'home' };
    if (p[0] === 'hex' && p[1]) return { route: 'detail', no: Number(p[1]) || 1, tab: p[2] || 'overview' };
    if (p[0] === 'know') return { route: p[1] ? 'knowd' : 'know', kid: p[1] || '' };
    if (p[0] === 'search') return { route: 'search' };
    if (p[0] === 'favs') return { route: 'favs' };
    if (p[0] === 'settings') return { route: 'settings' };
    return { route: 'home' };
  }
  function render() {
    var r = parseHash();
    state.route = r.route; state.no = r.no || 0; state.tab = r.tab || 'overview'; state.kid = r.kid || '';
    if (r.route === 'detail') {
      if (state.bian.no !== state.no) state.bian = { no: state.no, flip: {} };
      state.activeEl = -1;
      if (S.history[0] !== state.no) { S.history = [state.no].concat(S.history.filter(function (n) { return n !== state.no; })).slice(0, 16); DB.set('history', S.history); }
    }
    var app = document.getElementById('app');
    var body = document.body;
    var html = '', title = '周易 · 六十四卦', sub = '离线全典', back = false;
    if (r.route === 'home') { html = viewHome(); body.classList.remove('no-nav'); }
    else if (r.route === 'detail') { var h = BY_NO[state.no]; if (!h) { location.hash = '#/home'; return; } html = viewDetail(h); title = '第' + h.no + '卦 · ' + h.full; sub = h.upper.name + '上' + h.lower.name + '下 · ' + h.name + '卦'; back = true; body.classList.add('no-nav'); }
    else if (r.route === 'know') { html = viewKnow(); title = '易学知识库'; sub = '二十个专题'; body.classList.remove('no-nav'); }
    else if (r.route === 'knowd') { var k = null; KNOW.forEach(function (x) { if (x.id === state.kid) k = x; }); if (!k) { location.hash = '#/know'; return; } html = viewKnowDetail(k); title = k.title; sub = k.cat; back = true; body.classList.remove('no-nav'); }
    else if (r.route === 'search') { html = viewSearch(); title = '搜索'; sub = '卦名 · 卦序 · 关键词'; body.classList.remove('no-nav'); }
    else if (r.route === 'favs') { html = viewFavs(); title = '收藏与笔记'; sub = '本地保存'; body.classList.remove('no-nav'); }
    else if (r.route === 'settings') { html = viewSettings(); title = '设置'; sub = '离线 · 无网络权限'; body.classList.remove('no-nav'); }
    if (app.style.transform || app.style.opacity || app.style.transition) { app.style.transition = 'none'; app.style.transform = ''; app.style.opacity = ''; }
    app.classList.remove('slide-next', 'slide-prev');
    app.innerHTML = html;
    document.getElementById('topbar').innerHTML = topbarHTML(title, sub, back);
    document.getElementById('bnav').innerHTML = bnavHTML(r.route, state.tab);
    window.scrollTo(0, 0);
    applyTheme();
    if (pendingSlide) {
      var pcls = pendingSlide === 'next' ? 'slide-next' : 'slide-prev';
      pendingSlide = null; swipe.busy = false;
      void app.offsetWidth;                     // 重启入场动画
      app.classList.add(pcls);
      clearTimeout(render._slideT);
      render._slideT = setTimeout(function () { app.classList.remove('slide-next', 'slide-prev'); }, 360);
    }
    if (r.route === 'search') { var inp = document.getElementById('searchInput'); if (inp) { inp.focus(); var v = inp.value; inp.setSelectionRange(v.length, v.length); } }
  }
  function topbarHTML(title, sub, back) {
    var themeIcon = (document.documentElement.getAttribute('data-theme') === 'dark') ? '☀' : '☾';
    if (back) {
      return '<button class="iconbtn" data-act="back" aria-label="返回">←</button>' +
        '<div class="tt"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></div>' +
        '<button class="iconbtn" data-act="theme" aria-label="切换主题">' + themeIcon + '</button>';
    }
    return '<a class="brand" href="#/home"><span class="seal">易</span><span><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span></a>' +
      '<button class="iconbtn" data-act="theme" aria-label="切换主题">' + themeIcon + '</button>';
  }
  function bnavHTML(route, tab) {
    var items = [['#/home', '卦', '卦阵', 'home'], ['#/search', '搜', '搜索', 'search'], ['#/know', '典', '知识', 'know'], ['#/favs', '藏', '收藏', 'favs'], ['#/settings', '设', '设置', 'settings']];
    var cur = route === 'detail' ? '' : route, curTab = '';
    if (route === 'search') curTab = 'search';
    var s = '<div class="in">';
    items.forEach(function (it) {
      var on = (route === 'home' && it[3] === 'home') || (route === 'know' && it[3] === 'know') || (route === 'knowd' && it[3] === 'know') || (route === it[3]);
      if (route === 'search' && it[3] === 'search') on = true;
      if (route === 'favs' && it[3] === 'favs') on = true;
      if (route === 'settings' && it[3] === 'settings') on = true;
      s += '<a href="' + it[0] + '" class="' + (on ? 'on' : '') + '"><span class="i">' + it[1] + '</span>' + it[2] + '</a>';
    });
    return s + '</div>';
  }

  /* ---------------- 首页 ---------------- */
  function viewHome() {
    var cells = '';
    // 表头：列 = 上卦（自左至右 先天序）；行 = 下卦（自上而下 先天序）
    cells += '<div class="mx-corner" title="上方为列：上卦；左侧为行：下卦"><span>上</span><span>下</span></div>';
    XT.forEach(function (t) {
      cells += '<div class="mx-colhead" title="上卦：' + t + '"><b>' + TRI[t].sym + '</b><small>' + t + '·' + TRI[t].nature + '</small></div>';
    });
    XT.forEach(function (lowName) {
      cells += '<div class="mx-rowhead" title="下卦：' + lowName + '"><b>' + TRI[lowName].sym + '</b><small>' + lowName + '</small></div>';
      XT.forEach(function (upName) {
        var h = null;
        for (var i = 0; i < HEX.length; i++) { if (HEX[i].upper.name === upName && HEX[i].lower.name === lowName) { h = HEX[i]; break; } }
        var longName = h.name.length >= 2;
        cells += '<a class="cell' + (S.favs[h.no] ? ' isfav' : '') + '" href="#/hex/' + h.no + '/overview" title="第' + h.no + '卦 ' + h.full + '（上' + upName + '下' + lowName + '）">' +
          '<span class="no">' + h.no + '</span><span class="favdot"></span>' + guaHTML(h.bits) +
          '<span class="nm' + (longName ? ' long' : '') + '">' + h.name + '</span></a>';
      });
    });
    var recent = '';
    if (S.history.length) {
      recent = '<div class="sec-title">最近浏览<span class="hint">本地记录</span></div><div class="mini-hex">' + S.history.slice(0, 8).map(function (n) { var h = BY_NO[n]; return '<a href="#/hex/' + h.no + '/overview">' + guaHTML(h.bits) + '<span><b>' + h.name + '</b><span> 第' + h.no + '卦</span></span></a>'; }).join('') + '</div>';
    }
    return '<section class="hero">' +
      '<svg class="watermark" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="2"/><path d="M50 4a46 46 0 0 0 0 92 23 23 0 0 0 0-46 23 23 0 0 1 0-46z" fill="currentColor"/><circle cx="50" cy="27" r="6" fill="var(--paper)"/><circle cx="50" cy="73" r="6" fill="currentColor"/></svg>' +
      '<h1>周易<em>·</em>六十四卦</h1><p>先 天 八 卦 方 阵 · 离 线 全 典</p>' +
      '<div class="rule">观象 · 玩辞 · 明变</div></section>' +
      '<div class="quick"><a href="#/search"><span>⌕</span>搜索卦爻</a><a href="#/know"><span>典</span>易学知识</a><a href="#/hex/' + randomNo() + '/overview"><span>卦</span>随手一卦</a></div>' +
      '<div class="matrix-box"><div class="matrix">' + cells + '</div>' +
      '<div class="legend"><span><b>列</b>（上方）为上卦</span><span><b>行</b>（左侧）为下卦</span><span>次序：乾 兑 离 震 巽 坎 艮 坤（<span class="sn">先天八卦</span>）</span><span>格内小字为<span class="sn">通行本卦序</span></span></div></div>' +
      recent +
      '<div class="note" style="margin-top:16px">本页 8×8 方阵依先天八卦（伏羲）次序排列，<b>不是</b>通行本卦序；每格由「上卦 + 下卦」唯一确定，六爻自下而上由程序按阴阳生成。点击任意一卦进入详解。</div>';
  }
  function randomNo() { return Math.floor(Math.random() * 64) + 1; }

  /* ---------------- 详情页 ---------------- */
  var TABS = [['overview', '概览'], ['life', '人生'], ['source', '资料'], ['gua', '卦辞'], ['tuan', '彖传'], ['daxiang', '大象'], ['yao', '六爻'], ['bian', '卦变'], ['xiangyi', '象意图']];
  function viewDetail(h) {
    var facts = yinyang(h.bits);
    var head = '<div class="card detail-hero">' +
      '<span class="gwrap">' + guaHTML(h.bits, 'big') + '</span>' +
      '<div class="info"><h2>' + h.name + '<small>' + h.full + ' · 第' + h.no + '卦</small></h2>' +
      '<div class="sub">上' + triStr(h.upper) + ' · 下' + triStr(h.lower) + '</div>' +
      '<div class="chips"><span class="chip acc">' + h.palace.name + '宫 · ' + h.palace.type + '卦</span><span class="chip">五行 ' + h.palace.elem + '</span><span class="chip">世' + '二三四五六'.charAt(h.palace.shi - 1) + ' 应' + '二三四五六'.charAt(h.palace.ying - 1) + '</span><span class="chip">阳' + facts.yang + ' 阴' + facts.yin + '</span></div></div>' +
      '<button class="iconbtn favline' + (S.favs[h.no] ? ' faved' : '') + '" data-act="fav" data-no="' + h.no + '" aria-label="收藏">' + (S.favs[h.no] ? '★' : '☆') + '</button></div>';
    var tabs = '<nav class="tabs">' + TABS.map(function (t) { return '<a data-tablink="1" href="#/hex/' + h.no + '/' + t[0] + '" class="' + (state.tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</nav>';
    var body = '';
    switch (state.tab) {
      case 'gua': body = tabGua(h); break;
      case 'tuan': body = tabTuan(h); break;
      case 'daxiang': body = tabDaxiang(h); break;
      case 'yao': body = tabYao(h); break;
      case 'bian': body = tabBian(h); break;
      case 'xiangyi': body = tabXiangyi(h); break;
      case 'life': body = tabLife(h); break;
      case 'source': body = tabSource(h); break;
      default: body = tabOverview(h);
    }
    return head + tabs + '<div id="tabBody">' + body + '</div>';
  }

  /* 概览 */
  function tabOverview(h) {
    var f = yinyang(h.bits);
    var ai = h.ai || { k: '', s: '', tags: [], a: '' };
    var aiCard = '<div class="card ai-card">' +
      '<div class="ai-head"><span class="ai-badge">AI</span><span class="ai-title">AI 解析总结</span><span class="ai-note">综合经传 · 象意 · 人生解读</span></div>' +
      '<div class="ai-k">' + esc(ai.k) + '</div>' +
      '<p class="ai-s">' + esc(ai.s) + '</p>' +
      '<div class="ai-tags">' + (ai.tags || []).map(function (t) { return '<span class="ai-tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="ai-a"><b>一句建议</b>' + esc(ai.a) + '</div>' +
      '<p class="ai-decl">以上内容由 AI 通读本卦经传、象意图与人生解读后综合生成，属现代参考解读，并非古人原注，也不构成任何专业建议。</p></div>';
    var kv = '';
    function add(k, v, full) { kv += '<div class="kv' + (full ? ' full' : '') + '"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; }
    add('卦名', '<b>' + h.name + '</b>（' + h.full + '）');
    add('通行本卦序', '第 ' + h.no + ' 卦');
    add('上卦', '<b>' + h.upper.name + '</b> ' + h.upper.sym + ' · ' + h.upper.nature + '（' + h.upper.virtue + '）');
    add('下卦', '<b>' + h.lower.name + '</b> ' + h.lower.sym + ' · ' + h.lower.nature + '（' + h.lower.virtue + '）');
    add('上卦象征', h.upper.nature + ' · ' + h.upper.family + ' · ' + h.upper.body + ' · ' + h.upper.animal + ' · 五行' + h.upper.wuxing);
    add('下卦象征', h.lower.nature + ' · ' + h.lower.family + ' · ' + h.lower.body + ' · ' + h.lower.animal + ' · 五行' + h.lower.wuxing);
    add('阴阳爻分布', lineNames(h.bits) + '（阳' + f.yang + ' · 阴' + f.yin + '）', true);
    add('卦象结构', (h.upper.name === h.lower.name ? '八纯卦：上下同卦，' + h.upper.name + '上' + h.lower.name + '下' : '异卦相重：上' + h.upper.name + '下' + h.lower.name) + ' · 六爻自下而上 ' + h.binary);
    add('卦宫', h.palace.name + '宫 · ' + h.palace.type + '卦（京房八宫体系）');
    add('世应', '世在' + ['初', '二', '三', '四', '五', '上'][h.palace.shi - 1] + '爻 · 应在' + ['初', '二', '三', '四', '五', '上'][h.palace.ying - 1] + '爻');
    add('五行属性', '宫五行：<b>' + h.palace.elem + '</b>（京房八宫）<br>上卦五行：' + h.upper.wuxing + ' · 下卦五行：' + h.lower.wuxing + '（八卦五行）', true);
    add('对应方位', '先天：上卦' + h.upper.xt_dir + ' / 下卦' + h.lower.xt_dir + '<br>后天：上卦' + h.upper.ht_dir + ' / 下卦' + h.lower.ht_dir, true);
    add('对应季节', '后天时令：上卦' + h.upper.ht_season + ' / 下卦' + h.lower.ht_season + '（另有汉易「卦气说」体系，口径不同，未混用）', true);
    add('对应数字', '先天数：上' + h.upper.xt_no + ' 下' + h.lower.xt_no + '<br>后天数：上' + h.upper.ht_no + ' 下' + h.lower.ht_no, true);
    add('自然现象', '上卦为' + h.upper.nature + '，下卦为' + h.lower.nature + '；合为「' + h.upper.nature + h.lower.nature + ' ' + h.name + '」之象');
    add('人物象征', '上卦 ' + h.upper.family + ' · 下卦 ' + h.lower.family);
    add('身体部位', '上卦 ' + h.upper.body + ' · 下卦 ' + h.lower.body);
    add('动物象征', '上卦 ' + h.upper.animal + ' · 下卦 ' + h.lower.animal);

    // 纳甲表
    var rows = '';
    for (var i = 5; i >= 0; i--) {
      var n = h.najia[i];
      rows += '<tr><td>' + ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][i] + '</td><td>' + (h.bits[i] ? '阳 ⚊' : '阴 ⚋') + '</td><td>' + n.ganzhi + '</td><td>' + n.elem + '</td><td class="rel ' + n.rel + '">' + n.rel + '</td><td>' + (n.shi ? '<span class="shi">世</span>' : (n.ying ? '<span class="ying">应</span>' : '')) + '</td><td>' + n.pos + '</td></tr>';
    }
    var fs = h.fushen.length ? h.fushen.map(function (x) { return '第' + x.pos + '爻伏「' + x.rel + ' ' + x.ganzhi + '」'; }).join('；') : '六亲俱全，无伏神';
    var triTable = '<table class="table"><tr><th>卦</th><th>符号</th><th>自然</th><th>德性</th><th>五行</th><th>先天数</th><th>后天数</th><th>先天位</th><th>后天位</th><th>家庭</th></tr>' +
      [h.upper, h.lower].map(function (t) { return '<tr><td><b>' + (t === h.upper ? '上卦 ' : '下卦 ') + t.name + '</b></td><td style="font-size:18px">' + t.sym + '</td><td>' + t.nature + '</td><td>' + t.virtue + '</td><td>' + t.wuxing + '</td><td>' + t.xt_no + '</td><td>' + t.ht_no + '</td><td>' + t.xt_dir + '</td><td>' + t.ht_dir + '</td><td>' + t.family + '</td></tr>'; }).join('') + '</table>';

    return aiCard + '<div class="card"><div class="sec-title" style="margin-top:0">基础信息<span class="hint">不同体系分列，不混用</span></div><div class="kvgrid">' + kv + '</div></div>' +
      '<div class="card"><div class="sec-title" style="margin-top:0">八卦结构对照<span class="hint">先天 / 后天 两套口径</span></div><div style="overflow-x:auto">' + triTable + '</div></div>' +
      '<div class="card"><div class="sec-title" style="margin-top:0">纳甲 · 六亲 · 世应<span class="hint">京房纳甲体系（程序推算）</span></div><div style="overflow-x:auto"><table class="table"><tr><th>爻位</th><th>阴阳</th><th>纳甲</th><th>五行</th><th>六亲</th><th>世应</th><th>序</th></tr>' + rows + '</table></div>' +
      '<p class="small muted" style="margin-top:8px">伏神：' + fs + '。六亲以宫五行「' + h.palace.elem + '」为我推得：同我兄弟、生我父母、我生子孙、克我官鬼、我克妻财。</p></div>' +
      '<div class="card"><div class="sec-title" style="margin-top:0">一卦提要</div><div class="quote"><small>卦辞</small>' + h.gua.head + '：' + esc(h.gua.text) + '</div>' +
      '<p class="tr"><b>本卦主题：</b>' + esc(h.life.theme) + '　<b>卦势：</b>' + esc(h.life.tone) + '</p>' +
      '<p class="tr" style="margin-top:4px">' + esc(h.life.gist) + '</p>' +
      '<div class="btnrow" style="justify-content:flex-start;margin-top:10px"><a class="btn" href="#/hex/' + h.no + '/xiangyi">看象意图 →</a><a class="btn" href="#/hex/' + h.no + '/yao">读六爻 →</a><a class="btn" href="#/hex/' + h.no + '/life">人生解读 →</a></div></div>';
  }

  /* 卦辞 */
  function tabGua(h) {
    var words = h.gua.text.replace(/[，。；！？、]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 2; });
    var kw = words.slice(0, 8).map(function (w) { return '<span class="chip">' + esc(w) + '</span>'; }).join('');
    return '<div class="card"><span class="label">卦辞原文</span><div class="quote"><small>' + h.gua.head + '</small>' + esc(h.gua.text) + '</div>' +
      '<p class="small muted">底本：维基文库《周易》校勘本（据四部丛刊宋刊王弼本核校），原文未作改动。</p></div>' +
      '<div class="card"><span class="label">现代白话</span><p class="tr">' + esc(h.gua.tr || '（暂无译文）') + '</p><span class="src-tag">白话译文来源：yj.wiki 六十四卦详解</span></div>' +
      '<div class="card"><span class="label">逐句要义</span><p class="tr">' + esc(h.life.gist) + '</p>' +
      '<p class="tr" style="margin-top:6px"><b>卦辞所揭示的整体趋势：</b>' + esc(h.life.tone) + '。' + esc(h.life.strategy) + '</p></div>' +
      '<div class="card"><span class="label">关键词（原文要语）</span><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px">' + kw + '</div>' +
      '<p class="small muted" style="margin-top:8px">关键词直接取自卦辞原文，避免以后人术语替代经文。</p></div>' +
      '<div class="card"><span class="label">文字背后的哲学思想</span><p class="tr"><b>核心主题：</b>' + esc(h.life.theme) + '。</p><p class="tr" style="margin-top:6px">' + esc(h.life.watch) + '</p><p class="small muted" style="margin-top:8px">以上为「本应用整理的综合解读」，非经传原文。</p></div>';
  }

  /* 彖传 */
  function tabTuan(h) {
    var up = h.upper, low = h.lower;
    var combo = up.name === low.name ? '上下皆' + up.name + '，' + up.name + '为' + up.nature + '、为' + up.virtue + '，重' + up.name + '之象' :
      '上卦' + up.name + '（' + up.nature + '、' + up.virtue + '），下卦' + low.name + '（' + low.nature + '、' + low.virtue + '）；' + up.nature + '在上而' + low.nature + '在下';
    return '<div class="card"><span class="label">彖传原文</span><div class="quote"><small>彖曰</small>' + esc(h.tuan.text) + '</div><p class="small muted">底本：维基文库《周易》校勘本。</p></div>' +
      '<div class="card"><span class="label">白话翻译</span><p class="tr">' + esc(h.tuan.tr || '（暂无译文）') + '</p><span class="src-tag">白话译文来源：yj.wiki 六十四卦详解</span></div>' +
      '<div class="card"><span class="label">逐句解读（分段串讲）</span><p class="tr">' + esc(h.life.gist) + '</p>' +
      '<p class="tr" style="margin-top:6px"><b>彖传与卦辞的关系：</b>彖传逐层解释卦名之义、卦辞之断，并以卦体（上下卦之象）与卦德（刚柔之性）说明「何以如此」。本卦卦名为「' + h.name + '」，卦辞断为「' + esc(h.life.tone) + '」，彖传所揭的核心即在「' + esc(h.life.theme) + '」。</p></div>' +
      '<div class="card"><span class="label">对上下卦组合的解释</span><p class="tr">' + esc(combo) + '。' + esc(h.xiangyi.chain) + '</p>' +
      '<p class="tr" style="margin-top:6px"><b>彖传核心思想：</b>' + esc(h.life.theme) + '。</p><p class="small muted" style="margin-top:8px">上下卦组合为程序按卦象自动推演；串讲为本应用整理。</p></div>';
  }

  /* 大象 */
  function tabDaxiang(h) {
    var up = h.upper, low = h.lower;
    var scene = up.name === low.name ? '两' + up.name + '相重：' + up.sym + ' ' + up.sym + '，' + up.nature + '象重叠' : '上' + up.sym + ' ' + up.nature + '、下' + low.sym + ' ' + low.nature + '，' + up.nature + '在' + low.nature + '上（' + up.nature + '下' + low.nature + '）';
    return '<div class="card"><span class="label">大象传原文</span><div class="quote"><small>象曰</small>' + esc(h.daxiang.text) + '</div><p class="small muted">底本：维基文库《周易》校勘本。</p></div>' +
      '<div class="card"><span class="label">白话翻译</span><p class="tr">' + esc(h.daxiang.tr || '（暂无译文）') + '</p><span class="src-tag">白话译文来源：yj.wiki 六十四卦详解</span></div>' +
      '<div class="card"><span class="label">上下卦组合形成的自然现象</span><p class="tr">' + esc(scene) + '。大象传据此自然之象，引出君子效法之道。</p></div>' +
      '<div class="card"><span class="label">古人提炼的处世智慧</span><p class="tr">' + esc(h.life.strategy) + '</p><p class="tr" style="margin-top:6px">' + esc(h.life.watch) + '</p></div>' +
      '<div class="card"><span class="label">对现代生活的启示</span><p class="tr">' + esc(h.life.d.overall) + '</p><p class="small muted" style="margin-top:8px">以上「处世智慧」「现代启示」为本应用整理，非经传原文。</p></div>';
  }

  /* 六爻 */
  function tabYao(h) {
    var cards = h.lines.map(function (ln, i) {
      var idx = Math.min(i, 5);
      var fx = lineFacts(h, idx);
      var key = h.no + '-' + i;
      var on = !!S.favLines[key];
      var isYong = ln.title.indexOf('用') === 0;
      var meta = isYong ? '<span class="chip">用爻（乾坤专有）</span>' : '<span class="chip acc">' + ln.title + '</span><span class="chip">' + (fx.yang ? '阳爻' : '阴爻') + '</span><span class="chip">' + (fx.dewei ? '得位' : '失位') + '</span><span class="chip">' + (fx.zhong ? '得中' : '不中') + '</span><span class="chip">' + (fx.ying ? '有应（' + POSC[fx.partner - 1] + '）' : '无应') + '</span>';
      var open = (i === 0) ? ' open' : '';
      return '<details class="yao-card"' + open + '><summary><span class="t">' + ln.title + '</span><span class="tx">' + esc(ln.text) + '</span><span class="arrow">▸</span></summary>' +
        '<div class="yao-body"><div class="yao-meta">' + meta + '<button class="fav-star' + (on ? ' on' : '') + '" data-act="favline" data-key="' + key + '" aria-label="收藏此爻">' + (on ? '★' : '☆') + '</button></div>' +
        '<div class="lbl">爻辞原文</div><div class="quote">' + esc(ln.title) + '：' + esc(ln.text) + '</div>' +
        '<div class="lbl">白话译文</div><p class="tr">' + esc(ln.tr || '（原站缺此条译文）') + '</p>' +
        '<div class="lbl">小象传原文</div><p class="tr" style="font-family:var(--kai);font-size:16.5px;color:var(--ink)">《象》曰：' + esc(ln.xiang) + '</p>' +
        '<div class="lbl">小象白话</div><p class="tr">' + esc(ln.xiang_tr || '（暂无译文）') + '</p>' +
        '<div class="lbl">' + (isYong ? '用爻说明' : '爻位与关系分析') + '</div><div class="ana">' + (isYong ? '<p>「' + ln.title + '」不系于某一爻位，' + (h.no === 1 ? '是乾卦六爻皆阳、全卦皆动（老阳变阴）时共同取用的通例，讲刚健到极处须能谦退不争：' : '是坤卦六爻皆阴、全卦皆动（老阴变阳）时共同取用的通例，讲柔顺到极处须能守正有终：') + '「' + esc(ln.text) + '」。</p>' : fx.text.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('')) + '</div>' +
        '<div class="lbl">' + (isYong ? '在整卦中的意义' : '在整卦发展中的意义') + '</div><div class="ana"><p>' + esc(isYong ? ('用九、用六只系于乾坤两卦，提示读卦不可拘泥于单一爻位，而要看全卦之德：' + (h.no === 1 ? '群阳并进而不为先，则吉。' : '群阴顺承而能守正，则利。') + '宜与本卦「' + h.life.theme + '」的主题对看。') : stageSense(h, idx, ln)) + '</p></div>' +
        '</div></details>';
    }).join('');
    return '<div class="card flat" style="display:flex;gap:14px;align-items:center"><span class="yao-strip">' + guaHTML(h.bits, 'mid') + '</span><div><b class="kai" style="font-size:18px;letter-spacing:.08em">六爻自下而上</b><p class="small muted">' + lineNames(h.bits) + '<br>由上至下阅读为：' + h.bits.slice().reverse().map(function (b, k) { return ['上', '五', '四', '三', '二', '初'][k] + (b ? '九' : '六'); }).join('、') + '。点击各爻卡片展开完整解释；★ 可收藏单条爻辞。</p></div></div>' + cards;
  }
  function stageSense(h, i, ln) {
    var fx = lineFacts(h, i);
    var s = '此爻处' + ['初', '二', '三', '四', '五', '上'][i] + '位，' + (fx.inner ? '为内卦之' + ['初', '中', '终'][i] + '，事在自身与内部' : '为外卦之' + ['初', '中', '终'][i - 3] + '，事在外部与后段') + '。' + STAGE[i + 1];
    if (fx.ying) s += '与' + POSC[fx.partner - 1] + '爻相应，内外有情，所谋可有呼应。'; else s += '与' + POSC[fx.partner - 1] + '爻无应，须靠自己站稳。';
    if (h.lines.length === 7) s = '乾坤二卦多用九、用六：此爻为全部六阳爻（或六阴爻）共用的通则，' + s;
    return s + '读此爻宜与本卦「' + h.life.theme + '」的主题对看。';
  }

  /* 卦变 */
  function bianInner(h) {
    var fl = state.bian.flip;
    var res = flipped(h, fl);
    var keys = Object.keys(fl).filter(function (k) { return fl[k]; });
    var changed = keys.length;
    var arrows = '', origHtml = '', newHtml = '';
    // 本卦（点击切换）
    var rows = '';
    for (var i = 5; i >= 0; i--) {
      var f = !!fl[i];
      rows += '<button class="ln ' + (h.bits[i] ? 'yang' : 'yin') + '" data-act="flip" data-i="' + i + '" title="' + h.lines[i].title + '：点击切换阴阳" style="' + (f ? 'color:var(--accent);' : '') + '"></button>';
    }
    var resBits = res.bits;
    // 结果（变卦）显示
    var resGua = '';
    for (var j = 5; j >= 0; j--) resGua += '<span class="ln ' + (resBits[j] ? 'yang' : 'yin') + '" style="width:84px;height:9px;display:block;position:relative;' + (resBits[j] ? 'background:currentColor' : 'background:linear-gradient(90deg,currentColor 0 41%,transparent 41% 59%,currentColor 59% 100%)') + '"></span>';
    var board = '<div class="bian-board">' +
      '<div class="bian-gua"><div style="display:flex;flex-direction:column;gap:7px;align-items:center;cursor:pointer" title="点击爻位切换阴阳（本卦）">' + rows + '</div><span class="bian-cap">本卦 · ' + h.name + '（点击爻线切换）</span></div>' +
      '<span class="bian-arrow">→</span>' +
      '<div class="bian-gua"><span class="gua big" style="gap:5px">' + resGua + '</span><span class="bian-cap">' + (changed ? '之卦 · ' + res.name : '未变（同本卦）') + '</span></div></div>';
    var toText = changed ? ('第' + res.no + '卦 · ' + res.full) : ('尚未变爻，仍为第' + h.no + '卦 · ' + h.full);
    var meta = changed ? ('上' + res.upper.name + '（' + res.upper.nature + '）下' + res.lower.name + '（' + res.lower.nature + '） · ' + res.palace.name + '宫' + res.palace.type + '卦 · 世' + ['初', '二', '三', '四', '五', '上'][res.palace.shi - 1] + '应' + ['初', '二', '三', '四', '五', '上'][res.palace.ying - 1] + ' · ' + res.life.theme) : '点击上方任一爻线，即按「老变少不变」翻转该爻阴阳，实时重算变卦。';
    var single = h.lines.slice(0, 6).map(function (ln, i) {
      var t = flipped(h, (function () { var o = {}; o[i] = 1; return o; })());
      var on = (changed === 1 && fl[i]);
      return '<button class="qb' + (on ? ' on' : '') + '" data-act="flip1" data-i="' + i + '"><b data-i="' + i + '">' + ln.title + '</b><span>之</span><b>' + t.name + '</b><span>第' + t.no + '卦</span></button>';
    }).join('');
    return board +
      '<div class="bian-res"><div class="from">' + (changed ? '本卦 ' + h.name + ' 之 ' + res.name + ' · 变爻 ' + changed + ' 位（' + keys.sort().map(function (k) { return h.lines[k].title; }).join('、') + '）' : '本卦 ' + h.name + ' · 静卦') + '</div><div class="to">' + h.name + (changed ? '<em>之</em>' + res.name : '') + '</div><div class="meta">' + esc(toText) + '</div><div class="meta">' + esc(meta) + '</div></div>' +
      '<div class="btnrow"><button class="btn" data-act="bian-reset">重置</button><button class="btn" data-act="bian-cuo">全爻皆变（错卦）</button><button class="btn" data-act="bian-zong">倒置（综卦）</button></div>' +
      '<div class="sec-title" style="margin:16px 0 4px;font-size:13.5px">单爻变卦速查<span class="hint">点击即变</span></div><div class="quick-bian">' + single + '</div>';
  }
  function tabBian(h) {
    var cuo = cuoOf(h), zong = zongOf(h), hu = huOf(h);
    function mini(tag, x, desc) {
      return '<div class="card flat" style="flex:1;min-width:150px;margin:0"><span class="label">' + tag + '</span><div style="display:flex;align-items:center;gap:10px">' + guaHTML(x.bits, 'mid') + '<div><b class="kai" style="font-size:19px;letter-spacing:.08em">' + x.name + '</b><div class="small muted">第' + x.no + '卦 · ' + x.full + '</div></div></div><p class="small muted" style="margin-top:6px">' + desc + '</p></div>';
    }
    return '<div class="card"><div class="sec-title" style="margin-top:0">交互式六爻变卦<span class="hint">按真实阴阳计算</span></div><div id="bianBox">' + bianInner(h) + '</div>' +
      '<p class="note" style="margin-top:12px">规则：《周易》占法以老阳（九）、老阴（六）为动爻，动则阳变阴、阴变阳；本页不预存答案，每次点击都由六位阴阳实时翻转并查表得出之卦，可随心组合多爻同变。图片版「主卦 · 互卦 · 错卦 · 综卦」与「纳甲图」附于下方。</p></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">' + mini('错卦（六爻尽变）', cuo, '六爻阴阳全部反转，是互为相反的一面。') + mini('综卦（上下倒置）', zong, '全卦倒置 180°，换位而观。') + mini('互卦（2–4 爻 / 3–5 爻）', hu, '取二三四爻为下互、三四五爻为上互，察卦中潜藏之象。') + '</div>' +
      '<div class="card"><span class="label">本卦关系图（主卦 · 互卦 · 错卦 · 综卦）</span><figure class="fig" style="margin-top:6px"><img loading="lazy" src="' + h.images.relations + '" alt="' + h.name + '卦 主互错综关系图"></figure><p class="figcap">图源：yj.wiki 六十四卦详解文章配图（现代表格化卦变关系图，非古籍古图）。</p></div>' +
      '<div class="card"><span class="label">纳甲六亲世应图（京房纳甲）</span><figure class="fig" style="margin-top:6px"><img loading="lazy" src="' + h.images.najia + '" alt="' + h.name + '卦 纳甲图"></figure><p class="figcap">图源：yj.wiki 文章配图；纳甲六亲以宫五行为「我」推得。上方「概览」页附有程序重排的文字表，可对照。</p></div>';
  }

  /* 象意图 */
  function tabXiangyi(h) {
    var xy = h.xiangyi, u = h.upper, l = h.lower;
    var pins = xy.els.map(function (e, i) { return '<button class="pin" data-act="pin" data-i="' + i + '" style="left:' + (e.x * 100) + '%;top:' + (e.y * 100) + '%" aria-label="' + esc(e.n) + '">' + (i + 1) + '</button>'; }).join('');
    var els = xy.els.map(function (e, i) {
      return '<div class="el-card" data-el="' + i + '"><span class="n">' + (i + 1) + '</span><div class="c"><div class="hd"><b>' + esc(e.n) + '</b><span class="pos">' + esc(e.pos) + '</span></div><p class="mean">' + esc(e.m) + '</p><p class="role">' + esc(e.r) + '</p></div></div>';
    }).join('');
    var steps =
      ['上卦：' + u.name + ' ' + u.sym + '｜为' + u.nature + '，德为「' + u.virtue + '」，五行属' + u.wuxing + '，在人为' + u.family + '、在身为' + u.body + '、为' + u.animal + '。',
       '下卦：' + l.name + ' ' + l.sym + '｜为' + l.nature + '，德为「' + l.virtue + '」，五行属' + l.wuxing + '、在人为' + l.family + '、在身为' + l.body + '、为' + l.animal + '。',
       '万物类象：由上下两卦的类象各取数端——自然取' + u.nature + '与' + l.nature + '，动物取' + u.animal + '与' + l.animal + '，人体取' + u.body + '与' + l.body + '，人物取' + u.family + '与' + l.family + '，器物取' + u.xt_dir + '、' + l.xt_dir + '所示之方位物事，再与卦名「' + h.name + '」之义相合。',
       '爻位阴阳动静：六爻自下而上为 ' + h.binary.replace(/1/g, '⚊').replace(/0/g, '⚋') + '（阳' + yinyang(h.bits).yang + '阴' + yinyang(h.bits).yin + '）；世在' + ['初', '二', '三', '四', '五', '上'][h.palace.shi - 1] + '爻、应在' + ['初', '二', '三', '四', '五', '上'][h.palace.ying - 1] + '爻。阳主动、主外显，阴主静、主内含；由初至上，是事情由隐到显、由内到外的过程。',
       '组合成画面的事件：' + xy.chain,
       '联系经传：卦辞「' + esc(h.gua.text) + '」，大象「' + esc(h.daxiang.text) + '」——画面所绘，正是把这两句所揭示的卦德与人事，落在具体的人物、动物、器物与场景之中。'];
    var stepTitles = ['析上卦', '析下卦', '放诸万物类象', '爻位、阴阳、动静', '合为画面事件', '回证卦辞 · 大象'];
    var stepTags = ['《说卦传》取象', '《说卦传》取象', '传统八卦万物类象', '《周易》爻位体例', '本应用据画面与经传推演', '《周易》经传本义'];
    var stepsHtml = steps.map(function (s, i) { return '<div class="step"><h4>' + stepTitles[i] + ' <span class="tag">· ' + stepTags[i] + '</span></h4><p>' + esc(s) + '</p></div>'; }).join('');
    var ty = tiYong(h);
    // 经传对应
    var lines = h.lines.slice(0, 6);
    var corr = '<div class="corr">' +
      '<div class="ci"><div class="h">卦辞 · 卦德总纲</div><div class="q">' + h.gua.head + '：' + esc(h.gua.text) + '</div><p class="small muted" style="margin-top:4px">' + esc(h.life.tone) + '，与象意图整体氛围相应。</p></div>' +
      '<div class="ci"><div class="h">大象 · 观象取法</div><div class="q">' + esc(h.daxiang.text) + '</div><p class="small muted" style="margin-top:4px">画面取象的最高依据：由自然之象引出人事之则。</p></div>' +
      '<div class="ci"><div class="h">初爻 · 事之始</div><div class="q">' + esc(lines[0].title) + '：' + esc(lines[0].text) + '</div></div>' +
      '<div class="ci"><div class="h">上爻 · 事之终</div><div class="q">' + esc(lines[5].title) + '：' + esc(lines[5].text) + '</div></div></div>';
    var schools = [
      ['《周易》经传本义', '经传本义', '卦辞断为「' + h.life.tone + '」，大象言「' + esc(h.daxiang.text) + '」。本义一路重在卦德与人事之训：' + h.life.gist + ' 读此卦，先取其德，再观其变。'],
      ['传统八卦万物类象', '取象派', '以《说卦》为纲：上' + u.name + '为' + u.nature + '、为' + u.family + '、为' + u.animal + '；下' + l.name + '为' + l.nature + '、为' + l.family + '、为' + l.animal + '。' + xy.chain + ' 本应用象意图的逐元素解读即依此口径推演。'],
      ['汉易象数 · 京房八宫纳甲', '京房体系', '本卦属' + h.palace.name + '宫' + h.palace.type + '卦，宫五行' + h.palace.elem + '，世在' + ['初', '二', '三', '四', '五', '上'][h.palace.shi - 1] + '爻、应在' + ['初', '二', '三', '四', '五', '上'][h.palace.ying - 1] + '爻；纳甲初爻' + h.najia[0].ganzhi + '（' + h.najia[0].rel + '）、上爻' + h.najia[5].ganzhi + '（' + h.najia[5].rel + '）。此派以世应、六亲、纳甲论吉凶，与义理派读法并行不悖。'],
      ['梅花易数（体用生克）', '梅花体系', '若依梅花体用：下卦' + l.name + '（' + l.wuxing + '）为体、上卦' + u.name + '（' + u.wuxing + '）为用，' + ty.r + '——' + ty.t + ' 梅花家更重「体用比和则吉」，并以动爻所在卦为用卦，临事先看体用五行生克。']
    ].map(function (s) { return '<div class="school"><div class="sh"><b>' + s[0] + '</b><span class="chip plain">' + s[1] + '</span></div><p>' + esc(s[2]) + '</p></div>'; }).join('');
    return '<div class="card"><div class="xy-head"><h3>' + esc(xy.title) + '</h3><p class="small muted">' + h.full + ' · 传统象意图谱（现代绘制）</p>' +
      '<div class="xy-badges"><span class="chip acc">现代象意图 · 非古籍原图</span><span class="chip">64 卦独立配图</span><span class="chip">逐元素解读</span></div></div></div>' +
      '<div class="figwrap" id="xyFig"><img src="' + h.images.xiangyi + '" alt="' + h.name + '卦 象意图（现代绘制）">' + pins + '</div>' +
      '<p class="hintline">点击图中朱色圆点，或点击下方条目，查看该元素的取象解读</p>' +
      '<div class="sec-title">图像出处与说明</div><div class="card"><div class="kvgrid stack">' +
      '<div class="kv"><span class="k">图名</span><span class="v">' + esc(xy.title) + '（本应用据画面所拟）</span></div>' +
      '<div class="kv"><span class="k">所属</span><span class="v">易经百科 yj.wiki · 六十四卦象意图（每卦一图）</span></div>' +
      '<div class="kv"><span class="k">性质</span><span class="v"><b>现代绘制</b>的具象卦象图，非古籍扫描件</span></div>' +
      '<div class="kv"><span class="k">年代</span><span class="v">2023–2024 年随文发布，作者未署名</span></div>' +
      '<div class="kv"><span class="k">是否扫描件</span><span class="v">否；是否修复：否（原图使用）</span></div>' +
      '<div class="kv"><span class="k">使用状态</span><span class="v">原站公开配图，仅作学习研究引用</span></div>' +
      '<div class="kv full"><span class="k">说明</span><span class="v">画面以古人物、动物、器物、建筑、场景具象演绎卦象与爻辞，风格近明清线描木刻。本应用<b>不将现代绘制图冒充古代传世图像</b>；若某卦日后取得可靠公版古籍插图，可另立「古籍原图」栏与之并列。</span></div>' +
      '</div></div>' +
      '<div class="sec-title">画面元素标注<span class="hint">' + xy.els.length + ' 个元素</span></div><div class="el-list" id="elList">' + els + '</div>' +
      '<div class="sec-title">卦象组合推导<span class="hint">六步 · 可视化</span></div><div class="card"><div class="steps">' + stepsHtml + '</div><p class="small muted" style="margin-top:4px">第 5 步为对图意的整体把握；具体每一元素的对应，请以「元素标注」中的说明为准，未明者不作强解。</p></div>' +
      '<div class="sec-title">与卦辞、爻辞、大象传的对应</div>' + corr +
      '<div class="sec-title">不同流派的解释对比<span class="hint">并列呈现，不强行合一</span></div>' + schools +
      '<p class="note">口径说明：以上四路读法分属不同体系——《周易》经传本义属义理一路；八卦类象、京房纳甲属象数一路；梅花体用另成系统。同一卦在不同体系中取象不同是正常现象，本应用只并列，不混为唯一答案。</p>';
  }

  /* 人生 */
  function tabLife(h) {
    var L = h.life;
    var pros = L.pros.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var cons = L.cons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var cards = DOMAINS.map(function (d) {
      return '<div class="domain"><div class="dh"><span class="ic">' + d[2] + '</span><b>' + d[1] + '</b><small>' + d[3] + '</small></div><div class="db">' + esc(L.d[d[0]]) + '</div></div>';
    }).join('');
    var basis = L.basis.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
    return '<div class="card life-head"><span class="tone">卦势 · ' + esc(L.tone) + '</span><h3>' + esc(L.theme) + '</h3><p>' + esc(L.gist) + '</p></div>' +
      '<div class="card"><span class="label">行动总纲</span><p class="tr">' + esc(L.strategy) + '</p>' +
      '<div class="pc" style="margin-top:10px"><div class="col pro"><h5>有利条件</h5><ul>' + pros + '</ul></div><div class="col con"><h5>不利条件</h5><ul>' + cons + '</ul></div></div>' +
      '<p class="tr" style="margin-top:10px"><b>需要注意：</b>' + esc(L.watch) + '</p>' +
      '<div class="label" style="margin-top:12px">经典依据</div><div class="basis">' + basis + '</div></div>' +
      '<div class="sec-title">九大领域解读<span class="hint">依卦爻辞 · 彖象 · 卦德逐卦撰写</span></div>' + cards +
      '<p class="note">说明：以上人生领域解读为本应用在卦爻辞、彖传、大象传、上下卦组合基础上的<b>现代整理与引申</b>，属「开发者整理的综合解读」，不是经传原文，也不是命运预测。「健康与身心」仅作传统文化象征性参考，<b>不能替代医学诊断与治疗</b>。</p>';
  }

  /* 资料 */
  function kvList(arr) {
    if (!arr || !arr.length) return '<p class="small muted">（原文未收此节）</p>';
    return '<div class="kvgrid">' + arr.map(function (x) { return '<div class="kv"><span class="k">' + esc(x.k || '') + '</span><span class="v">' + esc(x.v) + '</span></div>'; }).join('') + '</div>';
  }
  function paraList(arr) { return (arr || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(''); }
  function acc(title, count, inner, open) {
    return '<details class="acc"' + (open ? ' open' : '') + '><summary>' + title + (count ? '<span class="n">' + count + '</span>' : '') + '</summary><div class="ab">' + inner + '</div></details>';
  }
  function tabSource(h) {
    var y = h.yj;
    var jq = y.jinqian || {};
    var ct = y.chuantong || [];
    var chIntro = ct.filter(function (x) { return !x.k; }).map(function (x) { return '<p>' + esc(x.v) + '</p>'; }).join('');
    var chItems = ct.filter(function (x) { return x.k; });
    var noteVal = S.notes[h.no] || '';
    var html = '';
    html += acc('六十四金钱课', '', '<p class="q">' + esc(jq['主卦断'] || '') + '</p><p>' + esc(jq['断曰'] || '') + '</p>', false);
    html += acc('梅花易数断', '', kvList(y.meihua), false);
    html += acc('《断易天机》解', '', paraList(y.duanyi), false);
    html += acc('北宋易学家邵雍解', '', paraList(y.shaoyong), false);
    html += acc('台湾国学大儒傅佩荣解', '', kvList(y.fupeirong), false);
    html += acc('传统卦象解说', '', chIntro + (chItems.length ? kvList(chItems) : ''), false);
    var z = y.zhang || [];
    var zIntro = z.filter(function (x) { return !x.k; }).map(function (x) { return '<p>' + esc(x.v) + '</p>'; }).join('');
    var zItems = z.filter(function (x) { return x.k; });
    html += acc('台湾张铭仁解卦', '', zIntro + (zItems.length ? kvList(zItems) : ''), false);
    html += acc('综合评点', '', paraList(y.zonghe), false);

    return '<div class="card"><span class="label">本卦资料构成与来源</span><div class="kvgrid stack">' +
      '<div class="kv"><span class="k">经传原文</span><span class="v">卦辞、彖传、大象、爻辞、小象、文言（乾坤）：维基文库《周易》校勘本</span></div>' +
      '<div class="kv"><span class="k">白话译文</span><span class="v">卦辞·彖·大象·六爻·小象译文：yj.wiki「' + esc(h.yj_title) + '」</span></div>' +
      '<div class="kv"><span class="k">传统解说</span><span class="v">金钱课、梅花易数断、断易天机、邵雍、傅佩荣、张铭仁、传统卦象解说、综合评点：同上</span></div>' +
      '<div class="kv"><span class="k">象意图</span><span class="v">yj.wiki 六十四卦象意图（现代绘制，非古籍原图）</span></div>' +
      '<div class="kv"><span class="k">人生解读</span><span class="v">本应用逐卦独立撰写（开发者整理）</span></div>' +
      '<div class="kv"><span class="k">数据校验</span><span class="v">卦序·卦画·八宫·世应·纳甲由程序计算并断言校验</span></div>' +
      '</div><p class="small muted" style="margin-top:8px">传统解说中部分内容带占卜色彩或措辞俚俗，属原站资料原貌，仅供了解不同流派的说法，不代表本应用立场；请理性看待。</p></div>' +
      '<div class="sec-title">传统易学各家解说<span class="hint">来源：yj.wiki（简体转写）</span></div>' + html +
      '<div class="card" style="margin-top:14px"><span class="label">个人笔记（仅保存在本机）</span><textarea class="note-area" id="noteArea" placeholder="记下你对本卦的体会、疑问或引用……">' + esc(noteVal) + '</textarea><div class="notebar"><button class="btn solid" data-act="note-save" data-no="' + h.no + '">保存笔记</button><small id="noteStat">' + (noteVal ? '已保存 · ' + noteVal.length + ' 字' : '尚未填写') + '</small></div></div>';
  }

  /* ---------------- 知识库 ---------------- */
  function viewKnow() {
    var cats = []; KNOW.forEach(function (k) { if (cats.indexOf(k.cat) < 0) cats.push(k.cat); });
    var html = '<div class="card flat"><p class="tr">易学知识库共 <b>' + KNOW.length + '</b> 个专题，涵盖卦图、阴阳五行、干支、河图洛书、爻位体例、互错综变与象数义理两大方向。每个专题均列：基础概念 · 经典出处 · 白话解释 · 具体案例 · 与六十四卦的联系。不同学派口径分别注明。</p></div>';
    cats.forEach(function (c) {
      html += '<div class="sec-title">' + c + '</div><div class="mini-hex" style="flex-direction:column;align-items:stretch;gap:8px">' +
        KNOW.filter(function (k) { return k.cat === c; }).map(function (k) { return '<a href="#/know/' + k.id + '" style="justify-content:space-between"><span><b>' + k.title + '</b></span><span>›</span></a>'; }).join('') + '</div>';
    });
    return html;
  }
  function viewKnowDetail(k) {
    var idx = 0; KNOW.forEach(function (x, i) { if (x.id === k.id) idx = i; });
    var prev = KNOW[(idx - 1 + KNOW.length) % KNOW.length], next = KNOW[(idx + 1) % KNOW.length];
    return '<div class="card"><div class="chips"><span class="chip acc">' + k.cat + '</span><span class="chip">专题 ' + (idx + 1) + ' / ' + KNOW.length + '</span></div><h2 style="font-family:var(--kai);font-size:24px;letter-spacing:.1em;margin:10px 0 4px">' + k.title + '</h2>' +
      '<span class="label" style="margin-top:12px">基础概念</span><p class="tr">' + esc(k.concept) + '</p>' +
      '<span class="label" style="margin-top:14px">经典出处</span><p class="tr" style="font-family:var(--kai);font-size:15.5px;color:var(--ink)">' + esc(k.source) + '</p>' +
      '<span class="label" style="margin-top:14px">白话解释</span><p class="tr">' + esc(k.plain) + '</p>' +
      '<span class="label" style="margin-top:14px">具体案例</span><p class="tr">' + esc(k.case) + '</p>' +
      '<span class="label" style="margin-top:14px">与六十四卦的联系</span><p class="tr">' + esc(k.link) + '</p></div>' +
      '<div class="btnrow" style="justify-content:space-between"><a class="btn" href="#/know/' + prev.id + '">‹ ' + prev.title + '</a><a class="btn" href="#/know/' + next.id + '">' + next.title + ' ›</a></div>';
  }

  /* ---------------- 搜索 ---------------- */
  function matchHex(h, q) {
    if (!q) return true;
    if (/^\d+$/.test(q)) return Number(q) === h.no;
    var hay = [h.name, h.full, '第' + h.no + '卦', h.upper.name + '上' + h.lower.name + '下', h.gua.text, h.gua.tr, h.tuan.text, h.daxiang.text, h.daxiang.tr,
      h.life.theme, h.life.tone, h.life.gist, h.life.strategy, h.life.watch].join('\n');
    h.lines.forEach(function (l) { hay += '\n' + l.title + ' ' + l.text + ' ' + l.tr + ' ' + l.xiang + ' ' + l.xiang_tr; });
    Object.keys(h.life.d).forEach(function (k) { hay += '\n' + h.life.d[k]; });
    h.xiangyi.els.forEach(function (e) { hay += '\n' + e.n + ' ' + e.m; });
    h.yj.chuantong.forEach(function (x) { hay += '\n' + (x.k || '') + x.v; });
    var qq = q.toLowerCase();
    return qq.split(/\s+/).every(function (t) { return hay.toLowerCase().indexOf(t) >= 0; });
  }
  function snippet(h, q) {
    if (!q) return h.life.gist;
    if (/^\d+$/.test(q)) return h.full + ' · ' + h.upper.name + '上' + h.lower.name + '下 · ' + h.life.theme;
    var fields = [['卦辞', h.gua.text], ['卦辞白话', h.gua.tr], ['大象', h.daxiang.text], ['卦义', h.life.gist]];
    h.lines.forEach(function (l) { fields.push([l.title + '爻辞', l.text]); fields.push([l.title + '译文', l.tr]); fields.push([l.title + '小象', l.xiang]); });
    Object.keys(h.life.d).forEach(function (k) { fields.push(['人生解读', h.life.d[k]]); });
    h.xiangyi.els.forEach(function (e) { fields.push(['象意图·' + e.n, e.m]); });
    var hit = null;
    fields.forEach(function (f) { if (!hit && f[1] && f[1].toLowerCase().indexOf(q.toLowerCase()) >= 0) hit = f; });
    if (!hit) return h.life.gist;
    var i = hit[1].toLowerCase().indexOf(q.toLowerCase());
    var s = Math.max(0, i - 16), e = Math.min(hit[1].length, i + q.length + 26);
    return '【' + hit[0] + '】' + (s > 0 ? '…' : '') + hit[1].slice(s, e) + (e < hit[1].length ? '…' : '');
  }
  var sq = { q: '', up: 'all', low: 'all' };
  function searchResults() {
    var q = sq.q.trim();
    var list = HEX.filter(function (h) { return (sq.up === 'all' || h.upper.name === sq.up) && (sq.low === 'all' || h.lower.name === sq.low) && matchHex(h, q); });
    if (!list.length) return { n: 0, html: '<div class="empty"><span class="big">未找到相应卦爻</span>试试卦名（如「屯」）、卦序（如「3」）或关键词（如「建侯」「潜龙」）；也可放宽上下卦筛选。</div>' };
    var html = list.map(function (h) {
      var sn = esc(snippet(h, q));
      if (q) sn = sn.split(esc(q)).join('<mark>' + esc(q) + '</mark>');
      return '<a class="res" href="#/hex/' + h.no + '/overview">' + guaHTML(h.bits, 'mid') + '<div class="b"><div class="t"><b>' + h.name + '</b><span>第' + h.no + '卦 · ' + h.full + '</span><span class="chip">上' + h.upper.name + ' 下' + h.lower.name + '</span></div><div class="snip">' + sn + '</div></div></a>';
    }).join('');
    return { n: list.length, html: '<p class="small muted" style="margin:2px 2px 10px">共 ' + list.length + ' 条结果' + (q ? '，匹配词：' + esc(q) : '（按上下卦筛选）') + '</p>' + html };
  }
  function viewSearch() {
    function opts(id, cur) { return '<option value="all">全部</option>' + XT.map(function (t) { return '<option value="' + t + '"' + (cur === t ? ' selected' : '') + '>' + t + ' ' + TRI[t].sym + ' ' + TRI[t].nature + '</option>'; }).join(''); }
    var r = searchResults();
    return '<div class="searchbox"><span style="color:var(--ink-3)">⌕</span><input id="searchInput" type="search" placeholder="搜卦名、卦序、卦爻辞、译文、人生解读…" value="' + esc(sq.q) + '" autocomplete="off"></div>' +
      '<div class="filters"><label>上卦</label><select id="fUp">' + opts('up', sq.up) + '</select><label>下卦</label><select id="fLow">' + opts('low', sq.low) + '</select><button class="btn" data-act="search-clear">清空条件</button></div>' +
      '<div class="sec-title">卦名 · 卦序 · 关键词速查</div><div id="resBox">' + r.html + '</div>';
  }

  /* ---------------- 收藏 ---------------- */
  function viewFavs() {
    var favNos = Object.keys(S.favs).map(Number).sort(function (a, b) { return a - b; });
    var favsHtml = favNos.length ? favNos.map(function (n) {
      var h = BY_NO[n];
      return '<a class="res" href="#/hex/' + h.no + '/overview">' + guaHTML(h.bits, 'mid') + '<div class="b"><div class="t"><b>' + h.name + '</b><span>第' + h.no + '卦 · ' + h.full + '</span></div><div class="snip">' + esc(h.life.theme) + ' · ' + esc(h.life.gist) + '</div></div><span class="x" data-act="fav" data-no="' + h.no + '" title="取消收藏">★</span></a>';
    }).join('') : '<div class="empty"><span class="big">还没有收藏的卦</span>在任意卦的详情页右上角点击 ☆ 即可收藏。</div>';
    var lineKeys = Object.keys(S.favLines).sort();
    var linesHtml = lineKeys.length ? lineKeys.map(function (k) {
      var p = k.split('-'), h = BY_NO[Number(p[0])], ln = h && h.lines[Number(p[1])];
      if (!ln) return '';
      return '<div class="favline-item"><div><a href="#/hex/' + h.no + '/yao"><div class="q"><b class="kai">' + h.name + '·' + ln.title + '</b>　' + esc(ln.text) + '</div></a><div class="s">' + esc(ln.tr || '').slice(0, 46) + (ln.tr && ln.tr.length > 46 ? '…' : '') + '</div></div><button class="x" data-act="favline" data-key="' + k + '" title="取消收藏">★</button></div>';
    }).join('') : '<div class="empty"><span class="big">还没有收藏的爻辞</span>在「六爻」页展开任一爻，点击 ☆ 收藏它。</div>';
    var hist = S.history.length ? '<div class="mini-hex">' + S.history.map(function (n) { var h = BY_NO[n]; return '<a href="#/hex/' + h.no + '/overview">' + guaHTML(h.bits) + '<span><b>' + h.name + '</b><span> 第' + h.no + '卦</span></span></a>'; }).join('') + '</div>' : '<div class="empty">暂无浏览记录。</div>';
    var noteNos = Object.keys(S.notes).filter(function (k) { return S.notes[k]; }).sort();
    var notesHtml = noteNos.length ? noteNos.map(function (k) { var h = BY_NO[Number(k)]; return '<a class="favline-item" href="#/hex/' + h.no + '/source" style="display:flex"><div><div class="q"><b class="kai">' + h.name + '卦</b> 笔记</div><div class="s">' + esc(S.notes[k].slice(0, 80)) + (S.notes[k].length > 80 ? '…' : '') + '</div></div><span class="x">›</span></a>'; }).join('') : '<div class="empty">还没有笔记，可在卦详情「资料」页底部填写并保存。</div>';
    return '<div class="sec-title" style="margin-top:4px">收藏的卦<span class="hint">' + favNos.length + ' 卦</span></div>' + favsHtml +
      '<div class="sec-title">收藏的爻辞<span class="hint">' + lineKeys.length + ' 条</span></div>' + linesHtml +
      '<div class="sec-title">最近浏览<span class="hint">最多 16 条</span></div>' + hist +
      '<div class="sec-title">我的笔记<span class="hint">' + noteNos.length + ' 条</span></div>' + notesHtml +
      '<p class="note">以上收藏、收藏的爻辞、浏览记录与笔记全部保存在本机浏览器（localStorage），不上传、不同步，清除浏览器数据会一并清除。</p>';
  }

  /* ---------------- 设置 ---------------- */
  function viewSettings() {
    function seg(name, items, cur) { return '<div class="seg">' + items.map(function (it) { return '<button data-act="set" data-k="' + name + '" data-v="' + it[0] + '" class="' + (cur === it[0] ? 'on' : '') + '">' + it[1] + '</button>'; }).join('') + '</div>'; }
    return '<div class="card"><span class="label">外观</span>' +
      '<div class="setrow"><div class="k">主题模式<small>' + (S.theme === 'auto' ? '当前跟随系统' : (S.theme === 'dark' ? '当前深色' : '当前浅色')) + '</small></div>' + seg('theme', [['light', '浅色'], ['dark', '深色'], ['auto', '跟随系统']], S.theme) + '</div>' +
      '<div class="setrow"><div class="k">正文字号<small>全文阅读字号</small></div>' + seg('fs', [['s', '小'], ['m', '中'], ['l', '大']], S.fs) + '</div></div>' +
      '<div class="card"><span class="label">数据</span>' +
      '<div class="setrow"><div class="k">本地数据<small>收藏 ' + Object.keys(S.favs).length + ' 卦 · 爻 ' + Object.keys(S.favLines).length + ' 条 · 笔记 ' + Object.keys(S.notes).filter(function (k) { return S.notes[k]; }).length + ' 条 · 浏览记录 ' + S.history.length + ' 条</small></div><button class="btn" data-act="wipe">清除全部本地数据</button></div></div>' +
      '<div class="card"><span class="label">关于本应用</span><p class="tr"><b>周易 · 六十四卦 离线全典</b>（本地网页版 v1.0.2）</p>' +
      '<p class="tr" style="margin-top:6px">纯本地运行的单页应用：不联网、无请求、无账号、无追踪、无广告。所有数据与图片都在本文件夹内，断网或飞行模式下可完整使用。<br>手势：首页板块与卦内板块均可左右滑动切换，跟随手指、松手回弹；桌面端可用 ← → 方向键。</p>' +
      '<div class="label" style="margin-top:12px">内容来源</div><p class="tr small">· 经传原文：维基文库《周易》校勘本（开源整理，已核校）<br>· 白话译文与传统诸家解说：yj.wiki（易经百科）六十四卦详解<br>· 象意图、互错综关系图、纳甲图：yj.wiki（现代绘制 / 表格图）<br>· 象意元素解读、人生九领域、知识库：本应用整理撰写<br>· AI 解析总结（概览置顶）：由 AI 综合本卦经传、象意图与人生解读生成，仅供参考<br>· 卦序、八宫、世应、纳甲六亲、互错综、变卦：程序计算</p>' +
      '<div class="label" style="margin-top:12px">声明</div><p class="tr small">本应用为传统文化学习工具。人生解读为义理引申，「AI 解析总结」由模型自动生成、可能存在疏漏或偏差，均不构成医疗、法律、投资等专业建议；占断类内容仅作了解，请勿迷信。</p></div>';
  }

  /* ---------------- 手势：左右滑动切换 ---------------- */
  var SECTIONS = [['home', '#/home'], ['search', '#/search'], ['know', '#/know'], ['favs', '#/favs'], ['settings', '#/settings']];
  var pendingSlide = null;
  var swipe = { x: 0, y: 0, t: 0, lock: 0, dx: 0, active: false, ignore: false, busy: false, timer: 0 };
  function appEl() { return document.getElementById('app'); }
  function tabIndex(t) { for (var i = 0; i < TABS.length; i++) if (TABS[i][0] === t) return i; return 0; }
  function sectionIndex(r) { if (r === 'knowd') return 2; for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i][0] === r) return i; return -1; }
  function knowIndex() { for (var i = 0; i < KNOW.length; i++) if (KNOW[i].id === state.kid) return i; return -1; }
  function canGo(dir) {
    if (state.route === 'detail') { var i = tabIndex(state.tab) + dir; return i >= 0 && i < TABS.length; }
    if (state.route === 'knowd') return KNOW.length > 1;
    var si = sectionIndex(state.route);
    return si >= 0 && si + dir >= 0 && si + dir < SECTIONS.length;
  }
  function goBySwipe(dir) {
    pendingSlide = dir > 0 ? 'next' : 'prev';
    if (state.route === 'detail') {
      location.replace('#/hex/' + state.no + '/' + TABS[tabIndex(state.tab) + dir][0]);
    } else if (state.route === 'knowd') {
      var i = knowIndex(); if (i < 0) { pendingSlide = null; swipe.busy = false; return; }
      location.hash = '#/know/' + KNOW[(i + dir + KNOW.length) % KNOW.length].id;
    } else {
      var si = sectionIndex(state.route) + dir;
      if (si < 0 || si >= SECTIONS.length) { pendingSlide = null; swipe.busy = false; return; }
      location.hash = SECTIONS[si][1];
    }
  }
  function resetAppMotion() {
    var a = appEl(); if (!a) return;
    a.style.transition = 'none'; a.style.transform = ''; a.style.opacity = '';
  }
  // 松手未达阈值：带回弹地滑回原位
  function snapBack() {
    var a = appEl(); if (!a) return;
    a.classList.remove('slide-next', 'slide-prev');
    a.style.transition = 'transform .3s cubic-bezier(.2,.85,.3,1), opacity .3s ease';
    a.style.transform = 'translate3d(0,0,0)';
    a.style.opacity = '1';
    clearTimeout(swipe.timer);
    swipe.timer = setTimeout(function () { resetAppMotion(); }, 330);
  }
  // 达到阈值：先顺势滑出，再由 render 让新板块自另一侧滑入
  function commitSwipe(dir) {
    var a = appEl(); if (!a) return;
    swipe.busy = true;
    a.classList.remove('slide-next', 'slide-prev');
    a.style.transition = 'transform .14s cubic-bezier(.45,0,.75,.35), opacity .14s ease-in';
    a.style.transform = 'translate3d(' + (dir > 0 ? -54 : 54) + 'px,0,0)';
    a.style.opacity = '0.18';
    clearTimeout(swipe.timer);
    swipe.timer = setTimeout(function () { goBySwipe(dir); }, 120);
  }
  // 拖动跟手：内容随手指位移并带阻尼，到边界时更「拉不动」
  function swipeXform(dx) {
    var a = appEl(); if (!a) return;
    var dir = dx < 0 ? 1 : -1;
    var k = canGo(dir) ? 0.38 : 0.12;
    var tx = Math.max(-36, Math.min(36, dx * k));
    a.classList.remove('slide-next', 'slide-prev');
    a.style.transition = 'none';
    a.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,0,0)';
    a.style.opacity = String((1 - Math.min(Math.abs(tx) / 340, 0.1)).toFixed(3));
  }
  document.addEventListener('touchstart', function (ev) {
    if (ev.touches.length !== 1) { swipe.active = false; swipe.ignore = true; return; }
    if (swipe.busy) { swipe.active = false; return; }
    var t = ev.target, ignore = false;
    if (t && t.closest) {
      if (t.closest('input,textarea,select,[data-noswipe]')) ignore = true;
      else {
        var el = t;
        while (el && el !== document.body) {
          var cs = getComputedStyle(el);
          if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 4) { ignore = true; break; }
          el = el.parentElement;
        }
      }
    }
    swipe.active = true; swipe.ignore = ignore; swipe.lock = 0; swipe.dx = 0;
    clearTimeout(swipe.timer);
    if (ignore) return;
    swipe.x = ev.touches[0].clientX; swipe.y = ev.touches[0].clientY; swipe.t = Date.now();
  }, { passive: true });
  document.addEventListener('touchmove', function (ev) {
    if (!swipe.active || swipe.ignore || ev.touches.length !== 1) return;
    var dx = ev.touches[0].clientX - swipe.x, dy = ev.touches[0].clientY - swipe.y;
    swipe.dx = dx;
    if (!swipe.lock) {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      swipe.lock = Math.abs(dx) > Math.abs(dy) * 1.12 ? 1 : 2;   // 1 = 横向，2 = 纵向滚动
    }
    if (swipe.lock === 1) {
      if (ev.cancelable) ev.preventDefault();
      swipeXform(dx);
    }
  }, { passive: false });
  function endSwipe(ev) {
    if (!swipe.active) return;
    swipe.active = false;
    if (swipe.ignore || swipe.lock !== 1) return;
    var ct = ev.changedTouches && ev.changedTouches[0];
    var dx = ct ? ct.clientX - swipe.x : swipe.dx;
    var dy = ct ? ct.clientY - swipe.y : 0;
    var dt = Date.now() - swipe.t;
    var dir = dx < 0 ? 1 : -1;
    var horiz = Math.abs(dx) > Math.abs(dy) * 1.05;
    var fast = dt <= 240 && Math.abs(dx) >= 22;          // 轻快一拂
    var far = dt <= 1100 && Math.abs(dx) >= 50;          // 稳稳拖过一半
    if (horiz && (fast || far) && canGo(dir)) commitSwipe(dir);
    else snapBack();
  }
  document.addEventListener('touchend', endSwipe, { passive: true });
  document.addEventListener('touchcancel', function () {
    if (!swipe.active) return;
    swipe.active = false;
    if (swipe.lock === 1) snapBack();
  }, { passive: true });
  // 桌面端 / 外接键盘：左右方向键切换，与滑动手势同一逻辑
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    var tg = ev.target;
    if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
    var dir = ev.key === 'ArrowRight' ? 1 : -1;
    if (canGo(dir)) { ev.preventDefault(); goBySwipe(dir); }
  });

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', function (ev) {
    // 卦内板块切换：用 replace 替换当前记录，不在历史里堆积
    var tl = ev.target.closest ? ev.target.closest('a[data-tablink]') : null;
    if (tl) { ev.preventDefault(); var th = tl.getAttribute('href'); if (th) location.replace(th); return; }
    var t = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'back') {
      ev.preventDefault();
      // 在 APK 内交给原生返回逻辑（卦页 → 主页并清空历史）；浏览器内直接替换为 #/home
      if (window.YJNative && window.YJNative.back) { try { window.YJNative.back(); return; } catch (e) { } }
      if (state.route === 'detail') { goHome(); return; }
      if (history.length > 1) history.back(); else goHome(); return;
    }
    if (act === 'theme') { ev.preventDefault(); S.theme = (document.documentElement.getAttribute('data-theme') === 'dark') ? 'light' : 'dark'; DB.set('theme', S.theme); applyTheme(); render(); return; }
    if (act === 'fav') {
      ev.preventDefault();
      var no = Number(t.getAttribute('data-no'));
      if (S.favs[no]) delete S.favs[no]; else { S.favs[no] = 1; toast('已收藏 · 第' + no + '卦 ' + BY_NO[no].name); }
      saveFavs(); render(); return;
    }
    if (act === 'favline') {
      ev.preventDefault();
      var key = t.getAttribute('data-key');
      if (S.favLines[key]) { delete S.favLines[key]; toast('已取消收藏'); } else { S.favLines[key] = 1; toast('已收藏此爻'); }
      saveFavLines();
      var star = t.classList.contains('fav-star') ? t : null;
      if (star) { star.classList.toggle('on', !!S.favLines[key]); star.textContent = S.favLines[key] ? '★' : '☆'; }
      else render();
      return;
    }
    if (act === 'pin') { ev.preventDefault(); activateEl(Number(t.getAttribute('data-i')), true); return; }
    if (act === 'set') { var k = t.getAttribute('data-k'), v = t.getAttribute('data-v'); S[k] = v; DB.set(k, v); applyTheme(); render(); return; }
    if (act === 'wipe') {
      if (confirm('确定清除全部本地数据？（收藏、爻辞收藏、笔记、浏览记录，不可恢复）')) {
        ['favs', 'favlines', 'notes', 'history'].forEach(function (k) { try { localStorage.removeItem('yj_' + k); } catch (e) { } });
        S.favs = {}; S.favLines = {}; S.notes = {}; S.history = []; toast('已清除本地数据'); render();
      }
      return;
    }
    if (act === 'search-clear') { sq.q = ''; sq.up = 'all'; sq.low = 'all'; var inp = document.getElementById('searchInput'); if (inp) inp.value = ''; var fu = document.getElementById('fUp'), fl = document.getElementById('fLow'); if (fu) fu.value = 'all'; if (fl) fl.value = 'all'; refreshRes(); return; }
    if (act === 'bian-reset') { state.bian.flip = {}; refreshBian(); return; }
    if (act === 'bian-cuo') { var f = {}; for (var i = 0; i < 6; i++) f[i] = 1; state.bian.flip = f; refreshBian(); return; }
    if (act === 'bian-zong') {
      // 倒置：综卦 = 六爻逆序，等价于把第 i 爻换成原卦第 (5-i) 爻；直接以其 bits 与新本卦对照翻转
      var h = BY_NO[state.no]; var zg = zongOf(h); var nf = {};
      for (var j = 0; j < 6; j++) { if (zg.bits[j] !== h.bits[j]) nf[j] = 1; }
      state.bian.flip = nf; refreshBian(); return;
    }
    if (act === 'flip') {
      var idx = Number(t.getAttribute('data-i'));
      if (state.bian.flip[idx]) delete state.bian.flip[idx]; else state.bian.flip[idx] = 1;
      refreshBian(); return;
    }
    if (act === 'flip1') {
      var b = ev.target.closest('[data-i]'); var ii = Number(b.getAttribute('data-i'));
      var hh = BY_NO[state.no]; var same = (Object.keys(state.bian.flip).length === 1 && state.bian.flip[ii]);
      state.bian.flip = {}; if (!same) state.bian.flip[ii] = 1;
      refreshBian(); return;
    }
    if (act === 'note-save') {
      var area = document.getElementById('noteArea'); var no2 = Number(t.getAttribute('data-no'));
      S.notes[no2] = area.value; DB.set('notes', S.notes);
      var st = document.getElementById('noteStat'); if (st) st.textContent = area.value ? '已保存 · ' + area.value.length + ' 字' : '已清空';
      toast('笔记已保存到本机'); return;
    }
  });
  function refreshBian() {
    var box = document.getElementById('bianBox'); if (!box) return;
    box.innerHTML = bianInner(BY_NO[state.no]);
  }
  function refreshRes() {
    var box = document.getElementById('resBox'); if (!box) return;
    box.innerHTML = searchResults().html;
  }
  function activateEl(i, fromPin) {
    state.activeEl = i;
    var pins = document.querySelectorAll('#xyFig .pin');
    pins.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    var cards = document.querySelectorAll('#elList .el-card');
    cards.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    var card = document.querySelector('#elList .el-card[data-el="' + i + '"]');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'searchInput') { sq.q = ev.target.value; refreshRes(); }
  });
  document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.id === 'fUp') { sq.up = ev.target.value; refreshRes(); }
    if (ev.target && ev.target.id === 'fLow') { sq.low = ev.target.value; refreshRes(); }
  });
  window.addEventListener('hashchange', render);
  /* 启动 */
  applyTheme();
  if (!location.hash) location.hash = '#/home';
  render();
})();
