/* Discover: dependency-free progressive enhancement. */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  let toastTimer;
  function toast(message) {
    const el = $('.toast'); if (!el) return;
    el.textContent = message; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
  }
  let saved = [];
  try { const value = JSON.parse(localStorage.getItem('dh-saved') || '[]'); saved = Array.isArray(value) ? [...new Set(value.filter(id => Number.isInteger(id) && id > 0))].slice(0,100) : []; } catch (_) { /* Storage can be disabled. */ }
  const savedUrl = () => { const url = new URL(DH.home); url.searchParams.set('saved','1'); if (saved.length) url.searchParams.set('ids', saved.join(',')); return url.href; };
  function renderBookmarks() {
    $$('[data-bookmark]').forEach(button => {
      const active = saved.includes(Number(button.dataset.bookmark));
      button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
      button.title = active ? '取消收藏' : '收藏到当前浏览器';
      const label = $('span', button); if (label) label.textContent = active ? '已收藏' : '收藏';
    });
    $$('.saved-count').forEach(el => { el.textContent = String(saved.length); });
    $$('[data-saved-link]').forEach(el => { el.href = savedUrl(); });
  }
  renderBookmarks();
  const currentUrl = new URL(location.href);
  if (currentUrl.searchParams.has('saved') && !currentUrl.searchParams.has('ids') && saved.length) location.replace(savedUrl());
  $$('[data-bookmark]').forEach(button => button.addEventListener('click', () => {
    const id = Number(button.dataset.bookmark), removing = saved.includes(id);
    const next = removing ? saved.filter(value => value !== id) : [id,...saved].slice(0,100);
    try { localStorage.setItem('dh-saved', JSON.stringify(next)); } catch (_) { toast('浏览器禁止本地存储，未能保存收藏。'); return; }
    saved = next; renderBookmarks(); toast(removing ? '已取消收藏' : '已收藏，可在左侧「我的收藏」查看');
    if (currentUrl.searchParams.has('saved') && removing) location.assign(savedUrl());
  }));
  window.addEventListener('storage', event => { if (event.key === 'dh-saved') { try { const value=JSON.parse(event.newValue || '[]'); saved=Array.isArray(value)?value.filter(Number.isInteger).slice(0,100):[];renderBookmarks(); } catch (_) {} } });
  const root = document.documentElement;
  const colorScheme = $('meta[name="color-scheme"]');
  const themeToggle = $('[data-theme-toggle]');
  const modes = ['system', 'light', 'dark'];
  const modeLabels = { system: '跟随系统', light: '浅色', dark: '深色' };
  function nextTheme() {
    return modes[(modes.indexOf(root.dataset.theme) + 1) % modes.length];
  }
  function labelTheme() {
    if (!themeToggle) return;
    const label = '外观：' + modeLabels[root.dataset.theme] + '，切换为' + modeLabels[nextTheme()];
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
  }
  labelTheme();
  themeToggle?.addEventListener('click', () => {
    const mode = nextTheme();
    root.dataset.theme = mode;
    if (colorScheme) colorScheme.content = mode === 'system' ? 'light dark' : mode;
    try { localStorage.setItem('dh-theme', mode); } catch (_) {}
    labelTheme();
  });

  const mobileNav = $('.mobile-nav');
  const mobileToggle = $('.mobile-toggle');
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileNav?.open && mobileNav.getClientRects().length) {
      mobileNav.open = false;
      mobileToggle.focus();
    }
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
      const search = $('#header-s'); if (search && search.getClientRects().length) {event.preventDefault();search.focus();}
    }
  });
  document.addEventListener('click', event => {
    if (mobileNav?.open && !mobileNav.contains(event.target)) mobileNav.open = false;
  });
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('链接已复制，可以粘贴到微信或其他应用。'); }
    catch (_) { window.prompt('复制以下内容：', text); }
  }
  $$('[data-copy]').forEach(button => button.addEventListener('click', () => copy(button.dataset.copy)));
  const shareDialog = $('#dh-share-dialog');
  let shareTrigger;
  $$('[data-share]').forEach(button => button.addEventListener('click', event => {
    if (!shareDialog || typeof shareDialog.showModal !== 'function' ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (shareDialog.open) return;
    shareTrigger=button;
    const url=encodeURIComponent(button.dataset.url),title=encodeURIComponent(button.dataset.title);
    const links={weibo:`https://service.weibo.com/share/share.php?url=${url}&title=${title}`,qq:`https://connect.qq.com/widget/shareqq/index.html?url=${url}&title=${title}`,qzone:`https://sns.qzone.qq.com/cgi-bin/qzshare/cgi_qzshare_onekey?url=${url}&title=${title}`,x:`https://twitter.com/intent/tweet?url=${url}&text=${title}`,telegram:`https://t.me/share/url?url=${url}&text=${title}`};
    $$('[data-share-network]',shareDialog).forEach(a=>{a.href=links[a.dataset.shareNetwork];});
    $('[data-share-title]',shareDialog).textContent=button.dataset.title;
    $('[data-share-copy]',shareDialog).onclick=()=>copy(button.dataset.url);
    $('[data-share-wechat]',shareDialog).onclick=()=>copy(button.dataset.url);
    shareDialog.showModal();document.body.classList.add('has-share-dialog');
  }));
  shareDialog?.addEventListener('close', () => {
    document.body.classList.remove('has-share-dialog');
    shareTrigger?.focus();
  });
  if (shareDialog && typeof shareDialog.showModal === 'function' && !('closedBy' in shareDialog)) {
    shareDialog.addEventListener('click', event => {
      if (event.target !== shareDialog) return;
      const bounds = shareDialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) shareDialog.close();
    });
  }
  function adAccessUrl(value) {
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) ? url : null;
    } catch (_) { return null; }
  }

  function adAccessUrlKey(url) {
    return url.host.replace(/^www\./, '') + url.pathname.replace(/\/+$/, '') + url.search;
  }

  function adAccessLinkDetails(link) {
    const href = adAccessUrl(link.href);
    const text = link.textContent.trim();
    const outbound = Boolean(href && href.origin === location.origin && /\/go\/?$/.test(href.pathname) && href.searchParams.has('_'));
    // The old outbound format often shows the destination as the link text.
    const displayedUrl = outbound && /^(?:https?:\/\/|www\.)\S+$/i.test(text)
      ? adAccessUrl(text.replace(/^www\./i, 'https://www.')) : null;
    return { href, text, outbound, target: displayedUrl || href };
  }

  function adAccessMatchesHost(url, domains) {
    const host = url?.hostname.replace(/\.$/, '');
    return !!host && domains.some(domain => host === domain || host.endsWith('.' + domain));
  }

  function adAccessPreviousLabel(link) {
    let previous = link.previousSibling;
    while (previous && !previous.textContent.trim()) previous = previous.previousSibling;
    return previous?.nodeName === 'A' ? '' : previous?.textContent.trim() || '';
  }

  function adAccessIsNetdisk(link, domains) {
    const { href, text, outbound, target } = adAccessLinkDetails(link);
    if (adAccessMatchesHost(target, domains)) return true;
    if (!outbound && !link.closest('.core-download-url-list') && (!href || href.origin === location.origin)) return false;
    const providerLabel = /^(?:(?:百度|夸克|阿里|迅雷|蓝奏|天翼|移动|UC|123|115)(?:云盘|网盘|云)?|(?:保存到)?网盘|网盘(?:地址|链接))(?:分享|下载)?\s*[:：]?$/i;
    return [text, link.getAttribute('aria-label') || '', link.title || '', adAccessPreviousLabel(link)]
      .some(label => providerLabel.test(label.trim()));
  }

  function adAccessBodyTargets(content, marked, downloadHosts, keepNetdisk) {
    const knownUrls = new Set(marked.map(link => adAccessUrl(link.href)).filter(Boolean).map(adAccessUrlKey));
    const labelPattern = /^(?:访问官网|打开官网|官网|官方网站|官方(?:地址|链接|下载|下载地址|下载链接)|下载(?:地址|链接|软件|客户端)?|立即下载|GitHub(?:\s*(?:仓库|源码|地址|链接|Releases))?|(?:开源|项目)(?:官网|主页|地址|仓库|源码)|源码(?:下载|地址|链接|仓库)?)\s*[:：]?$/i;
    const downloads = [];
    for (const list of $$('.core-download-url-list', content)) {
      const links = $$('a[href]', list);
      const kept = new Set(links.filter(keepNetdisk));
      if (links.length && !kept.size) {
        downloads.push(list);
        continue;
      }
      for (const link of links) {
        if (kept.has(link)) continue;
        const row = link.closest('.core-download-item');
        downloads.push(row && list.contains(row) && !$$('a[href]', row).some(item => kept.has(item)) ? row : link);
      }
    }

    const links = $$('a[href]', content).filter(link => {
      if (link.closest('.core-download-url-list, .ad-slot, pre, code, [hidden]') ||
          link.getAttribute('href').trim().startsWith('#') || keepNetdisk(link)) return false;
      if (link.hasAttribute('data-dh-ad-link') || link.hasAttribute('download') || link.closest('.wp-block-file')) return true;

      const { href, text, outbound, target } = adAccessLinkDetails(link);
      if (!href) return false;
      if (knownUrls.has(adAccessUrlKey(target))) return true;
      if (/\.(?:exe|msi|dmg|pkg|deb|rpm|appimage|apk|ipa|zip|7z|rar|tgz|tar\.gz)$/i.test(target.pathname)) return true;
      if (!outbound && href.origin === location.origin) return false;
      if (adAccessMatchesHost(target, downloadHosts)) return true;
      if (target.hostname === 'github.com' && /^\/[^/]+\/[^/]+\/(?:releases|archive|zipball|tarball)(?:\/|$)/i.test(target.pathname)) return true;
      return labelPattern.test(text) || labelPattern.test(adAccessPreviousLabel(link));
    });
    return [...new Set([...downloads, ...links])];
  }

  function initAdAccess() {
    const notice = $('#dh-ad-access-notice');
    if (!notice) return;
    const article = notice.closest('article');
    if (!article) return;
    const content = $('.entry-content', article);
    const hiddenItems = new Map();
    const replacements = [];
    let officialStatus = null;
    let locked = false;
    notice.dataset.adAccessState = 'unknown';
    $('[data-dh-ad-reload]', notice)?.addEventListener('click', () => location.reload());

    function apply(blocked, source) {
      notice.dataset.adAccessState = blocked ? 'blocked' : 'allowed';
      notice.dataset.adAccessSource = source;
      if (blocked === locked) return;
      if (!blocked) {
        const moveFocus = notice.contains(document.activeElement);
        for (const [item, wasHidden] of hiddenItems) item.hidden = wasHidden;
        const first = [...hiddenItems.keys()].find(item => !item.hidden && item.matches('a[href]'));
        hiddenItems.clear(); replacements.splice(0).forEach(item => item.remove());
        notice.hidden = true; locked = false;
        if (moveFocus && first) first.focus();
        return;
      }
      const netdiskHosts = [
        'pan.quark.cn', 'pan.baidu.com', 'alipan.com', 'aliyundrive.com', 'cloud.189.cn',
        '123pan.com', '123684.com', '123865.com', 'pan.xunlei.com', 'pan.uc.cn', '115.com',
        'caiyun.139.com', 'lanzou.com', 'lanzoui.com', 'lanzoux.com', 'lanzoub.com', 'lanzouw.com',
        'drive.google.com', 'onedrive.live.com', '1drv.ms', 'dropbox.com', 'mega.nz',
      ].concat((notice.dataset.netdiskHosts || '').split(',').filter(Boolean));
      const keepNetdisk = link => adAccessIsNetdisk(link, netdiskHosts);
      const topLinks = $$('.article-actions [data-dh-ad-link]', article).filter(link => !keepNetdisk(link));
      const downloadHosts = (notice.dataset.downloadHosts || '').split(',').filter(Boolean);
      const bodyTargets = content ? adAccessBodyTargets(content, topLinks, downloadHosts, keepNetdisk) : [];
      const targets = [...new Set([...topLinks, ...bodyTargets])];
      if (!targets.length) return;
      const moveFocus = targets.some(item => item.contains(document.activeElement));
      for (const item of bodyTargets) {
        const replacement = document.createElement('a'); replacement.href = '#dh-ad-access-notice';
        replacement.textContent = '查看链接解锁说明'; replacement.setAttribute('data-dh-ad-link-replacement', '');
        item.after(replacement); replacements.push(replacement);
      }
      for (const item of targets) { hiddenItems.set(item, item.hidden); item.hidden = true; }
      notice.hidden = false; locked = true;
      if (moveFocus) notice.focus();
    }

    try {
      const googlefc = window.googlefc = window.googlefc || {};
      const queue = googlefc.callbackQueue = googlefc.callbackQueue || [];
      queue.push({ AD_BLOCK_DATA_READY() {
        let status;
        try { status = window.googlefc.getAdBlockerStatus?.(); } catch (_) { return; }
        if (![1, 2, 3].includes(status)) return;
        officialStatus = status;
        apply(status === 1 || status === 2, 'google');
      }});
    } catch (_) { /* The independent local check still runs if Google's tag is blocked. */ }

    function watchAdUnits() {
      // A replacement frame and a hidden, filled ad unit are distinct, positive signals.
      const frameSelector = 'ins.adsbygoogle[data-ad-status="filled"][data-adsbygoogle-status="done"]'
        + ' > iframe[data-load-complete="true"]:not([src]):not([srcdoc])';
      const adHosts = ['googleads.g.doubleclick.net', 'tpc.googlesyndication.com'];
      let frameId = null;
      let retry;
      let deadline;
      const observer = new MutationObserver(scheduleCheck);

      function scheduleCheck() {
        if (frameId === null) frameId = requestAnimationFrame(check);
      }
      function stop() {
        observer.disconnect();
        clearTimeout(retry);
        clearTimeout(deadline);
        if (frameId !== null) cancelAnimationFrame(frameId);
      }
      function hiddenFilledSlot(slot) {
        const wrapper = slot.closest('.ad-slot');
        if (slot.hidden || !['block', 'inline-block'].includes(slot.style.display) ||
            wrapper.getBoundingClientRect().width <= 0 || getComputedStyle(slot).display !== 'none') return false;
        return $$('iframe[src]', slot).some(frame => adHosts.includes(adAccessUrl(frame.src)?.hostname));
      }
      function check() {
        frameId = null;
        if (officialStatus !== null) { stop(); return; }
        const emptyFrame = $$(frameSelector).some(frame => /^aswift_\d+$/.test(frame.id) && frame.name === frame.id);
        const hiddenAd = !emptyFrame && $$('.ad-slot ins.adsbygoogle[data-ad-status="filled"]').some(hiddenFilledSlot);
        if (!emptyFrame && !hiddenAd) return;
        stop();
        apply(true, emptyFrame ? 'empty-frame' : 'hidden-ad-unit');
      }

      observer.observe(document.body, {
        subtree: true, childList: true, attributes: true,
        attributeFilter: ['data-ad-status', 'data-adsbygoogle-status', 'data-load-complete'],
      });
      // Check once more after a blocker has had time to apply its cosmetic rules.
      retry = setTimeout(scheduleCheck, 2300);
      deadline = setTimeout(stop, 10000);
      check();
    }

    function scriptProbe(url, marker) {
      return new Promise(resolve => {
        const script = document.createElement('script'); let timer;
        const done = state => { clearTimeout(timer); script.onload = script.onerror = null; script.remove(); resolve(state); };
        script.src = url; script.async = true;
        script.onload = () => done(window[marker] === true ? 'loaded' : 'unknown');
        script.onerror = () => done('error');
        timer = setTimeout(() => done('unknown'), 4000);
        document.head.append(script);
      });
    }

    async function localCheck() {
      const controlElement = document.createElement('div');
      controlElement.setAttribute('aria-hidden', 'true');
      controlElement.style.cssText = 'position:absolute;left:-10000px;top:0;width:1px;height:1px;pointer-events:none;';
      const bait = controlElement.cloneNode();
      bait.className = 'adsbox ad-banner pub_300x250 text-ad adsbygoogle-box adsbygoogle-wrapper';
      document.body.append(controlElement, bait);
      await new Promise(resolve => setTimeout(resolve, 350));
      const visible = element => element.isConnected && element.getBoundingClientRect().height > 0
        && getComputedStyle(element).visibility === 'visible';
      const selectivelyHidden = visible(controlElement) && !visible(bait);
      controlElement.remove();
      bait.remove();
      if (selectivelyHidden) return true;
      if (officialStatus !== null || locked) return false;
      const probe = new URL(notice.dataset.adProbe, location.href);
      const control = new URL(notice.dataset.adControl, location.href);
      if (probe.origin !== location.origin || control.origin !== location.origin) return false;
      const [normal, ad] = await Promise.all([scriptProbe(control.href, 'DH_ACCESS_CONTROL'), scriptProbe(probe.href, 'DH_AD_PROBE')]);
      if (normal !== 'loaded' || ad !== 'error' || !navigator.onLine) return false;
      // A missing/invalid asset is not evidence of a blocker. Check the neutral route as well.
      const options = { cache: 'no-store', credentials: 'same-origin' };
      const [neutral, candidate] = await Promise.allSettled([fetch(control.href, options), fetch(probe.href, options)]);
      if (neutral.status !== 'fulfilled' || !neutral.value.ok || !(await neutral.value.text()).includes('DH_ACCESS_CONTROL')) return false;
      if (candidate.status === 'rejected') return true;
      return candidate.value.ok && (await candidate.value.text()).includes('DH_AD_PROBE');
    }
    if (officialStatus === null) watchAdUnits();
    if (officialStatus === null && !locked) localCheck().then(blocked => {
      if (officialStatus === null && blocked && !locked) apply(true, 'local');
    }).catch(() => { /* Unknown or general network failures leave access unchanged. */ });
  }
  initAdAccess();
  function renderVote(id,data){$$(`[data-vote="${id}"]`).forEach(b=>{b.classList.toggle('is-active',data.active);b.setAttribute('aria-pressed',String(data.active));$('span',b).textContent=data.count>=1000?`${(data.count/1000).toFixed(1)}k`:String(data.count);});}
  let guestVoteToken='';
  async function voteFetch(path, options = {}) {
    let signal, timer;
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      signal = AbortSignal.timeout(10000);
    } else if (typeof AbortController !== 'undefined') {
      const controller = new AbortController();
      signal = controller.signal;
      timer = setTimeout(() => controller.abort(), 10000);
    }
    try {
      const headers = {'Content-Type':'application/json', ...(DH.loggedIn ? {'X-WP-Nonce':DH.nonce} : {}), ...options.headers};
      const response = await fetch(DH.rest + path, {...options, headers, credentials:'same-origin', cache:'no-store', signal});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || '推荐失败，请刷新后重试。');
      return data;
    } catch (error) {
      if (error.name === 'AbortError' || error.name === 'TimeoutError') throw new Error('请求超时，请重试。');
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  const viewIds=[...new Set($$('[data-view-count]').map(el=>el.dataset.viewCount))].slice(0,100);
  function renderViews(id,count){$$(`[data-view-count="${id}"]`).forEach(el=>{el.textContent=count>=1000?`${(count/1000).toFixed(1)}k`:String(count);});}
  if(viewIds.length)voteFetch(`views?ids=${viewIds.join(',')}`).then(data=>Object.entries(data.counts||{}).forEach(([id,count])=>renderViews(id,count))).catch(()=>{});
  const viewPostId=Number(DH.viewPost)||0;
  let viewTimer,viewSent=false;
  function recordVisibleView(){
    clearTimeout(viewTimer);
    if(!viewPostId||viewSent||document.visibilityState!=='visible')return;
    const key=`dh-view-${viewPostId}`;
    try{if(Date.now()-Number(localStorage.getItem(key)||0)<1800000)return;}catch(_){}
    viewTimer=setTimeout(async()=>{
      viewSent=true;
      try{const data=await voteFetch(`view/${viewPostId}`,{method:'POST',body:'{}'});renderViews(viewPostId,data.count);try{localStorage.setItem(key,String(Date.now()));}catch(_){}}
      catch(_){viewSent=false;}
    },1500);
  }
  document.addEventListener('visibilitychange',recordVisibleView);recordVisibleView();
  const voteIds=[...new Set($$('[data-vote]').map(b=>b.dataset.vote))];
  const voteReady=voteIds.length?voteFetch(`votes?ids=${voteIds.join(',')}`).then(data=>{guestVoteToken=data.token||'';Object.entries(data.states||{}).forEach(([id,state])=>renderVote(id,state));}).catch(()=>{}):Promise.resolve();
  $$('[data-vote]').forEach(button => button.addEventListener('click', async () => {
    const id=button.dataset.vote, buttons=$$(`[data-vote="${id}"]`);
    buttons.forEach(b=>{b.disabled=true;});
    try {
      await voteReady;
      if(!DH.loggedIn&&!guestVoteToken){const session=await voteFetch('vote-session',{method:'POST',body:'{}'});guestVoteToken=session.token;}
      const active=button.getAttribute('aria-pressed')!=='true';
      const data=await voteFetch(`vote/${id}`,{method:'POST',headers:DH.loggedIn?{}:{'X-DH-Token':guestVoteToken},body:JSON.stringify({active})});
      renderVote(id,data);
      toast(data.active?'推荐成功，谢谢你的发现。':'已撤销推荐');
    } catch(error){toast(error.message||'网络异常，请稍后重试。');}
    finally{buttons.forEach(b=>{b.disabled=false;});}
  }));
  const content=$('.entry-content'), toc=$('.toc');
  if(content && toc){
    const headings=$$('h2,h3',content),nav=$('nav',toc);
    if(headings.length>=3){headings.forEach((heading,index)=>{if(!heading.id)heading.id=`section-${index+1}`;const a=document.createElement('a');a.href=`#${encodeURIComponent(heading.id)}`;a.textContent=heading.textContent;a.className=`level-${heading.tagName.slice(1)}`;nav.append(a);});toc.hidden=false;}
  }
  $$('.entry-content pre').forEach(pre=>{
    const code=$('code',pre);if(!code)return;
    const button=document.createElement('button');button.className='copy-code';button.textContent='复制代码';button.type='button';
    button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(code.textContent);button.textContent='已复制';setTimeout(()=>{button.textContent='复制代码';},1800);}catch(_){window.prompt('复制代码：',code.textContent);}});pre.append(button);
  });
})();
