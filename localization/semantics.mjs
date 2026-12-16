// Regression cases confirmed against the game meaning. Keep UI copy and personal scripts out of these rules.
const study = {
  de: /(?<!\p{L})(?:ge)?lern(?:e|st|t|te|en|t ihr)?(?!\p{L})/iu,
  pl: /(?<!\p{L})(?:uczy(?:sz)? się|nauczon\p{L}*)/iu,
  ja: /学習|学び|学ぶ|学ん|習得/,
  ko: /학습|배운|배울|배움|배웠|배웁/,
  th: /เรียนรู้/,
  vi: /(?<!\p{L})học (?:được|lẫn nhau|gần nhất)|đã học/iu,
  fr: /apprentissage mutuel/iu,
};
const clues = {
  de: /Schriftzeichen|Buchstabe/, es: /signo|letra|carácter/, fr: /caractère|lettre/,
  pl: /znak|literę/, ja: /文字/, ko: /글자/, ru: /знак|букву|иероглиф/, th: /อักษร/, vi: /chữ|ký tự/,
};
const minion = {
  de: /Scherge/, es: /Esbirro/, fr: /Sbire/, pl: /Sługus/, ja: /手下/, ko: /하수인/,
  ru: /Приспешник/, th: /ลูกสมุน|สมุน/, vi: /Tay Sai/i,
};
const physicalTurn = {
  ru: /поворачива/iu, pl: /zwracasz się/iu, ko: /향합니다/, th: /หันไป/, vi: /quay sang/iu,
};

export function gameIssue(lang, key, en, text) {
  if (key === 'role.cacklejack.ability') {
    // Only the choice happens during the day. The character change still happens at night.
    const daytime = { de: /jeden Tag/i, es: /cada día/i, fr: /chaque jour/i, ja: /毎日|毎昼/,
      ko: /매일 낮/, ru: /каждый день/iu, pl: /każdego dnia/iu, th: /แต่ละวัน|ทุกวัน/, vi: /mỗi ngày/iu };
    if (daytime[lang] && !daytime[lang].test(text)) return 'Cacklejack chooses during the day';
  }
  if (lang === 'ja' && /仍々|发言|否则|知得る|説書人|选ん/.test(text)) return 'invalid Japanese rule text';
  if (lang === 'de' && /\bhinarbeitet\b/iu.test(text) && /executes?/iu.test(en)) return 'execution mistranslated as working towards';
  if (/\b(?:recently|Townsfolk|YOU ARE|Yinluren|Rulianshi|Wudaozhe|Dayangren|selected you)\b/i.test(text) ||
      (lang !== 'pl' && /\bOutsiders?\b/.test(text))) return 'unlocalized term or internal name';
  if (lang === 'ja' && /玩家的|恶魔|公务員|娼妇|入殓師|人与し/.test(text)) return 'Chinese fragment in Japanese';
  if (key === 'role.4821bbf4.ability' && !clues[lang].test(text)) return 'expected a written character from a poem';
  if (key === 'role.kaixinhou.ability' && (!text.includes('3') || !minion[lang].test(text))) return 'expected a living Minion and 3 challenges';
  if (key === 'role.9335de5d.ability' && physicalTurn[lang]?.test(text)) return 'expected an alignment change';
  if (key === 'role.a4137ca2.reminders.0') return; // The Sentry acquires a power.
  const reveals = /\blearn(?:s|ed|ing)?\b/i.test(en) || key === 'jinx.xizi_new.lunatic.reason';
  if (!reveals || !study[lang]) return;
  if (lang === 'de' && /(?:erfährst du|du erfährst) (?:einen|zwei|[12]) (?:gute )?Spieler\b/iu.test(text)) {
    return 'German erfahren needs information as its object, not a player';
  }
  // German "lernen sie sich ... kennen" describes mutual recognition.
  const phrase = lang === 'de' ? text.replace(/\blernen (?:sie )?(?:sich|einander) [^.!?]{0,50}\bkennen\b/giu, '') : text;
  if (study[lang].test(phrase)) return 'game information mistranslated as studying';
}
