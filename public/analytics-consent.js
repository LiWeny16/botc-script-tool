/* Shared by the editor and generated pages. Google is contacted only after opt-in. */
(() => {
  const measurementId = document.currentScript?.dataset.gaId;
  if (!measurementId) return;

  const storageKey = 'botc-analytics-consent-v1';
  const disabledKey = `ga-disable-${measurementId}`;
  const copy = {
    en: ['Analytics preferences', 'Optional Google Analytics uses cookies to measure page views and interactions. Google receives technical data, including your IP address, and may process it in the United States. Your choice is stored in this browser and can be changed at any time.', 'Google privacy policy', 'Reject analytics', 'Allow analytics', 'Analytics preferences'],
    cn: ['统计偏好', '可选的 Google Analytics 使用 Cookie 统计页面访问和操作。Google 会接收包括 IP 地址在内的技术信息，并可能在美国处理这些数据。你的选择保存在此浏览器，可随时更改。', 'Google 隐私权政策', '拒绝统计', '允许统计', '统计偏好'],
    de: ['Statistik-Einstellungen', 'Das optionale Google Analytics verwendet Cookies, um Seitenaufrufe und Aktionen zu messen. Google erhält technische Daten einschließlich deiner IP-Adresse und kann sie in den USA verarbeiten. Deine Auswahl wird in diesem Browser gespeichert und kann jederzeit geändert werden.', 'Datenschutzerklärung von Google', 'Statistik ablehnen', 'Statistik erlauben', 'Statistik-Einstellungen'],
    es: ['Preferencias de estadísticas', 'Google Analytics es opcional y usa cookies para medir visitas y acciones. Google recibe datos técnicos, incluida tu dirección IP, y puede procesarlos en Estados Unidos. Tu elección se guarda en este navegador y puedes cambiarla cuando quieras.', 'Política de privacidad de Google', 'Rechazar estadísticas', 'Permitir estadísticas', 'Preferencias de estadísticas'],
    fr: ['Préférences statistiques', 'Google Analytics est facultatif et utilise des cookies pour mesurer les visites et les actions. Google reçoit des données techniques, dont votre adresse IP, et peut les traiter aux États-Unis. Votre choix est enregistré dans ce navigateur et peut être modifié à tout moment.', 'Règles de confidentialité de Google', 'Refuser les statistiques', 'Autoriser les statistiques', 'Préférences statistiques'],
    ja: ['アクセス解析の設定', '任意の Google Analytics は Cookie を使用してページ閲覧と操作を測定します。Google は IP アドレスなどの技術情報を受け取り、米国で処理する場合があります。選択はこのブラウザーに保存され、いつでも変更できます。', 'Google のプライバシー ポリシー', '解析を拒否', '解析を許可', 'アクセス解析の設定'],
    ko: ['분석 설정', '선택 사항인 Google Analytics는 쿠키를 사용하여 페이지 조회와 동작을 측정합니다. Google은 IP 주소를 포함한 기술 정보를 받으며 미국에서 처리할 수 있습니다. 선택은 이 브라우저에 저장되며 언제든 변경할 수 있습니다.', 'Google 개인정보처리방침', '분석 거부', '분석 허용', '분석 설정'],
    ru: ['Настройки аналитики', 'Необязательный Google Analytics использует файлы cookie для подсчёта просмотров и действий. Google получает технические данные, включая IP-адрес, и может обрабатывать их в США. Выбор сохраняется в этом браузере; его можно изменить в любое время.', 'Политика конфиденциальности Google', 'Отклонить аналитику', 'Разрешить аналитику', 'Настройки аналитики'],
    pl: ['Ustawienia statystyk', 'Opcjonalna usługa Google Analytics używa plików cookie do pomiaru odwiedzin i działań. Google otrzymuje dane techniczne, w tym adres IP, i może przetwarzać je w USA. Wybór jest zapisywany w tej przeglądarce i można go zmienić w każdej chwili.', 'Polityka prywatności Google', 'Odrzuć statystyki', 'Zezwól na statystyki', 'Ustawienia statystyk'],
    th: ['การตั้งค่าสถิติ', 'Google Analytics เป็นตัวเลือกเสริมที่ใช้คุกกี้วัดการเข้าชมและการใช้งาน Google ได้รับข้อมูลทางเทคนิครวมถึงที่อยู่ IP และอาจประมวลผลข้อมูลในสหรัฐอเมริกา ตัวเลือกของคุณจะบันทึกในเบราว์เซอร์นี้และเปลี่ยนได้ทุกเมื่อ', 'นโยบายความเป็นส่วนตัวของ Google', 'ปฏิเสธสถิติ', 'อนุญาตสถิติ', 'การตั้งค่าสถิติ'],
    vi: ['Tùy chọn thống kê', 'Google Analytics là tùy chọn và dùng cookie để đo lượt xem trang và thao tác. Google nhận dữ liệu kỹ thuật, bao gồm địa chỉ IP, và có thể xử lý dữ liệu tại Hoa Kỳ. Lựa chọn được lưu trong trình duyệt này và có thể thay đổi bất cứ lúc nào.', 'Chính sách quyền riêng tư của Google', 'Từ chối thống kê', 'Cho phép thống kê', 'Tùy chọn thống kê'],
  };
  // Google documents a two-year default for the GA4 cookies; later visits can renew it.
  const cookieDuration = {
    en: 'Analytics cookies default to two years and may be renewed on later visits.',
    cn: '统计 Cookie 默认有效期为两年，后续访问可能会刷新有效期。',
    de: 'Analyse-Cookies gelten standardmäßig zwei Jahre und können bei späteren Besuchen erneuert werden.',
    es: 'Las cookies de estadísticas duran dos años de forma predeterminada y pueden renovarse en visitas posteriores.',
    fr: 'Les cookies statistiques durent deux ans par défaut et peuvent être renouvelés lors de visites ultérieures.',
    ja: '解析 Cookie の有効期間は初期設定で2年間で、再訪問時に更新される場合があります。',
    ko: '분석 쿠키의 기본 유효 기간은 2년이며 이후 방문 시 갱신될 수 있습니다.',
    ru: 'По умолчанию аналитические файлы cookie действуют два года и могут обновляться при последующих посещениях.',
    pl: 'Pliki cookie statystyk są domyślnie ważne przez dwa lata i mogą być odnawiane przy kolejnych wizytach.',
    th: 'คุกกี้สถิติมีอายุเริ่มต้นสองปีและอาจต่ออายุเมื่อกลับมาเยี่ยมชมอีกครั้ง',
    vi: 'Cookie thống kê mặc định có thời hạn hai năm và có thể được gia hạn khi bạn quay lại.',
  };

  const host = document.createElement('div');
  host.id = 'botc-analytics-consent';
  host.innerHTML = `<style>
    #botc-analytics-consent { font: 14px/1.5 system-ui, sans-serif; color: #2c2416; }
    #botc-analytics-consent [hidden] { display: none !important; }
    #botc-analytics-consent button { min-height: 40px; border: 1px solid #607963; border-radius: 6px; background: #fcfcfc; color: #253f2e; font: inherit; font-weight: 600; cursor: pointer; padding: 8px 12px; }
    #botc-analytics-consent button:hover { background: #edf3ed; }
    #botc-analytics-consent button:focus-visible, #botc-analytics-consent a:focus-visible { outline: 3px solid #607963; outline-offset: 2px; }
    #botc-analytics-consent .botc-consent-launcher { position: fixed; z-index: 1198; left: 26px; bottom: 90px; border-radius: 50%; padding: 9px; width: 40px; height: 40px; box-shadow: 0 2px 8px #0002; }
    #botc-analytics-consent .botc-consent-launcher svg { display: block; }
    #botc-analytics-consent .botc-consent-close { float: right; margin: -8px -8px 0 4px; font-size: 22px; width: 40px; padding: 0; border: none; }
    @media (min-width: 600px) { #botc-analytics-consent .botc-consent-launcher { left: 30px; } }
    #botc-analytics-consent .botc-consent-panel { position: fixed; z-index: 1401; right: 12px; bottom: 12px; box-sizing: border-box; width: min(500px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; padding: 16px; border: 1px solid #a58d68; border-radius: 8px; background: #fcfcfc; box-shadow: 0 12px 32px #1f292e33; }
    #botc-analytics-consent h2 { margin: 0 0 8px; font: 700 1.125rem/1.3 system-ui, sans-serif; }
    #botc-analytics-consent p { margin: 0 0 8px; }
    #botc-analytics-consent a { color: #075780; }
    #botc-analytics-consent .botc-consent-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    #botc-analytics-consent .botc-consent-actions button { flex: 1 1 150px; }
    @media print { #botc-analytics-consent { display: none !important; } }
  </style>
  <button class="botc-consent-launcher" type="button" hidden>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2 3.5 5.5v6c0 5 4 8.5 8.5 10.5 4.5-2 8.5-5.5 8.5-10.5v-6Z"/><path d="M8.5 13v-2m3.5 4V7m3.5 6V9"/>
    </svg>
  </button>
  <section class="botc-consent-panel" role="region" aria-labelledby="botc-consent-title" hidden>
    <button class="botc-consent-close" type="button">×</button>
    <h2 id="botc-consent-title" tabindex="-1"></h2>
    <p></p>
    <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer"></a>
    <div class="botc-consent-actions"><button type="button" data-choice="reject"></button><button type="button" data-choice="accept"></button></div>
  </section>`;
  document.body.appendChild(host);

  const launcher = host.querySelector('.botc-consent-launcher');
  const close = host.querySelector('.botc-consent-close');
  const panel = host.querySelector('.botc-consent-panel');
  const heading = host.querySelector('h2');
  const description = host.querySelector('p');
  const policy = host.querySelector('a');
  const reject = host.querySelector('[data-choice="reject"]');
  const accept = host.querySelector('[data-choice="accept"]');
  let choice = null;
  let configured = false;
  let tagState = 'idle';
  const pending = new Set();
  let measurePerformance = false;

  function language() {
    const urlLanguage = requestedLanguage();
    const name = (urlLanguage || document.documentElement.lang || 'en').toLowerCase().split(/[-_]/)[0];
    const code = name === 'zh' ? 'cn' : name;
    return Object.prototype.hasOwnProperty.call(copy, code) ? code : 'en';
  }

  function translate() {
    const locale = language();
    const [title, text, policyText, rejectText, acceptText, settingsText] = copy[locale];
    heading.textContent = title;
    description.textContent = `${text} ${cookieDuration[locale]}`;
    policy.textContent = policyText;
    reject.textContent = rejectText;
    accept.textContent = acceptText;
    launcher.title = settingsText;
    launcher.setAttribute('aria-label', settingsText);
    const closeText = { en: 'Close', cn: '关闭', de: 'Schließen', es: 'Cerrar', fr: 'Fermer', ja: '閉じる', ko: '닫기', ru: 'Закрыть', pl: 'Zamknij', th: 'ปิด', vi: 'Đóng' };
    close.setAttribute('aria-label', closeText[locale]);
  }

  function eraseAnalyticsCookies() {
    const domains = location.hostname.split('.');
    // Remove only this property's session cookie and the GA client cookie.
    for (const name of ['_ga', '_ga_' + measurementId.replace(/^G-/, '')]) {
      const expired = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
      try {
        document.cookie = expired;
        for (let i = 0; i < domains.length - 1; i++) document.cookie = `${expired}; domain=${domains.slice(i).join('.')}`;
      } catch { /* Cookies may be disabled. The tag is already disabled. */ }
    }
  }

  function requestedLanguage() {
    const search = new URLSearchParams(location.search);
    const query = location.hash.indexOf('?');
    return search.get('lang') || (query >= 0 && new URLSearchParams(location.hash.slice(query + 1)).get('lang'));
  }

  // Preserve campaign attribution without copying a share token, JSON payload,
  // search term or arbitrary referrer path into the event stream.
  function pageContext() {
    const url = new URL(location.pathname, location.origin);
    const params = new URLSearchParams(location.search);
    const lang = requestedLanguage();
    if (lang && Object.prototype.hasOwnProperty.call(copy, lang)) url.searchParams.set('lang', lang);
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_id']) {
      const value = params.get(key);
      if (value && /^[\p{L}\p{N} ._-]{1,100}$/u.test(value)) url.searchParams.set(key, value);
    }
    const route = location.hash.slice(1).split('?')[0];
    if (route.startsWith('/shared/')) url.pathname = '/shared';
    else if (route.startsWith('/repo/')) url.pathname = '/repo/preview';
    else if (['/repo', '/all-characters', '/changelog', '/image-gen'].includes(route)) url.pathname = route;
    let referrer = '';
    if (/^https?:\/\//.test(document.referrer)) referrer = new URL(document.referrer).origin + '/';
    return { page_location: url.href, page_referrer: referrer, page_title: document.title };
  }

  // Consent Mode v2, basic implementation. Even the default command stays
  // local until opt-in. Advertising is never part of the analytics choice.
  function queue() {
    if (tagState !== 'ready') pending.add(arguments);
    window.dataLayer.push(arguments);
  }

  function requestTag() {
    if (choice !== 'accepted' || tagState !== 'idle') return;
    tagState = 'loading';
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.onload = () => {
      tagState = 'ready';
      pending.clear();
    };
    script.onerror = () => {
      tagState = 'idle';
      script.remove();
    };
    document.head.appendChild(script);
  }

  function withdrawAnalytics() {
    window[disabledKey] = true;
    if (tagState === 'ready') {
      queue('consent', 'update', { analytics_storage: 'denied' });
    } else if (configured) {
      // A delayed tag must not receive an earlier visit after withdrawal.
      // Keep the same array and preserve entries owned by other integrations.
      const layer = window.dataLayer;
      for (let i = layer.length - 1; i >= 0; i--) {
        if (pending.has(layer[i])) layer.splice(i, 1);
      }
      pending.clear();
      configured = false;
    }
  }

  function loadAnalytics() {
    window[disabledKey] = false;
    if (!configured) {
      configured = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function (command, name, fields) {
        if (choice !== 'accepted') return;
        if (command === 'event') {
          // Buffered Web Vitals describe the page load, including time before
          // a first-time grant. Only measure a continuously opted-in page.
          if (name === 'web_vitals' && !measurePerformance) return;
          queue(command, name, { ...fields, ...pageContext() });
        } else queue(...arguments);
      };
      queue('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      queue('consent', 'update', { analytics_storage: 'granted' });
      queue('js', new Date());
    } else {
      queue('consent', 'update', { analytics_storage: 'granted' });
    }
    queue('config', measurementId, {
      ...pageContext(),
      cookie_domain: location.hostname,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    requestTag();
  }

  function applyChoice(next, save) {
    const previous = choice;
    choice = next === 'accepted' || next === 'rejected' ? next : null;
    if (save) {
      try { localStorage.setItem(storageKey, choice); } catch { /* Keep the choice for this page only. */ }
    }
    if (choice === 'accepted') {
      if (previous !== 'accepted') loadAnalytics();
      else if (save) requestTag();
    } else {
      measurePerformance = false;
      if (previous === 'accepted') withdrawAnalytics();
      else window[disabledKey] = true;
      if (choice === 'rejected' || previous === 'accepted') eraseAnalyticsCookies();
    }
    panel.hidden = choice !== null;
    launcher.hidden = choice === null;
  }

  launcher.addEventListener('click', () => {
    launcher.hidden = true;
    panel.hidden = false;
    heading.focus();
  });
  close.addEventListener('click', () => {
    panel.hidden = true;
    launcher.hidden = false;
    launcher.focus();
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') close.click();
  });
  reject.addEventListener('click', () => { applyChoice('rejected', true); launcher.focus(); });
  accept.addEventListener('click', () => { applyChoice('accepted', true); launcher.focus(); });
  function readChoice() {
    let stored = null;
    try { stored = localStorage.getItem(storageKey); } catch { /* Default to no consent. */ }
    applyChoice(stored, false);
  }
  window.addEventListener('online', requestTag);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) readChoice();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) readChoice();
  });
  new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  translate();
  readChoice();
  measurePerformance = choice === 'accepted';
})();
