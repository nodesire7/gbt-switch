const DEFAULT_SITES = [
    { id: 'pan', title: 'GBTGAME 官方网盘', tag: 'PAN', url: 'https://pan.gbtgame.me', desc: '提供高速、多线程并发的底层游戏资源分发与云端存储下载服务。' },
    { id: 'bbs', title: 'GBTGAME 官方论坛', tag: 'BBS', url: 'https://bbs.gbtgame.me', desc: '核心玩家技术交流社区。集聚重度玩家，开展游戏评测、补丁定制等技术交互探讨。' },
    { id: 'info', title: 'GBTGAME 白嫖速报', tag: 'FREE', url: 'https://gameinfo.gbtgame.me', desc: '全网正版福利自动化追踪模块。实时汇聚并通报 Steam、Epic 等 platform 限免信息。' },
    { id: 'shop', title: '阿飞的流量卡小店', tag: 'SHOP', url: 'https://h5.lot-ml.com/ProductEn/Index/75cfff05d3ddac20', desc: '精选高性价比、正规运营商大流量号卡大厅。官方低资费渠道保障，联机必备。' }
];

const REQUIRED_DEFAULT_COVERS = {
    'pan': 'https://cdn2.steamgriddb.com/thumb/168d7c77eaa722076012770204a14c0d.webm',
    'bbs': 'https://cdn2.steamgriddb.com/thumb/d987910809b497fce04ec48bb38779a9.webm',
    'info': 'https://cdn2.steamgriddb.com/thumb/6eb753aab3daca51e861f7fdd3045e71.webm',
    'shop': 'https://cdn2.steamgriddb.com/thumb/81d7c3d7086dd2365d06792a2f732ba6.webm'
};

let sites = [];
let activeIndex = 0;
let deadCount = 0;
let coverMappings = {};

const SVG_ICONS = {
    delete: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-3 h-3 inline"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>`,
    record: `<svg class="w-4 h-4 text-[#e60012] dark:text-amber-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"></path></svg>`,
    star: `<svg class="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" d="M11.48 3.499c.172-.36.68-.36.852 0l1.847 3.822 4.21 .464c.398.044.557.534.26.815l-3.047 2.97 1.142 4.163c.108.397-.317.705-.667.493L12 14.166l-3.737 2.06c-.35.21-.775-.098-.667-.493l1.142-4.163-3.047-2.97c-.296-.281-.04-.77-.26-.815l4.21-.464 1.847-3.822z"></path></svg>`
};

function initSystemData() {
    const localData = localStorage.getItem('ns_os_cartridges_live');
    if (localData) {
        sites = JSON.parse(localData);
    } else {
        sites = [...DEFAULT_SITES];
        localStorage.setItem('ns_os_cartridges_live', JSON.stringify(sites));
    }

    const localCovers = localStorage.getItem('ns_os_live_mappings');
    if (localCovers) {
        coverMappings = JSON.parse(localCovers);
    } else {
        coverMappings = { ...REQUIRED_DEFAULT_COVERS };
        localStorage.setItem('ns_os_live_mappings', JSON.stringify(coverMappings));
    }

    Object.keys(REQUIRED_DEFAULT_COVERS).forEach(key => {
        coverMappings[key] = REQUIRED_DEFAULT_COVERS[key];
    });

    if (!localStorage.getItem('ns_os_playstats')) {
        localStorage.setItem('ns_os_playstats', JSON.stringify({}));
    }
    renderShelf();
}

// 统一封面渲染：视频或图片背景
function buildMedia(cover, extraClass = '') {
    if (!cover) return `<div class="absolute inset-0 bg-gradient-to-br from-zinc-700 to-zinc-900 z-0"></div>`;
    const isVideo = cover.endsWith('.webm') || cover.endsWith('.mp4');
    return isVideo
        ? `<video class="absolute inset-0 w-full h-full object-cover bg-zinc-950/90 z-0 transition-transform duration-300 ${extraClass}" src="${cover}" autoplay loop muted playsinline></video>`
        : `<div class="absolute inset-0 bg-cover bg-no-repeat bg-center bg-zinc-950/90 z-0 transition-transform duration-300 ${extraClass}" style="background-image: url('${cover}');"></div>`;
}

// 左侧大号特写卡带（当前选中），点击即运行
function renderFeatured(index) {
    const slot = document.getElementById('featured-slot');
    const site = sites[index];
    if (!site) { slot.innerHTML = ''; return; }
    const media = buildMedia(coverMappings[site.id] || '', 'group-hover:scale-105');
    slot.innerHTML = `
        <div onclick="launchActive()" class="featured-card group relative w-40 sm:w-52 md:w-60 aspect-[3/4] rounded-xl border-[5px] border-[#e60012] overflow-hidden cursor-pointer bg-zinc-950 transition-transform hover:scale-[1.02]">
            ${media}
            <div class="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 to-transparent z-20 flex items-center gap-2">
                <span class="w-7 h-7 rounded-full bg-[#e60012] border-2 border-white flex items-center justify-center text-white text-[9px] font-black shrink-0">${(site.tag || '').substring(0, 2)}</span>
                <span class="text-white text-xs font-bold tracking-wide">正在运行</span>
            </div>
        </div>`;
}

// 右侧小方块图标行：渲染全部卡带
function renderShelf() {
    const shelf = document.getElementById('cartridge-shelf');
    shelf.innerHTML = '';

    sites.forEach((site, index) => {
        const isCustom = !DEFAULT_SITES.some(d => d.id === site.id);
        const media = buildMedia(coverMappings[site.id] || '', 'group-hover:scale-105');

        const cardHtml = `
            <div id="cart-${index}" onclick="handleCartClick(${index})"
                 class="ns-cartridge group relative w-28 sm:w-32 md:w-40 shrink-0 aspect-square bg-zinc-950 rounded-lg border-[3px] border-white dark:border-zinc-800 shadow-lg overflow-hidden cursor-pointer transition-all duration-150 snap-start">
                ${media}
                <div class="absolute top-1 left-1 right-1 flex justify-between items-start z-20">
                    <span class="text-[8px] font-black tracking-widest text-white bg-[#e60012] px-1 py-0.5 rounded-3xs">${site.tag}</span>
                    <span id="ping-${site.id}" class="text-[8px] font-mono font-bold bg-zinc-900/80 text-white px-1 py-0.5 rounded-3xs backdrop-blur-3xs">LOADING</span>
                </div>
                <div class="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent z-20">
                    <p class="font-bold text-[10px] text-white tracking-wide truncate drop-shadow-md">${site.title}</p>
                </div>
                ${isCustom ? `
                <button onclick="event.stopPropagation(); deleteCartridge('${site.id}')" class="absolute bottom-1 right-1 bg-black/50 hover:bg-rose-600 p-0.5 rounded-3xs text-zinc-200 hover:text-white z-30 transition-colors" title="拔出卡带">
                    ${SVG_ICONS.delete}
                </button>` : ''}
            </div>
        `;
        shelf.insertAdjacentHTML('beforeend', cardHtml);
    });

    focusIndex(activeIndex);
    runAllPings();
}

function focusIndex(index) {
    if (index < 0 || index >= sites.length) return;

    const lastFocused = document.querySelector('.focused-cartridge');
    if (lastFocused) lastFocused.classList.remove('focused-cartridge');

    activeIndex = index;
    renderFeatured(index);

    const currentCard = document.getElementById(`cart-${index}`);
    if (currentCard) {
        currentCard.classList.add('focused-cartridge');
        currentCard.scrollIntoView({
            behavior: 'smooth', block: 'nearest', inline: 'center'
        });
    }

    const currentData = sites[index];
    document.getElementById('active-title').innerText = currentData.title;
    document.getElementById('active-desc').innerText = currentData.desc || '独立部署的外部卡带节点，暂无更详细的摘要说明。';

    const stats = JSON.parse(localStorage.getItem('ns_os_playstats') || '{}');
    const count = stats[currentData.id] || 0;
    const statsZone = document.getElementById('active-stats');

    if (count > 0) {
        statsZone.className = "text-[11px] font-bold text-[#e60012] dark:text-amber-400 uppercase font-mono flex items-center gap-1.5";
        statsZone.innerHTML = `${SVG_ICONS.record} PLAY RECORD: 已运行此站点共计 ${count} 次`;
    } else {
        statsZone.className = "text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase font-mono flex items-center gap-1.5";
        statsZone.innerHTML = `${SVG_ICONS.star} STATUS: 独立镜像卡带已插入就绪`;
    }
}

function launchActive() {
    const target = sites[activeIndex];
    if (!target) return;
    const stats = JSON.parse(localStorage.getItem('ns_os_playstats') || '{}');
    stats[target.id] = (stats[target.id] || 0) + 1;
    localStorage.setItem('ns_os_playstats', JSON.stringify(stats));
    focusIndex(activeIndex);
    window.open(target.url, '_blank');
}

// 移动端与桌面端统一：点选未选中卡带 → 选中；再点已选中卡带 → 运行
function handleCartClick(index) {
    if (activeIndex === index) launchActive();
    else focusIndex(index);
}

function openAddModal() { document.getElementById('add-modal').classList.remove('hidden'); }
function closeAddModal() { document.getElementById('add-modal').classList.add('hidden'); }

function saveCustomCartridge() {
    const title = document.getElementById('in-title').value.trim();
    const tag = document.getElementById('in-tag').value.trim().toUpperCase();
    const url = document.getElementById('in-url').value.trim();
    const customCover = document.getElementById('in-cover').value.trim();
    const desc = document.getElementById('in-desc').value.trim();

    if (!title || !tag || !url || !customCover) {
        alert('所有带 * 的关键基础信息均属于必填字段！');
        return;
    }

    const newId = 'custom_' + Date.now();
    const newCart = { id: newId, title: title, tag: tag.substring(0, 5), url: url, desc: desc };
    sites.push(newCart);
    localStorage.setItem('ns_os_cartridges_live', JSON.stringify(sites));
    closeAddModal();
    coverMappings[newId] = customCover;
    localStorage.setItem('ns_os_live_mappings', JSON.stringify(coverMappings));
    renderShelf();
}

function deleteCartridge(id) {
    sites = sites.filter(s => s.id !== id);
    localStorage.setItem('ns_os_cartridges_live', JSON.stringify(sites));
    delete coverMappings[id];
    localStorage.setItem('ns_os_live_mappings', JSON.stringify(coverMappings));
    if (activeIndex >= sites.length) activeIndex = sites.length - 1;
    if (activeIndex < 0) activeIndex = 0;
    renderShelf();
}

function toggleTheme() {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('ns_os_theme', 'light');
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('ns_os_theme', 'dark');
    }
}

function resetSystem() {
    if (confirm('是否确定执行重置出厂初始化？本地缓存将被悉数清理。')) {
        localStorage.clear();
        coverMappings = {};
        location.reload();
    }
}

function showSysInfo() {
    alert(`GBTGAME Hub Engine\n-----------------------\n卡带展示比例优化版已部署。`);
}

function syncClock() {
    const now = new Date();
    document.getElementById('ns-clock').innerText =
        String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
}
setInterval(syncClock, 1000);
syncClock();

// 修复版：增加了对 NaN 的防护
function syncHardwareBattery() {
    if (navigator.getBattery && typeof navigator.getBattery === 'function') {
        navigator.getBattery().then(battery => {
            function update() {
                let rawLevel = battery.level;
                let levelPct = (typeof rawLevel === 'number' && !isNaN(rawLevel))
                    ? Math.round(rawLevel * 100)
                    : 100;

                updateBatteryCss(levelPct, battery.charging);
            }

            update();
            if (battery && typeof battery.addEventListener === 'function') {
                battery.addEventListener('levelchange', update);
                battery.addEventListener('chargingchange', update);
            }
        }).catch(err => {
            console.warn("电量 API 访问受限，默认显示 100%:", err);
            updateBatteryCss(100, false);
        });
    } else {
        updateBatteryCss(100, false);
    }
}

function updateBatteryCss(levelPct, isCharging) {
    const levelEl = document.getElementById('battery-level');
    const wrapperEl = document.getElementById('ns-battery-wrapper');
    const bodyEl = document.getElementById('ns-battery-body');
    const fillEl = document.getElementById('ns-battery-fill');
    const tipEl = document.getElementById('ns-battery-tip');
    const boltEl = document.getElementById('ns-battery-bolt');

    if (!levelEl || !fillEl) return;
    levelEl.innerText = levelPct + '%';
    fillEl.style.width = levelPct + '%';

    if (isCharging) {
        wrapperEl.className = "relative flex items-center h-4 animate-pulse text-emerald-500";
        bodyEl.className = "w-7 h-3.5 border-2 rounded-xs p-[1px] flex items-center justify-start bg-transparent border-emerald-500 box-border";
        fillEl.className = "h-full rounded-3xs bg-emerald-500 transition-all duration-300";
        tipEl.className = "w-[2px] h-1.5 rounded-r-xs ml-[1px] bg-emerald-500";
        boltEl.className = "absolute left-2 top-[1px] text-[9px] font-black block text-emerald-600 dark:text-emerald-400";
    } else {
        wrapperEl.className = "relative flex items-center h-4 text-zinc-700 dark:text-zinc-300";
        bodyEl.className = "w-7 h-3.5 border-2 rounded-xs p-[1px] flex items-center justify-start bg-transparent border-zinc-700 dark:border-zinc-300 box-border";
        fillEl.className = "h-full rounded-3xs bg-zinc-700 dark:bg-zinc-300 transition-all duration-300";
        tipEl.className = "w-[2px] h-1.5 rounded-r-xs ml-[1px] bg-zinc-700 dark:bg-zinc-300";
        boltEl.className = "absolute left-2 top-[1px] text-[9px] font-black hidden";
    }
}

syncHardwareBattery();

function runAllPings() {
    deadCount = 0;
    updateSummary(true);
    sites.forEach(site => {
        const badge = document.getElementById(`ping-${site.id}`);
        if (!badge) return;
        const startTime = Date.now();
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2000);
        fetch(site.url, { method: 'GET', mode: 'no-cors', cache: 'no-store', signal: controller.signal })
            .then(() => { clearTimeout(timeout); success(); })
            .catch((err) => { clearTimeout(timeout); if (err.name !== 'AbortError') success(); else failed(); });

        function success() {
            const diff = Date.now() - startTime;
            badge.innerText = `${diff}ms`;
            badge.className = "text-[8px] font-mono font-bold bg-emerald-500 text-white px-1 py-0.5 rounded-3xs shadow-xs";
            updateSummary();
        }
        function failed() {
            deadCount++;
            badge.innerText = "OFFLINE";
            badge.className = "text-[8px] font-mono font-bold bg-rose-600 text-white px-1 py-0.5 rounded-3xs animate-pulse";
            updateSummary();
        }
    });
}

function updateSummary(syncing = false) {
    const el = document.getElementById('ns-summary');
    if (syncing) el.innerText = `CLUSTER ONLINE: SYNCHRONIZING...`;
    else el.innerText = `CLUSTER ONLINE: ${sites.length - deadCount}/${sites.length}`;
}

window.addEventListener('keydown', (e) => {
    if (document.activeElement.tagName === 'INPUT') { if (e.key === 'Escape') closeAddModal(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); focusIndex((activeIndex + 1) % sites.length); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); focusIndex((activeIndex - 1 + sites.length) % sites.length); }
    if (e.key.toLowerCase() === 'a' || e.key === 'Enter') { e.preventDefault(); launchActive(); }
    if (e.key.toLowerCase() === 'x') { e.preventDefault(); toggleTheme(); }
    if (e.key.toLowerCase() === 'y') { e.preventDefault(); runAllPings(); }
});

initSystemData();
if (localStorage.getItem('ns_os_theme') === 'dark') document.documentElement.classList.add('dark');
