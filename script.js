// ========== 数据状态 ==========
let fishCount = 0;
let leafCount = 0;
let lastFishClickTime = Date.now();
let isFainted = false;
let faintLeafClicks = 0;
let faintFishClicks = 0;
let isPoisoned = false;
let poisonLeafClicks = 0;
let isAtDesk = true;
let faintPending = false;
let awayReason = ''; // 'toilet' | 'eat'
let pausedNoFishSeconds = null; // 毒死时暂停的秒数

const FAINT_TIMEOUT = 60 * 1000; // 60秒
const REVIVE_NEED = 10;
const POISON_NEED = 5;

const randomSpeeches = [
    '好困啊',
    '啥时候下班',
    '燃尽了',
    '再冲一把'
];

// ========== LocalStorage ==========
function loadData() {
    const data = localStorage.getItem('workerSimData');
    if (data) {
        const parsed = JSON.parse(data);
        fishCount = parsed.fishCount ?? 0;
        leafCount = parsed.leafCount ?? 0;
        lastFishClickTime = parsed.lastFishClickTime ?? Date.now();
        isFainted = parsed.isFainted ?? false;
        faintLeafClicks = parsed.faintLeafClicks ?? 0;
        faintFishClicks = parsed.faintFishClicks ?? 0;
        isPoisoned = parsed.isPoisoned ?? false;
        poisonLeafClicks = parsed.poisonLeafClicks ?? 0;
        isAtDesk = parsed.isAtDesk ?? true;
        faintPending = parsed.faintPending ?? false;
        awayReason = parsed.awayReason ?? '';
    }
}

function saveData() {
    const data = {
        fishCount,
        leafCount,
        lastFishClickTime,
        isFainted,
        faintLeafClicks,
        faintFishClicks,
        isPoisoned,
        poisonLeafClicks,
        isAtDesk,
        faintPending,
        awayReason
    };
    localStorage.setItem('workerSimData', JSON.stringify(data));
}

// ========== DOM 引用 ==========
const sceneImg = document.getElementById('sceneImg');
const sceneBg = document.getElementById('sceneBg');
const faintLayer = document.getElementById('faintLayer');
const faintText = document.getElementById('faintText');
const faintSkull = document.getElementById('faintSkull');
const toiletBtn = document.getElementById('toiletBtn');
const eatBtn = document.getElementById('eatBtn');
const backBtn = document.getElementById('backBtn');
const fishCountEl = document.getElementById('fishCount');
const leafCountEl = document.getElementById('leafCount');
const faintInfo = document.getElementById('faintInfo');
const poisonInfo = document.getElementById('poisonInfo');
const reviveNeedEl = document.getElementById('reviveNeed');
const poisonNeedEl = document.getElementById('poisonNeed');
const countdownDisplay = document.getElementById('countdownDisplay');
const noFishLabel = document.getElementById('noFishLabel');
const noFishBox = document.getElementById('noFishBox');
const speechBubble = document.getElementById('speechBubble');
const bubbleContent = document.getElementById('bubbleContent');

// ========== 初始化 ==========
function init() {
    loadData();

    // 以页面打开时间为新的开始
    lastFishClickTime = Date.now();
    isFainted = false;
    isPoisoned = false;
    faintPending = false;
    faintLeafClicks = 0;
    faintFishClicks = 0;
    poisonLeafClicks = 0;
    isAtDesk = true;
    awayReason = '';

    updateSceneImage();
    updateUI();
    updateCountdown();
    updateNoFishTimer();

    setInterval(updateCountdown, 1000);
    setInterval(updateNoFishTimer, 1000);
    setInterval(checkFaint, 1000);
    checkFaint();

    toiletBtn.addEventListener('click', goToToilet);
    eatBtn.addEventListener('click', goToEat);
    backBtn.addEventListener('click', backToDesk);
}

// ========== 场景图片切换 ==========
function updateSceneImage() {
    let src;
    if (isFainted || isPoisoned) {
        src = 'worker_fainted.jpg';
    } else if (!isAtDesk) {
        src = 'worker_gone.jpg';
    } else {
        src = 'worker_awake.jpg';
    }
    sceneImg.src = src;
    sceneBg.style.backgroundImage = `url('${src}')`;
}

// ========== 倒计时 ==========
function updateCountdown() {
    const now = new Date();
    const offWork = new Date();
    offWork.setHours(18, 0, 0, 0);

    if (now >= offWork) {
        offWork.setDate(offWork.getDate() + 1);
    }

    const diff = offWork - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    countdownDisplay.textContent =
        `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// ========== 点击柚子叶 ==========
function leafClick(event) {
    event.stopPropagation();

    leafCount++;
    showFloatText('去晦气+1', event.clientX, event.clientY, 'leaf');

    if (isFainted) {
        faintLeafClicks++;
        checkRevive();
    }

    if (isPoisoned) {
        poisonLeafClicks++;
        checkPoisonRevive();
    }

    updateUI();
    saveData();
}

// ========== 点击咸鱼 ==========
function fishClick(event) {
    event.stopPropagation();

    fishCount++;
    lastFishClickTime = Date.now();
    showFloatText('摸鱼+1', event.clientX, event.clientY, 'fish');

    if (isFainted) {
        faintFishClicks++;
        checkRevive();
    }

    updateUI();
    saveData();
}

// ========== 点击小人 ==========
function personClick() {
    if (!isAtDesk || isFainted || isPoisoned) return;

    const text = randomSpeeches[Math.floor(Math.random() * randomSpeeches.length)];

    sceneImg.src = 'worker_closed.jpg';
    sceneBg.style.backgroundImage = `url('worker_closed.jpg')`;
    showBubble(text, sceneImg);

    setTimeout(() => {
        if (!isFainted && !isPoisoned && isAtDesk) {
            sceneImg.src = 'worker_awake.jpg';
            sceneBg.style.backgroundImage = `url('worker_awake.jpg')`;
        }
    }, 1200);
}

// ========== 去厕所 ==========
function goToToilet() {
    if (!isAtDesk || isFainted || isPoisoned) return;

    isAtDesk = false;
    awayReason = 'toilet';
    updateSceneImage();
    updateUI();
    saveData();
}

// ========== 去吃饭 ==========
function goToEat() {
    if (!isAtDesk || isFainted || isPoisoned) return;

    isAtDesk = false;
    awayReason = 'eat';
    updateSceneImage();
    updateUI();
    saveData();
}

// ========== 返回工位 ==========
function backToDesk() {
    if (isAtDesk) return;

    isAtDesk = true;

    // 如果在离开期间已经满足昏倒条件，回来后表现
    if (faintPending) {
        faintPending = false;
        isFainted = true;
        faintLeafClicks = 0;
        faintFishClicks = 0;
        updateSceneImage();
        updateUI();
        saveData();
        return;
    }

    // 根据离开原因随机触发结果
    if (awayReason === 'toilet') {
        const toiletResults = ['好通畅', '又幸福了呢'];
        const result = toiletResults[Math.floor(Math.random() * toiletResults.length)];
        setTimeout(() => showBubble(result, sceneImg), 300);
    } else if (awayReason === 'eat') {
        const eatResults = ['享福去了', '被拼好饭毒死'];
        const result = eatResults[Math.floor(Math.random() * eatResults.length)];

        if (result === '享福去了') {
            setTimeout(() => showBubble('享福去了~', sceneImg), 300);
        } else {
            // 被拼好饭毒死
            isPoisoned = true;
            poisonLeafClicks = 0;
            pausedNoFishSeconds = Math.floor((Date.now() - lastFishClickTime) / 1000);
            updateSceneImage();
            updateUI();
            saveData();
            return;
        }
    }

    awayReason = '';
    updateSceneImage();
    updateUI();
    saveData();
}

// ========== 未摸鱼计时显示 ==========
function updateNoFishTimer() {
    if (pausedNoFishSeconds !== null) {
        noFishLabel.textContent = `你已经有${pausedNoFishSeconds}秒/${FAINT_TIMEOUT / 1000}秒没摸鱼了！(已暂停)`;
        return;
    }
    const seconds = Math.floor((Date.now() - lastFishClickTime) / 1000);
    noFishLabel.textContent = `你已经有${seconds}秒/${FAINT_TIMEOUT / 1000}秒没摸鱼了！`;
}

// ========== 昏倒检查 ==========
function checkFaint() {
    if (isFainted || isPoisoned) return;

    const timeSinceLastFish = Date.now() - lastFishClickTime;
    if (timeSinceLastFish >= FAINT_TIMEOUT) {
        if (isAtDesk) {
            isFainted = true;
            faintLeafClicks = 0;
            faintFishClicks = 0;
            updateSceneImage();
            updateUI();
            saveData();
        } else {
            faintPending = true;
            saveData();
        }
    }
}

// ========== 昏倒苏醒检查 ==========
function checkRevive() {
    if (!isFainted) return;

    if (faintLeafClicks >= REVIVE_NEED && faintFishClicks >= REVIVE_NEED) {
        isFainted = false;
        faintLeafClicks = 0;
        faintFishClicks = 0;
        lastFishClickTime = Date.now();
        updateSceneImage();
        updateUI();
        saveData();

        setTimeout(() => {
            showBubble('复活啦！继续打工！', sceneImg);
        }, 300);
    }
}

// ========== 毒死抢救检查 ==========
function checkPoisonRevive() {
    if (!isPoisoned) return;

    if (poisonLeafClicks >= POISON_NEED) {
        isPoisoned = false;
        poisonLeafClicks = 0;
        // 恢复计时：从暂停的秒数继续
        if (pausedNoFishSeconds !== null) {
            lastFishClickTime = Date.now() - pausedNoFishSeconds * 1000;
            pausedNoFishSeconds = null;
        } else {
            lastFishClickTime = Date.now();
        }
        updateSceneImage();
        updateUI();
        saveData();

        setTimeout(() => {
            showBubble('抢救成功！下次别吃拼好饭了！', sceneImg);
        }, 300);
    }
}

// ========== UI 更新 ==========
function updateUI() {
    fishCountEl.textContent = fishCount;
    leafCountEl.textContent = leafCount;

    const isDead = isFainted || isPoisoned;

    // 按钮状态
    toiletBtn.disabled = !isAtDesk || isDead;
    eatBtn.disabled = !isAtDesk || isDead;
    backBtn.disabled = isAtDesk;

    // 昏倒样式
    if (isFainted && isAtDesk) {
        faintSkull.textContent = '💀';
        faintText.textContent = '你的小人好像有点死了';
        faintLayer.classList.remove('hidden');
        faintInfo.classList.remove('hidden');
        poisonInfo.classList.add('hidden');
        noFishBox.classList.add('hidden');
        reviveNeedEl.textContent = `晦气${Math.max(0, REVIVE_NEED - faintLeafClicks)}/摸鱼${Math.max(0, REVIVE_NEED - faintFishClicks)}`;
    } else if (isPoisoned && isAtDesk) {
        faintSkull.textContent = '🤢';
        faintText.textContent = '被拼好饭毒死了！点击去晦气抢救';
        faintLayer.classList.remove('hidden');
        faintInfo.classList.add('hidden');
        poisonInfo.classList.remove('hidden');
        noFishBox.classList.add('hidden');
        poisonNeedEl.textContent = `${Math.max(0, POISON_NEED - poisonLeafClicks)}`;
    } else {
        faintLayer.classList.add('hidden');
        faintInfo.classList.add('hidden');
        poisonInfo.classList.add('hidden');
        noFishBox.classList.remove('hidden');
    }
}

// ========== 浮动文字 ==========
function showFloatText(text, x, y, type) {
    const el = document.createElement('div');
    el.className = `float-text ${type}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y - 20}px`;
    document.body.appendChild(el);

    setTimeout(() => el.remove(), 1200);
}

// ========== 气泡对话框 ==========
function showBubble(text, targetEl) {
    bubbleContent.textContent = text;
    speechBubble.classList.remove('hidden');

    const rect = targetEl.getBoundingClientRect();
    const bubbleWidth = 160;
    let left = rect.left + rect.width / 2 - bubbleWidth / 2;
    let top = rect.top + rect.height * 0.3 - 70;

    if (left < 10) left = 10;
    if (left + bubbleWidth > window.innerWidth - 10) {
        left = window.innerWidth - bubbleWidth - 10;
    }
    if (top < 10) top = rect.top + rect.height + 10;

    speechBubble.style.left = `${left}px`;
    speechBubble.style.top = `${top}px`;

    if (window._bubbleTimer) clearTimeout(window._bubbleTimer);
    window._bubbleTimer = setTimeout(() => {
        speechBubble.classList.add('hidden');
    }, 2500);
}

// ========== 启动 ==========
window.addEventListener('DOMContentLoaded', init);
