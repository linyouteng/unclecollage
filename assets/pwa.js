(() => {
  const APP_NAME = '自然大叔';
  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const isSafari = () => /^((?!chrome|android).)*safari/i.test(window.navigator.userAgent);
  let deferredPrompt = null;

  function injectStyle() {
    if (document.getElementById('pwaInstallStyle')) return;
    const style = document.createElement('style');
    style.id = 'pwaInstallStyle';
    style.textContent = `
      .pwa-install-btn{
        position:fixed;
        left:calc(14px + env(safe-area-inset-left));
        bottom:calc(14px + env(safe-area-inset-bottom));
        z-index:9998;
        display:inline-flex;
        align-items:center;
        justify-content:center;
        gap:6px;
        min-height:44px;
        padding:10px 14px;
        border-radius:999px;
        border:1px solid rgba(15,23,42,.14);
        background:#0f172a;
        color:#fff;
        font:700 14px/1 system-ui,-apple-system,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;
        box-shadow:0 12px 28px rgba(15,23,42,.22);
        cursor:pointer;
        -webkit-tap-highlight-color:transparent;
      }
      .pwa-install-btn:active{ transform:translateY(1px); }
      @media print{
        .pwa-install-btn{ display:none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function removeInstallButton() {
    const btn = document.getElementById('pwaInstallBtn');
    if (btn) btn.remove();
  }

  function createInstallButton() {
    if (isStandalone()) return;
    if (document.getElementById('pwaInstallBtn')) return;
    injectStyle();
    const btn = document.createElement('button');
    btn.id = 'pwaInstallBtn';
    btn.className = 'pwa-install-btn';
    btn.type = 'button';
    btn.textContent = '安裝 APP';
    btn.setAttribute('aria-label', '將自然大叔加入主畫面');
    btn.addEventListener('click', onInstallClick);
    document.body.appendChild(btn);
  }

  async function onInstallClick() {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      promptEvent.prompt();
      try {
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') removeInstallButton();
      } catch (_) {}
      return;
    }
    showInstallHelp();
  }

  function showInstallHelp() {
    if (!window.NUUI) return;
    const steps = isIOS()
      ? ['請用 Safari 開啟此網頁。','點下方「分享」按鈕。','選擇「加入主畫面」。','按「新增」後，即可從桌面開啟。']
      : ['請用 Chrome 或 Edge 開啟此網頁。','點選網址列旁的「安裝」圖示，或右上角選單。','選擇「安裝應用程式」或「加入主畫面」。'];
    NUUI.openDialog({title:'將 '+APP_NAME+' 加入主畫面',message:'安裝後可從手機桌面直接開啟。',icon:'↓',content(body){
      const list=document.createElement('ol');steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;list.append(li);});body.append(list);
    },actions:[{label:'完成',primary:true,value:true}]});
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js', { scope: '/' })
        .then((registration) => {
          registration.update().catch(() => undefined);
        })
        .catch(() => undefined);
    });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    createInstallButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    removeInstallButton();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (isStandalone()) return;
    if (isIOS()) {
      // iOS Safari does not support beforeinstallprompt, so show a helper button.
      createInstallButton();
    }
  });
})();
