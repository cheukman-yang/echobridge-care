import type { SandboxQuickPhraseItem, ConsultQuickPhraseItem } from './i18n';
import type { SupportedLocale } from './userLanguage';

export interface SandboxCallUiCopy {
  ttsOn: string;
  ttsOff: string;
  endCallBtn: string;
  dialingStatus: string;
  speakerReceptionist: string;
  speakerPatient: string;
  replayBtn: string;
  botThinkingStatus: string;
  confirmedTitle: string;
  confirmedHint: string;
  confirmedEndBtn: string;
  speakingTtsStatus: string;
  openSuggestionsBtn: (count: number) => string;
  closeSuggestionsBtn: (count: number) => string;
  jpTtsBadge: string;
  spokenPrefix: string;
  savedPhrasesBtn: (count: number) => string;
  noSavedPhrasesHint: string;
  voiceUnsupportedNotice: string;
  freeInputAriaLabel: string;
  freeInputPlaceholder: string;
  voiceBtnStart: string;
  voiceBtnStop: string;
  voiceAriaStart: string;
  voiceAriaStop: string;
  polishBtn: string;
  sendBtn: string;
  summarizingTitle: string;
  summarizingDesc: string;
  completedBadge: string;
  backToCalendarBtn: string;
  backToDirectionsBtn: string;
  pageIndicator: (page: 1 | 2) => string;
  page1Title: string;
  page1Desc: string;
  savedBannerText: string;
  directionsHeading: string;
  originLabel: (origin: string) => string;
  currentLocationWord: string;
  openMapsDirectionsBtn: string;
  viewAreaMapBtn: string;
  nextToCalendarBtn: string;
  page2Title: string;
  page2Desc: string;
  calendarHeading: string;
  step4BoxBadge: string;
  step4BoxDesc: string;
  openStep4Btn: string;
  transcriptAccordionTitle: string;
  transcriptCountLabel: (count: number) => string;
  handoffSectionLabel: string;
  handoffConsultLinkLabel: string;
  backToHubBtn: string;
  whitelistPlaceholder: string;
  whitelistDialBtn: string;
  fallbackSimulatedNotice: string;
}

export const SANDBOX_UI_COPY_6: Record<SupportedLocale, SandboxCallUiCopy> = {
  'ja-JP': {
    ttsOn: 'TTS音声ON',
    ttsOff: '音声OFF',
    endCallBtn: '通話終了・予約確認',
    dialingStatus: '発信・接続中…（模擬クリニック受付へつないでいます）',
    speakerReceptionist: 'AI模擬受付（日本語TTS）',
    speakerPatient: 'あなた（患者）',
    replayBtn: '再生',
    botThinkingStatus: 'AI模擬受付が返答を作成しています...',
    confirmedTitle: '予約日時の案内が完了しました',
    confirmedHint:
      '「通話を終了して予約・経路を確認」を押すと、予約情報を保存して Google Maps 経路案内と Google Calendar 登録画面へ進みます。',
    confirmedEndBtn: '通話を終了して予約・経路を確認',
    speakingTtsStatus: '日本語合成音声（TTS）を読み上げ中...',
    openSuggestionsBtn: (n) => `💡 AI3択回答候補を開く（${n}件） ▲`,
    closeSuggestionsBtn: (n) => `💡 AI3択回答候補を閉じる（${n}件） ▼`,
    jpTtsBadge: '日本語読み上げ',
    spokenPrefix: '読み上げ:',
    savedPhrasesBtn: (n) => `📌 登録文（${n}件）`,
    noSavedPhrasesHint: '登録済みの文はありません（Step 3で登録できます）。',
    voiceUnsupportedNotice:
      'このブラウザでは音声認識が利用できません。テキスト入力欄をお使いください。',
    freeInputAriaLabel: '受付に伝える内容',
    freeInputPlaceholder: '自由入力・音声入力（「✨ AI整形」で編集、「📤 送信」で伝える）',
    voiceBtnStart: '🎤 音声入力',
    voiceBtnStop: '停止',
    voiceAriaStart: '音声で入力',
    voiceAriaStop: '音声入力を停止',
    polishBtn: '✨ AI整形',
    sendBtn: '📤 送信',
    summarizingTitle: '予約内容と経路案内を作成中...',
    summarizingDesc: '模擬クリニックとの通話内容から予約日時・持ち物を整理しています。',
    completedBadge: '予約通話完了',
    backToCalendarBtn: 'カレンダー登録へ戻る',
    backToDirectionsBtn: '経路案内に戻る',
    pageIndicator: (p) => `完了 ${p}/2`,
    page1Title: '1. 病院への経路案内・予約保存サマリー',
    page1Desc:
      '予約情報をこの端末（localStorage）に自動保存しました。経路を確認したら、次の画面で Google Calendar 登録と対話ログへ進めます。',
    savedBannerText: '予約記録（クリニック名・日時・主訴メモ）を端末内に自動保存しました。',
    directionsHeading: '病院への経路案内（Google Maps）',
    originLabel: (o) => `出発地：${o}`,
    currentLocationWord: '現在地',
    openMapsDirectionsBtn: 'Google Maps で病院への経路案内を開く',
    viewAreaMapBtn: '周辺地図を確認する',
    nextToCalendarBtn: '[次へ：Google Calendar 予約登録へ進む →]',
    page2Title: '2. Google Calendar 予約登録・対話ログ',
    page2Desc:
      'Google Calendar への予約登録、前日18:00の Gmail リマインド＆家族CC共有（Step 4）、または来院後の「対面診察モード」への引き継ぎが行えます。',
    calendarHeading: 'Google Calendar 予約登録プレビュー',
    step4BoxBadge: 'Step 4：前日18:00リマインド ＆ ご家族CC共有（Gmail × Cloud Tasks）',
    step4BoxDesc:
      '通話ログの2言語証拠記録・持ち物チェックリスト・当日受診モード（Step 5）直リンクをご本人とご家族（CC）へ自動配信します。',
    openStep4Btn: '次へ：前日リマインド（Gmail）を設定する →',
    transcriptAccordionTitle: '予約通話の対話ログを見る（端末ローカル保存）',
    transcriptCountLabel: (n) => `${n}件`,
    handoffSectionLabel: '来院後のシームレス引き継ぎ',
    handoffConsultLinkLabel:
      '🩺 病院に着いたら：このまま「対面診察モード」を開く（予約情報を引き継ぐ）',
    backToHubBtn: 'トップ画面に戻る',
    whitelistPlaceholder: '許可済み番号（例：+819012345678）',
    whitelistDialBtn: '実発信（最大4分）',
    fallbackSimulatedNotice:
      'Twilio 認証環境変数が未設定のため、安全に「ローカル模擬通話」へ自動フォールバックしました。',
  },
  'en-US': {
    ttsOn: 'TTS ON',
    ttsOff: 'Audio OFF',
    endCallBtn: 'End Call & Review',
    dialingStatus: 'Dialing & Connecting to AI Receptionist…',
    speakerReceptionist: 'AI Receptionist (JP Voice)',
    speakerPatient: 'You (Patient)',
    replayBtn: 'Replay',
    botThinkingStatus: 'AI receptionist is preparing a reply...',
    confirmedTitle: 'Appointment details confirmed',
    confirmedHint:
      'Tap below to finish the call, save your booking locally, and view Google Maps & Calendar.',
    confirmedEndBtn: 'End Call & View Appointment / Directions',
    speakingTtsStatus: 'Speaking synthesized Japanese audio...',
    openSuggestionsBtn: (n) => `💡 Open AI 3-Choice Replies (${n}) ▲`,
    closeSuggestionsBtn: (n) => `💡 Close AI 3-Choice Replies (${n}) ▼`,
    jpTtsBadge: 'JP TTS',
    spokenPrefix: 'Spoken:',
    savedPhrasesBtn: (n) => `📌 Saved Phrases (${n})`,
    noSavedPhrasesHint: 'No saved phrases yet. You can add them in Step 3.',
    voiceUnsupportedNotice:
      'Voice input is not supported in this browser. Please type in the box below.',
    freeInputAriaLabel: 'Message for clinic reception',
    freeInputPlaceholder: 'Type or speak — edit after AI Polish, then tap Send',
    voiceBtnStart: '🎤 Voice',
    voiceBtnStop: 'Stop',
    voiceAriaStart: 'Voice input',
    voiceAriaStop: 'Stop voice input',
    polishBtn: '✨ AI Polish',
    sendBtn: '📤 Send',
    summarizingTitle: 'Preparing Appointment & Directions...',
    summarizingDesc:
      'Extracting your appointment date, time, and required items from the call.',
    completedBadge: 'Call Completed',
    backToCalendarBtn: 'Back to Calendar',
    backToDirectionsBtn: 'Back to Directions',
    pageIndicator: (p) => `Page ${p}/2`,
    page1Title: '1. Clinic Directions & Saved Summary',
    page1Desc:
      'Your booking details were saved locally on this device. Check directions first, then proceed to Google Calendar registration.',
    savedBannerText:
      'Appointment record saved on this device (Clinic name, date/time & symptom memo).',
    directionsHeading: 'Google Maps Directions',
    originLabel: (o) => `Origin: ${o}`,
    currentLocationWord: 'Current Location',
    openMapsDirectionsBtn: 'Open Directions in Google Maps',
    viewAreaMapBtn: 'View Area Map',
    nextToCalendarBtn: '[Next: Proceed to Google Calendar Registration →]',
    page2Title: '2. Google Calendar & Call Transcript',
    page2Desc:
      'Add your appointment to Google Calendar, set up a Gmail pre-day reminder & family CC (Step 4), or carry your booking into Face-to-Face Mode.',
    calendarHeading: 'Google Calendar Preview',
    step4BoxBadge: 'Step 4: Pre-Day 18:00 Push & Family CC Archive',
    step4BoxDesc:
      'Send bilingual call records, pre-visit checklist, and a 1-tap Step 5 link to yourself and a family member/caregiver.',
    openStep4Btn: 'Next: Set Pre-Day Reminder (Gmail) →',
    transcriptAccordionTitle: 'View Booking Call Transcript (Saved Locally)',
    transcriptCountLabel: (n) => `${n} turns`,
    handoffSectionLabel: 'Seamless Clinic Arrival Handoff',
    handoffConsultLinkLabel:
      '🩺 Arrived at the Clinic: Open Face-to-Face Mode (Carry Over Booking Info)',
    backToHubBtn: 'Back to Home Hub',
    whitelistPlaceholder: 'Allowed phone (e.g. +819012345678)',
    whitelistDialBtn: 'Dial PSTN (4m max)',
    fallbackSimulatedNotice:
      'Twilio PSTN credentials are not configured — safely switched to Local Simulated Call.',
  },
  'cmn-Hans-CN': {
    ttsOn: '语音朗读 ON',
    ttsOff: '静音 OFF',
    endCallBtn: '结束通话・确认预约',
    dialingStatus: '正在拨号连接诊所AI前台…',
    speakerReceptionist: '诊所前台（日语语音）',
    speakerPatient: '您（患者）',
    replayBtn: '重播',
    botThinkingStatus: '诊所前台正在准备回复...',
    confirmedTitle: '预约时间已确认',
    confirmedHint: '点击下方按钮结束通话，保存预约信息并查看路线导航与日历登记。',
    confirmedEndBtn: '结束通话并查看预约详情／路线',
    speakingTtsStatus: '正在播放日语合成语音...',
    openSuggestionsBtn: (n) => `💡 展开 AI 3选回复建议（${n}项） ▲`,
    closeSuggestionsBtn: (n) => `💡 收起 AI 3选回复建议（${n}项） ▼`,
    jpTtsBadge: '日语代读',
    spokenPrefix: '日语朗读:',
    savedPhrasesBtn: (n) => `📌 常用语（${n}条）`,
    noSavedPhrasesHint: '暂无已保存常用语（可在 Step 3 中添加）。',
    voiceUnsupportedNotice: '当前浏览器不支持语音识别，请使用下方文字输入框。',
    freeInputAriaLabel: '向诊所前台传达的内容',
    freeInputPlaceholder: '输入中文或语音 — 可点“✨ AI润色”后点击“📤 发送”',
    voiceBtnStart: '🎤 语音输入',
    voiceBtnStop: '停止录音',
    voiceAriaStart: '开始语音输入',
    voiceAriaStop: '停止语音输入',
    polishBtn: '✨ AI润色',
    sendBtn: '📤 发送',
    summarizingTitle: '正在整理预约摘要与路线导航...',
    summarizingDesc: '正在从通话记录中提取预约时间与携带物品清单。',
    completedBadge: '预约通话已完成',
    backToCalendarBtn: '返回日历登记',
    backToDirectionsBtn: '返回路线导航',
    pageIndicator: (p) => `完成 ${p}/2`,
    page1Title: '1. 医院路线导航与本地保存摘要',
    page1Desc: '预约记录已安全保存在本设备中。确认路线后可前往 Google 日历登记与通话记录。',
    savedBannerText: '预约记录（医院名称、时间、症状备注）已自动保存至本机。',
    directionsHeading: '前往医院路线导航（Google Maps）',
    originLabel: (o) => `出发地：${o}`,
    currentLocationWord: '当前位置',
    openMapsDirectionsBtn: '在 Google Maps 中打开路线导航',
    viewAreaMapBtn: '查看医院周边地图',
    nextToCalendarBtn: '[下一步：前往 Google Calendar 日历登记 →]',
    page2Title: '2. Google 日历登记与双语通话记录',
    page2Desc: '可添加至 Google 日历、设置就诊前日 18:00 Gmail 提醒与家属CC共享（Step 4），或直接进入诊室面对面模式。',
    calendarHeading: 'Google Calendar 预约预览',
    step4BoxBadge: 'Step 4：前一日18:00邮件提醒 ＆ 家属CC共享',
    step4BoxDesc: '将双语通话记录、携带物品清单及当日就诊模式（Step 5）直达链接发送给本人及家属。',
    openStep4Btn: '下一步：设置就诊前日提醒（Gmail） →',
    transcriptAccordionTitle: '查看预约通话双语记录（本机保存）',
    transcriptCountLabel: (n) => `${n}条`,
    handoffSectionLabel: '到达医院后无缝衔接',
    handoffConsultLinkLabel: '🩺 到达医院后：直接打开“面对面诊疗模式”（自动继承预约信息）',
    backToHubBtn: '返回首页',
    whitelistPlaceholder: '白名单号码（例：+819012345678）',
    whitelistDialBtn: '实拨（最长4分钟）',
    fallbackSimulatedNotice: '未配置 Twilio 密钥，已安全切换至浏览器本地模拟通话。',
  },
  'yue-Hant-HK': {
    ttsOn: '語音朗讀 ON',
    ttsOff: '靜音 OFF',
    endCallBtn: '收線・確認預約',
    dialingStatus: '正在接駁診所AI接待處…',
    speakerReceptionist: '診所接待員（日語發聲）',
    speakerPatient: '你（病人）',
    replayBtn: '重播',
    botThinkingStatus: '診所接待處準備緊回覆...',
    confirmedTitle: '預約日期時間已確認',
    confirmedHint: '撳下面個掣結束通話，儲存預約資料並查看 Google Maps 路線同日曆登記。',
    confirmedEndBtn: '結束通話並查看預約／路線',
    speakingTtsStatus: '正在播放日語合成語音...',
    openSuggestionsBtn: (n) => `💡 打開 AI 3選回答建議（${n}項） ▲`,
    closeSuggestionsBtn: (n) => `💡 收埋 AI 3選回答建議（${n}項） ▼`,
    jpTtsBadge: '日語代讀',
    spokenPrefix: '日語發聲:',
    savedPhrasesBtn: (n) => `📌 常用句（${n}句）`,
    noSavedPhrasesHint: '暫時未有儲存常用句（可喺 Step 3 新增）。',
    voiceUnsupportedNotice: '呢個瀏覽器唔支援語音輸入，請直接喺下面打字。',
    freeInputAriaLabel: '同診所接待處講嘅內容',
    freeInputPlaceholder: '輸入廣東話或語音 — 可撳「✨ AI潤飾」後再撳「📤 發送」',
    voiceBtnStart: '🎤 語音輸入',
    voiceBtnStop: '停止',
    voiceAriaStart: '開始語音輸入',
    voiceAriaStop: '停止語音輸入',
    polishBtn: '✨ AI潤飾',
    sendBtn: '📤 發送',
    summarizingTitle: '緊係整理緊預約摘要同路線導航...',
    summarizingDesc: '正由通話內容提取預約時間同帶齊物品清單。',
    completedBadge: '預約通話完成',
    backToCalendarBtn: '返去日曆登記',
    backToDirectionsBtn: '返去路線導航',
    pageIndicator: (p) => `完成 ${p}/2`,
    page1Title: '1. 診所路線導航及儲存摘要',
    page1Desc: '預約資料已自動儲存喺呢部裝置。確認路線後可進入 Google Calendar 登記。',
    savedBannerText: '預約紀錄（診所名、日期時間、症狀備註）已儲存喺本機。',
    directionsHeading: '去診所嘅路線導航（Google Maps）',
    originLabel: (o) => `出發地：${o}`,
    currentLocationWord: '而家位置',
    openMapsDirectionsBtn: '喺 Google Maps 打開路線導航',
    viewAreaMapBtn: '查看診所附近地圖',
    nextToCalendarBtn: '[下一步：前往 Google Calendar 預約登記 →]',
    page2Title: '2. Google Calendar 登記及通話紀錄',
    page2Desc: '可加入 Google Calendar、設定前一日 18:00 Gmail 提醒同屋企人CC（Step 4），或者直接打開面對面診症模式。',
    calendarHeading: 'Google Calendar 預約預覽',
    step4BoxBadge: 'Step 4：前一日18:00電郵提醒 ＆ 屋企人CC共享',
    step4BoxDesc: '將日粵雙語通話紀錄、帶齊物品清單同即日睇醫生模式（Step 5）連結傳送畀你同屋企人。',
    openStep4Btn: '下一步：設定應診前一日提醒（Gmail） →',
    transcriptAccordionTitle: '查看預約通話雙語紀錄（本機儲存）',
    transcriptCountLabel: (n) => `${n}句`,
    handoffSectionLabel: '去到診所後無縫接駁',
    handoffConsultLinkLabel: '🩺 去到診所後：直接打開「面對面診症模式」（自動帶入預約資料）',
    backToHubBtn: '返去主頁',
    whitelistPlaceholder: '白名單號碼（例：+819012345678）',
    whitelistDialBtn: '實撥（最長4分鐘）',
    fallbackSimulatedNotice: '未設定 Twilio 密鑰，已自動切換至瀏覽器本地模擬通話。',
  },
  'ko-KR': {
    ttsOn: '음성 재생 ON',
    ttsOff: '음소거 OFF',
    endCallBtn: '통화 종료 · 예약 확인',
    dialingStatus: '병원 AI 접수처로 발신 및 연결 중…',
    speakerReceptionist: '병원 접수처 (일본어 음성)',
    speakerPatient: '나 (환자)',
    replayBtn: '다시 듣기',
    botThinkingStatus: '병원 접수처에서 답변을 준비하고 있습니다...',
    confirmedTitle: '예약 일시 안내가 완료되었습니다',
    confirmedHint: '아래 버튼을 눌러 통화를 마치고 Google Maps 길찾기 및 캘린더 등록으로 이동하세요.',
    confirmedEndBtn: '통화 종료 후 예약 · 길찾기 확인',
    speakingTtsStatus: '일본어 합성 음성(TTS)을 읽는 중...',
    openSuggestionsBtn: (n) => `💡 AI 3지선다 답변 후보 열기 (${n}개) ▲`,
    closeSuggestionsBtn: (n) => `💡 AI 3지선다 답변 후보 닫기 (${n}개) ▼`,
    jpTtsBadge: '일본어 음성',
    spokenPrefix: '일본어 발화:',
    savedPhrasesBtn: (n) => `📌 저장 문구 (${n}개)`,
    noSavedPhrasesHint: '저장된 문구가 없습니다 (Step 3에서 추가 가능).',
    voiceUnsupportedNotice: '이 브라우저에서는 음성 인식을 지원하지 않습니다. 텍스트 입력란을 이용해 주세요.',
    freeInputAriaLabel: '병원 접수처에 전달할 내용',
    freeInputPlaceholder: '한국어 입력 또는 음성 입력 — ✨ AI 다듬기 후 📤 전송',
    voiceBtnStart: '🎤 음성 입력',
    voiceBtnStop: '중지',
    voiceAriaStart: '음성 입력 시작',
    voiceAriaStop: '음성 입력 중지',
    polishBtn: '✨ AI 다듬기',
    sendBtn: '📤 전송',
    summarizingTitle: '예약 내용 및 길찾기 안내 생성 중...',
    summarizingDesc: '통화 내용에서 예약 날짜, 시간 및 준비물을 정리하고 있습니다.',
    completedBadge: '예약 통화 완료',
    backToCalendarBtn: '캘린더 등록으로 돌아가기',
    backToDirectionsBtn: '길찾기로 돌아가기',
    pageIndicator: (p) => `완료 ${p}/2`,
    page1Title: '1. 병원 길찾기 안내 및 예약 저장 요약',
    page1Desc: '예약 정보가 이 기기에 자동 저장되었습니다. 길찾기를 확인한 뒤 Google 캘린더 등록으로 이동하세요.',
    savedBannerText: '예약 기록(병원명 · 일시 · 증상 메모)이 기기에 안전하게 저장되었습니다.',
    directionsHeading: '병원 길찾기 안내 (Google Maps)',
    originLabel: (o) => `출발지: ${o}`,
    currentLocationWord: '현재 위치',
    openMapsDirectionsBtn: 'Google Maps에서 병원 길찾기 열기',
    viewAreaMapBtn: '주변 지도 확인하기',
    nextToCalendarBtn: '[다음: Google Calendar 예약 등록으로 이동 →]',
    page2Title: '2. Google 캘린더 등록 및 통화 기록',
    page2Desc: 'Google 캘린더 등록, 전날 18:00 Gmail 알림 및 가족 CC 공유(Step 4), 또는 대면 진료 모드로 바로 이어집니다.',
    calendarHeading: 'Google Calendar 예약 미리보기',
    step4BoxBadge: 'Step 4: 진료 전날 18:00 알림 ＆ 가족 CC 공유',
    step4BoxDesc: '2개국어 통화 기록, 준비물 체크리스트, 당일 진료 모드(Step 5) 바로가기 링크를 발송합니다.',
    openStep4Btn: '다음: 진료 전날 알림(Gmail) 설정하기 →',
    transcriptAccordionTitle: '예약 통화 대화 기록 보기 (기기 로컬 저장)',
    transcriptCountLabel: (n) => `${n}건`,
    handoffSectionLabel: '병원 도착 후 심리스 연동',
    handoffConsultLinkLabel: '🩺 병원 도착 시: 예약 정보를 이어받아 「대면 진료 모드」 열기',
    backToHubBtn: '홈 화면으로 돌아가기',
    whitelistPlaceholder: '허용된 번호 (예: +819012345678)',
    whitelistDialBtn: '실제 발신 (최대 4분)',
    fallbackSimulatedNotice: 'Twilio 인증 미설정 환경이므로 로컬 모의 통화로 안전하게 전환되었습니다.',
  },
  'fr-FR': {
    ttsOn: 'Audio TTS ON',
    ttsOff: 'Audio OFF',
    endCallBtn: 'Terminer & Vérifier',
    dialingStatus: 'Appel en cours vers la réception IA de la clinique…',
    speakerReceptionist: 'Réception IA (Voix JP)',
    speakerPatient: 'Vous (Patient)',
    replayBtn: 'Réécouter',
    botThinkingStatus: 'La réception prépare une réponse...',
    confirmedTitle: 'Horaire du rendez-vous confirmé',
    confirmedHint:
      'Appuyez ci-dessous pour terminer l’appel, enregistrer le rendez-vous et ouvrir Google Maps & Agenda.',
    confirmedEndBtn: 'Terminer l’appel & Voir l’itinéraire',
    speakingTtsStatus: 'Lecture vocale en japonais (TTS)...',
    openSuggestionsBtn: (n) => `💡 Ouvrir les ${n} réponses IA suggérées ▲`,
    closeSuggestionsBtn: (n) => `💡 Fermer les ${n} réponses IA suggérées ▼`,
    jpTtsBadge: 'Voix JP',
    spokenPrefix: 'Prononcé en JP :',
    savedPhrasesBtn: (n) => `📌 Phrases (${n})`,
    noSavedPhrasesHint: 'Aucune phrase enregistrée (ajout possible à l’étape 3).',
    voiceUnsupportedNotice:
      'La reconnaissance vocale n’est pas prise en charge par ce navigateur. Veuillez saisir du texte.',
    freeInputAriaLabel: 'Message pour la réception de la clinique',
    freeInputPlaceholder: 'Écrivez ou parlez en français — ✨ Polir IA puis 📤 Envoyer',
    voiceBtnStart: '🎤 Voix',
    voiceBtnStop: 'Arrêter',
    voiceAriaStart: 'Saisie vocale',
    voiceAriaStop: 'Arrêter la saisie vocale',
    polishBtn: '✨ Polir IA',
    sendBtn: '📤 Envoyer',
    summarizingTitle: 'Préparation du récapitulatif et de l’itinéraire...',
    summarizingDesc: 'Extraction de la date, de l’heure et des documents à apporter.',
    completedBadge: 'Appel terminé',
    backToCalendarBtn: 'Retour à l’agenda',
    backToDirectionsBtn: 'Retour à l’itinéraire',
    pageIndicator: (p) => `Étape ${p}/2`,
    page1Title: '1. Itinéraire vers la clinique & Récapitulatif',
    page1Desc:
      'Votre rendez-vous est enregistré localement sur cet appareil. Vérifiez l’itinéraire puis passez à Google Calendar.',
    savedBannerText:
      'Rendez-vous enregistré sur cet appareil (clinique, horaire et symptômes).',
    directionsHeading: 'Itinéraire Google Maps',
    originLabel: (o) => `Départ : ${o}`,
    currentLocationWord: 'Position actuelle',
    openMapsDirectionsBtn: 'Ouvrir l’itinéraire dans Google Maps',
    viewAreaMapBtn: 'Voir la carte du quartier',
    nextToCalendarBtn: '[Suivant : Ajouter à Google Calendar →]',
    page2Title: '2. Google Calendar & Transcription de l’appel',
    page2Desc:
      'Ajoutez le rendez-vous à Google Calendar, configurez le rappel Gmail la veille à 18h00 avec copie famille (Step 4) ou ouvrez le mode consultation.',
    calendarHeading: 'Aperçu Google Calendar',
    step4BoxBadge: 'Step 4 : Rappel la veille 18h00 & Copie CC Famille (Gmail)',
    step4BoxDesc:
      'Envoyez la transcription bilingue, la liste des documents et le lien direct Step 5 à vous-même et à un proche.',
    openStep4Btn: 'Suivant : Configurer le rappel Gmail (Step 4) →',
    transcriptAccordionTitle: 'Voir la transcription de l’appel (sauvegarde locale)',
    transcriptCountLabel: (n) => `${n} échanges`,
    handoffSectionLabel: 'Arrivée à la clinique',
    handoffConsultLinkLabel:
      '🩺 Arrivé à la clinique : Ouvrir le mode Consultation face-à-face 180°',
    backToHubBtn: 'Retour à l’accueil',
    whitelistPlaceholder: 'Numéro autorisé (ex. +819012345678)',
    whitelistDialBtn: 'Appeler PSTN (max 4m)',
    fallbackSimulatedNotice:
      'Identifiants Twilio non configurés — basculement sécurisé vers l’appel simulé local.',
  },
};

export const SANDBOX_QUICK_PHRASES_6: Record<
  SupportedLocale,
  readonly SandboxQuickPhraseItem[]
> = {
  'ja-JP': [
    { id: 'yes-please', label: 'はい、お願いします', textJa: 'はい、お願いいたします。' },
    {
      id: 'wait-moment',
      label: '少しお待ちください',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
    },
    {
      id: 'speak-slowly',
      label: 'もう一度ゆっくりお願いします',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
    },
    {
      id: 'using-tts',
      label: 'テキスト読み上げで通話しています',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
    },
  ],
  'en-US': [
    {
      id: 'yes-please',
      label: 'Yes, please',
      textJa: 'はい、お願いいたします。',
      textEn: 'Yes, please.',
    },
    {
      id: 'wait-moment',
      label: 'One moment, please',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
      textEn: 'One moment, please.',
    },
    {
      id: 'speak-slowly',
      label: 'Could you repeat that slowly?',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
      textEn: 'Could you please repeat that slowly?',
    },
    {
      id: 'using-tts',
      label: 'Using text-to-speech voice',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
      textEn: 'I am using text-to-speech voice to communicate.',
    },
  ],
  'cmn-Hans-CN': [
    {
      id: 'yes-please',
      label: '好的，拜托了',
      textJa: 'はい、お願いいたします。',
      textEn: '好的，拜托了。',
    },
    {
      id: 'wait-moment',
      label: '请稍等一下',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
      textEn: '不好意思，请稍等一下。',
    },
    {
      id: 'speak-slowly',
      label: '请再慢一点说一遍',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
      textEn: '劳驾请再慢一点说一遍好吗？',
    },
    {
      id: 'using-tts',
      label: '正在使用AI语音辅助通话',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
      textEn: '我正在使用AI语音朗读辅助通话，请您慢一点讲。',
    },
  ],
  'yue-Hant-HK': [
    {
      id: 'yes-please',
      label: '好呀，唔該晒',
      textJa: 'はい、お願いいたします。',
      textEn: '好呀，唔該晒。',
    },
    {
      id: 'wait-moment',
      label: '唔該等一陣',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
      textEn: '唔好意思，請等一陣。',
    },
    {
      id: 'speak-slowly',
      label: '請慢少少再講一次',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
      textEn: '唔該可唔可以慢少少再講一次？',
    },
    {
      id: 'using-tts',
      label: '用緊AI語音輔助傾電話',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
      textEn: '我用緊AI語音輔助通話，請講慢少少。',
    },
  ],
  'ko-KR': [
    {
      id: 'yes-please',
      label: '네, 부탁드립니다',
      textJa: 'はい、お願いいたします。',
      textEn: '네, 부탁드립니다.',
    },
    {
      id: 'wait-moment',
      label: '잠시만 기다려 주세요',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
      textEn: '죄송하지만 잠시만 기다려 주시겠어요?',
    },
    {
      id: 'speak-slowly',
      label: '조금 천천히 다시 말씀해 주세요',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
      textEn: '조금 천천히 다시 한 번 말씀해 주시겠어요?',
    },
    {
      id: 'using-tts',
      label: 'AI 음성 변환으로 통화 중입니다',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
      textEn: '텍스트 음성 변환(TTS)으로 통화 중입니다. 천천히 말씀해 주세요.',
    },
  ],
  'fr-FR': [
    {
      id: 'yes-please',
      label: 'Oui, s’il vous plaît',
      textJa: 'はい、お願いいたします。',
      textEn: 'Oui, s’il vous plaît.',
    },
    {
      id: 'wait-moment',
      label: 'Un instant, s’il vous plaît',
      textJa: '恐れ入りますが、少しお待ちいただけますでしょうか。',
      textEn: 'Un instant, s’il vous plaît.',
    },
    {
      id: 'speak-slowly',
      label: 'Pouvez-vous répéter lentement ?',
      textJa: '恐れ入りますが、もう一度ゆっくりお話しいただけますでしょうか。',
      textEn: 'Pourriez-vous répéter plus lentement, s’il vous plaît ?',
    },
    {
      id: 'using-tts',
      label: 'J’utilise une voix synthétique IA',
      textJa: 'テキスト読み上げの音声で通話しています。ゆっくりお話しいただけると助かります。',
      textEn: 'J’utilise une synthèse vocale IA pour communiquer.',
    },
  ],
};

export const CONSULT_QUICK_PHRASES_6: Record<
  SupportedLocale,
  readonly ConsultQuickPhraseItem[]
> = {
  'ja-JP': [
    { id: 'yes', label: 'はい', japaneseText: 'はい、その通りです。', englishText: 'Yes, that is correct.' },
    { id: 'no', label: 'いいえ', japaneseText: 'いいえ、ありません。', englishText: 'No, I do not.' },
    {
      id: 'slowly',
      label: '少しゆっくり話してください',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: 'Could you please speak a little more slowly?',
    },
    {
      id: 'allergy',
      label: '薬のアレルギーがあります',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: 'I have a medication allergy. Let me type the medication name for you.',
    },
  ],
  'en-US': [
    { id: 'yes', label: 'Yes', japaneseText: 'はい、その通りです。', englishText: 'Yes, that is correct.' },
    { id: 'no', label: 'No', japaneseText: 'いいえ、ありません。', englishText: 'No, I do not.' },
    {
      id: 'slowly',
      label: 'Please speak a little more slowly',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: 'Could you please speak a little more slowly?',
    },
    {
      id: 'allergy',
      label: 'I have a medication allergy',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: 'I have a medication allergy. Let me type the medication name for you.',
    },
  ],
  'cmn-Hans-CN': [
    { id: 'yes', label: '是的', japaneseText: 'はい、その通りです。', englishText: '是的，没错。' },
    { id: 'no', label: '没有／不是', japaneseText: 'いいえ、ありません。', englishText: '没有／不是。' },
    {
      id: 'slowly',
      label: '请稍微慢一点说',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: '劳驾请稍微慢一点讲好吗？',
    },
    {
      id: 'allergy',
      label: '我有药物过敏',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: '我有药物过敏，我打字告诉您药名。',
    },
  ],
  'yue-Hant-HK': [
    { id: 'yes', label: '係呀', japaneseText: 'はい、その通りです。', englishText: '係，無錯。' },
    { id: 'no', label: '無／唔係', japaneseText: 'いいえ、ありません。', englishText: '無／唔係。' },
    {
      id: 'slowly',
      label: '請講慢少少',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: '唔該可唔可以講慢少少？',
    },
    {
      id: 'allergy',
      label: '我有藥物敏感',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: '我有藥物敏感，我打字話個藥名畀你知。',
    },
  ],
  'ko-KR': [
    { id: 'yes', label: '네', japaneseText: 'はい、その通りです。', englishText: '네, 맞습니다.' },
    { id: 'no', label: '아니요', japaneseText: 'いいえ、ありません。', englishText: '아니요, 없습니다.' },
    {
      id: 'slowly',
      label: '조금 천천히 말씀해 주세요',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: '조금만 천천히 말씀해 주시겠어요?',
    },
    {
      id: 'allergy',
      label: '약물 알레르기가 있습니다',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: '약물 알레르기가 있습니다. 약 이름을 입력해 보여드리겠습니다.',
    },
  ],
  'fr-FR': [
    { id: 'yes', label: 'Oui', japaneseText: 'はい、その通りです。', englishText: 'Oui, tout à fait.' },
    { id: 'no', label: 'Non', japaneseText: 'いいえ、ありません。', englishText: 'Non, pas du tout.' },
    {
      id: 'slowly',
      label: 'Parlez un peu plus lentement',
      japaneseText: '恐れ入りますが、少しゆっくりお話しいただけますでしょうか。',
      englishText: 'Pourriez-vous parler un peu plus lentement ?',
    },
    {
      id: 'allergy',
      label: 'J’ai une allergie médicamenteuse',
      japaneseText: '薬のアレルギーがあります。薬品名を入力してお伝えします。',
      englishText: 'J’ai une allergie médicamenteuse, je vais saisir le nom du médicament.',
    },
  ],
};

export interface GuideCoachCopy {
  headerGuideBtn: string;
  dismissLabel: string;
  hubSelectLanguage: string;
  hubChooseMode: string;
  step0EnterSymptoms: string;
  step0RunTriage: string;
  step0ProceedSearch: string;
  step1EnterSymptoms: string;
  step1ProceedSearch: string;
  step2SelectClinic: string;
  step3StartCall: string;
  callTap3Choice: string;
  callFinishBooking: string;
}

export const GUIDE_COACH_COPY_6: Record<SupportedLocale, GuideCoachCopy> = {
  'ja-JP': {
    headerGuideBtn: '? ガイド',
    dismissLabel: 'ガイドを閉じる',
    hubSelectLanguage: '① まず「あなたの言語」をタップして選択',
    hubChooseMode: '② 「次へ：AI症状トリアージへ進む」をタップして開始',
    step0EnterSymptoms: '① 症状を入力（または「通常受診の例を入力」をタップ）',
    step0RunTriage: '② 公的プロトコルで受診目安を確認するボタンをタップ',
    step0ProceedSearch: '③ 「次へ：希望エリア・日時を選んで病院を探す」をタップ',
    step1EnterSymptoms: '① 主訴を確認・入力（または「例を入力」をタップ）',
    step1ProceedSearch: '② 現在地（GPS）・エリアと希望日時を選んで病院検索へ',
    step2SelectClinic: '③ ピン留めされた模擬クリニックを選択',
    step3StartCall: '④ 内容を確認して AI予約通話を開始',
    callTap3Choice: '💡 ここをタップして AI 3択回答候補から返答',
    callFinishBooking: '✅ 予約確定！タップして経路・カレンダー登録へ',
  },
  'en-US': {
    headerGuideBtn: '? Guide',
    dismissLabel: 'Dismiss guide',
    hubSelectLanguage: '1. Tap your preferred language first',
    hubChooseMode: '2. Tap "Next: Proceed to AI Symptom Triage" to begin',
    step0EnterSymptoms: '1. Enter symptoms (or tap Fill Standard Example)',
    step0RunTriage: '2. Tap to check official triage guidelines',
    step0ProceedSearch: '3. Tap "Next: Choose Preferred Area & Timing"',
    step1EnterSymptoms: '1. Review or enter symptoms (or tap Fill Example)',
    step1ProceedSearch: '2. Pick GPS/Area & Preferred Timing, then Find Clinics',
    step2SelectClinic: '3. Select the pinned safe Mock Clinic',
    step3StartCall: '4. Start the AI Reception Call',
    callTap3Choice: '💡 Tap here to reply using AI 3-Choice Suggestions',
    callFinishBooking: '✅ Confirmed! Tap to save & view Maps / Calendar',
  },
  'cmn-Hans-CN': {
    headerGuideBtn: '? 指引',
    dismissLabel: '关闭指引',
    hubSelectLanguage: '① 请先在上方选择您的语言',
    hubChooseMode: '② 点击“下一步：进入 AI 症状分诊”开始',
    step0EnterSymptoms: '① 输入症状（或点击“填入普通门诊示例”）',
    step0RunTriage: '② 点击核对官方分诊协议',
    step0ProceedSearch: '③ 点击“下一步：选择希望地区与就诊时间”',
    step1EnterSymptoms: '① 确认或输入主要症状（或点击填入示例）',
    step1ProceedSearch: '② 选择当前位置(GPS)／地区与希望时间并搜索医院',
    step2SelectClinic: '③ 选择置顶的安全模拟诊所',
    step3StartCall: '④ 确认开场白并开始 AI 预约通话',
    callTap3Choice: '💡 点击此处展开 AI 3选回复建议',
    callFinishBooking: '✅ 预约完成！点击查看路线与日历登记',
  },
  'yue-Hant-HK': {
    headerGuideBtn: '? 指引',
    dismissLabel: '閂埋指引',
    hubSelectLanguage: '① 請先揀選你嘅語言',
    hubChooseMode: '② 撳「下一步：進入 AI 症狀分流」開始',
    step0EnterSymptoms: '① 輸入症狀（或撳「填入一般門診例子」）',
    step0RunTriage: '② 撳掣核對官方分流指引',
    step0ProceedSearch: '③ 撳「下一步：揀選希望地區同時間」',
    step1EnterSymptoms: '① 確認或輸入主要症狀（或撳填入例子）',
    step1ProceedSearch: '② 揀選而家位置(GPS)／地區同希望時間並搜尋診所',
    step2SelectClinic: '③ 揀選置頂嘅安全模擬診所',
    step3StartCall: '④ 確認內容並開始 AI 預約通話',
    callTap3Choice: '💡 撳呢度打開 AI 3選回答建議',
    callFinishBooking: '✅ 預約確認！撳掣睇路線同日曆登記',
  },
  'ko-KR': {
    headerGuideBtn: '? 가이드',
    dismissLabel: '가이드 닫기',
    hubSelectLanguage: '① 먼저 사용할 언어를 선택하세요',
    hubChooseMode: '② 「다음: AI 증상 트리아지로 진행」 버튼을 누르세요',
    step0EnterSymptoms: '① 증상을 입력하거나 예시 입력 버튼을 누르세요',
    step0RunTriage: '② 공식 프로토콜 긴급도 확인 버튼 클릭',
    step0ProceedSearch: '③ 「다음: 희망 지역 · 진료 시간 선택」 버튼 클릭',
    step1EnterSymptoms: '① 주요 증상 확인 · 입력 (또는 예시 입력 클릭)',
    step1ProceedSearch: '② 현재 위치(GPS)/지역과 희망 시간을 선택해 병원 검색',
    step2SelectClinic: '③ 상단 고정된 안전 모의 클리닉 선택',
    step3StartCall: '④ 첫 인사말 확인 후 AI 예약 통화 시작',
    callTap3Choice: '💡 여기를 눌러 AI 3지선다 답변 후보로 응답하세요',
    callFinishBooking: '✅ 예약 확정! 길찾기 및 캘린더 등록으로 이동',
  },
  'fr-FR': {
    headerGuideBtn: '? Guide',
    dismissLabel: 'Fermer le guide',
    hubSelectLanguage: '① Choisissez d’abord votre langue ci-dessus',
    hubChooseMode: '② Appuyez sur « Suivant : Passer au triage IA » pour commencer',
    step0EnterSymptoms: '① Saisissez vos symptômes (ou utilisez l’exemple)',
    step0RunTriage: '② Vérifiez l’urgence selon le protocole officiel',
    step0ProceedSearch: '③ Passez au choix du quartier (GPS) et de l’horaire',
    step1EnterSymptoms: '① Vérifiez ou saisissez vos symptômes (ou Exemple)',
    step1ProceedSearch: '② Choisissez votre position GPS / quartier et créneau, puis cherchez',
    step2SelectClinic: '③ Sélectionnez la clinique simulée épinglée',
    step3StartCall: '④ Démarrez l’appel de réservation IA',
    callTap3Choice: '💡 Appuyez ici pour choisir parmi les 3 réponses IA',
    callFinishBooking: '✅ Confirmé ! Voir l’itinéraire et Google Calendar',
  },
};

export interface Hub6Copy {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  startPrimaryBtn: string;
  startSubLinksLabel: string;
  subSkipBookingBtn: string;
  subConsultBtn: string;
  bookingBadge: string;
  bookingStart: string;
  bookingTitle: string;
  bookingDesc: string;
  consultBadge: string;
  consultOpen: string;
  consultTitle: string;
  consultDesc: string;
}

export const HUB_COPY_6: Record<SupportedLocale, Hub6Copy> = {
  'ja-JP': {
    heroBadge: '医療アクセス・受診サポート特化モデル',
    heroTitle: '言語を選んで受診サポートを開始',
    heroSubtitle:
      '選択中の言語で、公的プロトコル準拠の症状トリアージ・GPS病院検索・AI電話予約・180度対面通訳を一気通貫でサポートします。',
    startPrimaryBtn: '次へ：AI症状トリアージへ進む →',
    startSubLinksLabel: 'サブ導線（直接開く場合）',
    subSkipBookingBtn: '🏥 トリアージをスキップして病院条件・予約へ',
    subConsultBtn: '🩺 対面診察モードを開く（180度反転UI）',
    bookingBadge: '4ステップ電話予約ウィザード',
    bookingStart: '開始',
    bookingTitle: '🏥 病院を探す・AIで予約電話する',
    bookingDesc:
      '症状・診療科・希望タイミングを整理してクリニックを選び、AI音声（審査用「模擬クリニック」対応）で安全に予約します。',
    consultBadge: '机上平置き・上部180°反転UI',
    consultOpen: '開く',
    consultTitle: '🩺 診察室で使う（対面診察・上下反転モード）',
    consultDesc:
      'スマホを診察机に平置きし、医師側の180度反転表示・リアルタイム翻訳・3択返答・診察後サマリーで対話を支援します。',
  },
  'en-US': {
    heroBadge: 'Medical Access & Consultation Bridge',
    heroTitle: 'Choose Your Language to Begin',
    heroSubtitle:
      'In your selected language, move seamlessly from official symptom triage and GPS clinic search to AI phone booking and 180° consultation.',
    startPrimaryBtn: 'Next: Proceed to AI Symptom Triage →',
    startSubLinksLabel: 'Quick Shortcuts (Direct Access)',
    subSkipBookingBtn: '🏥 Skip Triage → Clinic Search & AI Booking',
    subConsultBtn: '🩺 Open Face-to-Face Consult Mode (180° UI)',
    bookingBadge: 'Step-by-Step AI Booking',
    bookingStart: 'Start',
    bookingTitle: '🏥 Find a Clinic & Book by AI Call',
    bookingDesc:
      'Organize your symptoms & preferred timing, pick a clinic (including the safe Mock Clinic sandbox), and book via AI voice.',
    consultBadge: 'Flat-on-Desk 180° Split UI',
    consultOpen: 'Open',
    consultTitle: '🩺 Use in Exam Room (Face-to-Face 180° Mode)',
    consultDesc:
      'Place your phone flat on the desk to communicate with the doctor via 180° medical Japanese display, instant 3-choice replies & summary.',
  },
  'cmn-Hans-CN': {
    heroBadge: '医疗无障碍与多语言就诊桥梁',
    heroTitle: '选择您的语言开始就诊辅助',
    heroSubtitle: '使用您选择的语言，一站式完成官方标准症状分诊、GPS找医院、AI日语电话预约与诊室180度面对面翻译。',
    startPrimaryBtn: '下一步：进入 AI 症状分诊 →',
    startSubLinksLabel: '其他快捷入口（直接进入）',
    subSkipBookingBtn: '🏥 跳过分诊，直接按地区／时间找医院预约',
    subConsultBtn: '🩺 打开面对面诊疗模式（180度翻转界面）',
    bookingBadge: '4步 AI 电话预约向导',
    bookingStart: '开始',
    bookingTitle: '🏥 查找诊所・使用 AI 拨打预约电话',
    bookingDesc: '整理症状、科室与期望就诊时间，选择诊所（含安全模拟诊所），通过日语AI语音完成预约。',
    consultBadge: '桌面平放・上方180°翻转界面',
    consultOpen: '打开',
    consultTitle: '🩺 在诊室使用（面对面诊疗・上下翻转模式）',
    consultDesc: '将手机平放在诊桌上，上方180度翻转面向医生显示日语医疗表达，下方为您提供3选回复与诊后摘要。',
  },
  'yue-Hant-HK': {
    heroBadge: '醫療無障礙與多語言求診橋樑',
    heroTitle: '揀選語言開始求診支援',
    heroSubtitle: '用你揀選嘅語言，一站式支援官方標準症狀分流、GPS搵診所、AI日語電話預約同診症室180度面對面翻譯。',
    startPrimaryBtn: '下一步：進入 AI 症狀分流 →',
    startSubLinksLabel: '其他快捷入口（直接打開）',
    subSkipBookingBtn: '🏥 跳過分流，直接揀地區／時間搵診所預約',
    subConsultBtn: '🩺 打開面對面診症模式（180度反轉介面）',
    bookingBadge: '4步 AI 電話預約精靈',
    bookingStart: '開始',
    bookingTitle: '🏥 搵診所・用 AI 打電話預約',
    bookingDesc: '整理症狀、專科同希望應診時間，揀選診所（支援安全模擬診所），用日語AI語音完成預約。',
    consultBadge: '放平喺枱面・上方180°反轉介面',
    consultOpen: '打開',
    consultTitle: '🩺 喺診症室用（面對面診症・上下反轉模式）',
    consultDesc: '將手機平放喺診症枱，上方180度反轉畀醫生睇日文醫療表達，下方為你顯示廣東話翻譯同3選回答。',
  },
  'ko-KR': {
    heroBadge: '의료 접근성 · 다국어 진료 브리지',
    heroTitle: '언어를 선택해 진료를 시작하세요',
    heroSubtitle: '선택한 언어로 공식 기준 증상 트리아지, GPS 병원 검색, AI 일본어 전화 예약, 진료실 180도 대면 통역을 지원합니다.',
    startPrimaryBtn: '다음: AI 증상 트리아지로 진행 →',
    startSubLinksLabel: '서브 바로가기 (직접 이동)',
    subSkipBookingBtn: '🏥 트리아지 건너뛰고 지역 · 시간 선택 후 예약',
    subConsultBtn: '🩺 대면 진료 모드 열기 (180° 반전 UI)',
    bookingBadge: '4단계 AI 전화 예약 마법사',
    bookingStart: '시작',
    bookingTitle: '🏥 병원 찾기 · AI 전화 예약하기',
    bookingDesc: '증상 · 진료과 · 희망 시간을 정리해 병원을 고르고 일본어 AI 음성(모의 클리닉 포함)으로 안전하게 예약합니다.',
    consultBadge: '책상 평면 배치 · 상단 180° 반전 UI',
    consultOpen: '열기',
    consultTitle: '🩺 진료실에서 사용 (대면 진료 · 상하 반전 모드)',
    consultDesc: '스마트폰을 진료 책상에 평평하게 놓아 의사에게 180도 회전 화면을 보여주고 3지선다 답변과 요약을 지원합니다.',
  },
  'fr-FR': {
    heroBadge: 'Passerelle d’accès médical multilingue',
    heroTitle: 'Choisissez votre langue de soin',
    heroSubtitle:
      'Dans votre langue, passez du triage officiel et de la recherche GPS de cliniques à la réservation vocale IA et à la consultation à 180°.',
    startPrimaryBtn: 'Suivant : Passer au triage IA des symptômes →',
    startSubLinksLabel: 'Accès directs secondaires',
    subSkipBookingBtn: '🏥 Ignorer le triage → Quartier, horaire & Réservation IA',
    subConsultBtn: '🩺 Ouvrir le mode Consultation face-à-face (UI 180°)',
    bookingBadge: 'Assistant de réservation IA en 4 étapes',
    bookingStart: 'Démarrer',
    bookingTitle: '🏥 Chercher une clinique & Réserver par appel IA',
    bookingDesc:
      'Organisez vos symptômes et créneaux souhaités, choisissez une clinique (avec clinique simulée sécurisée) et réservez en japonais via l’IA.',
    consultBadge: 'Interface à plat sur bureau · Rotation 180°',
    consultOpen: 'Ouvrir',
    consultTitle: '🩺 En salle d’examen (Consultation face-à-face 180°)',
    consultDesc:
      'Posez votre téléphone à plat : le haut pivote à 180° en japonais médical pour le médecin, le bas affiche vos 3 choix et le résumé.',
  },
};

export function getSandboxUiCopy(locale: SupportedLocale): SandboxCallUiCopy {
  return SANDBOX_UI_COPY_6[locale] ?? SANDBOX_UI_COPY_6['ja-JP'];
}

export function getSandboxQuickPhrases6(
  locale: SupportedLocale,
): readonly SandboxQuickPhraseItem[] {
  return SANDBOX_QUICK_PHRASES_6[locale] ?? SANDBOX_QUICK_PHRASES_6['ja-JP'];
}

export function getConsultQuickPhrases6(
  locale: SupportedLocale,
  overseasDoctorMode: boolean,
): readonly ConsultQuickPhraseItem[] {
  if (overseasDoctorMode) {
    return CONSULT_QUICK_PHRASES_6['ja-JP'];
  }
  return CONSULT_QUICK_PHRASES_6[locale] ?? CONSULT_QUICK_PHRASES_6['ja-JP'];
}

export function getGuideCoachCopy(locale: SupportedLocale): GuideCoachCopy {
  return GUIDE_COACH_COPY_6[locale] ?? GUIDE_COACH_COPY_6['ja-JP'];
}

export function getHubCopy6(locale: SupportedLocale): Hub6Copy {
  return HUB_COPY_6[locale] ?? HUB_COPY_6['ja-JP'];
}

export interface WizardUiCopy {
  headerConsultBtn: string;
  backToHomeBtn: string;
  backBtn: string;
  liveCallLabel: string;
  noRealCallDetail: string;
  stepTitles: Record<0 | 1 | 2 | 3 | 4, string>;
  step1Heading: string;
  step1Subheading: string;
  step1GroundingInheritedPrefix: string;
  symptomsLabel: string;
  symptomsPlaceholder: string;
  polishEmptyTitle: string;
  polishingLabel: string;
  polishBtn: string;
  fillExampleBtn: string;
  deptHeading: string;
  deptAria: string;
  timingHeading: string;
  timingHint: string;
  slotPresets: readonly [string, string, string, string, string, string];
  slotChoiceLabels: readonly [string, string, string];
  areaHeading: string;
  useGpsBtn: string;
  fillFieldExampleBtn: string;
  areaExampleValue: string;
  originExampleValue: string;
  areaPresetChips: readonly [string, string, string];
  areaPlaceholder: string;
  originLabel: string;
  originPlaceholder: string;
  gpsUnavailableFallbackArea: string;
  gpsUnavailableMsg: string;
  gpsCoordLabel: (lat: string, lng: string) => string;
  gpsAppliedMsg: string;
  gpsDeclinedMsg: string;
  searchingClinicsBtn: string;
  searchClinicsBtn: string;
  organizedSummaryBadge: string;
  recommendedPrefix: (dept: string) => string;
  pinnedSandboxBadge: string;
  sandboxName: string;
  sandboxDepts: readonly string[];
  sandboxAddress: string;
  sandboxHours: string;
  sandboxFeatures: readonly string[];
  sandboxDistance: string;
  sandboxReason: string;
  selectSandboxBtn: string;
  selectRegularClinicBtn: string;
  preCallNotice: string;
  partnerNameLabel: string;
  openingMsgLabel: string;
  openingMsgPlaceholder: string;
  intentPolishEmptyTitle: string;
  jpGreetingPreviewLabel: string;
  readingVoiceLabel: string;
  startCallBtn: string;
}

export const WIZARD_UI_COPY_6: Record<SupportedLocale, WizardUiCopy> = {
  'ja-JP': {
    headerConsultBtn: '対面診察へ',
    backToHomeBtn: 'トップへ戻る',
    backBtn: '戻る',
    liveCallLabel: 'AI模擬受付通話',
    noRealCallDetail: '外部発信なし',
    stepTitles: {
      0: 'AIマルチモーダル症状トリアージ',
      1: '希望エリア・GPS・希望日時・病院検索',
      2: 'スマート病院検索・選定',
      3: '発信前の最終確認＆よく使う文',
      4: 'AI模擬クリニック通話＆予約完了',
    },
    step1Heading: 'Step 1：受診条件（現在地GPS・希望エリア・希望日時）＆ 病院検索',
    step1Subheading:
      '現在地（GPS）または駅名エリアと受診希望日時を選ぶと、推奨診療科に対応する周辺クリニックを検索します。',
    step1GroundingInheritedPrefix: 'Step 0 判定引き継ぎ済み：',
    symptomsLabel: '1. 主訴・具体的な要件',
    symptomsPlaceholder:
      '例：昨日の夜から38度の熱と喉の痛みがあります。今日受診できる初診予約を取りたいです。',
    polishEmptyTitle: 'メモを入力するとAIブラッシュアップが使えます',
    polishingLabel: '整形中...',
    polishBtn: '✨ AIブラッシュアップ',
    fillExampleBtn: '例を入力',
    deptHeading: '2. 希望する診療科',
    deptAria: '希望する診療科',
    timingHeading: '3. 受診希望タイミング・日時候補（第1〜第3希望）',
    timingHint:
      '「最短・今日中・曜日指定」と希望枠をここで選ぶと、病院検索の絞り込みと予約通話の希望時間に自動引き継ぎされます。',
    slotPresets: [
      '今日の午前（9:30〜12:00）',
      '今日の午後（14:00〜17:00）',
      '明日の午前（10:00〜12:00）',
      '明日の午後（14:00〜17:00）',
      '明後日の午前（10:00〜12:00）',
      '最短で空いている日時',
    ],
    slotChoiceLabels: ['第1希望', '第2希望', '第3希望'],
    areaHeading: '4. 希望エリア',
    useGpsBtn: '📍 現在地を使う（GPS）',
    fillFieldExampleBtn: '✨ 例を入力',
    areaExampleValue: '渋谷駅周辺',
    originExampleValue: '新宿駅',
    areaPresetChips: ['新宿駅周辺', '東京駅周辺', '渋谷駅周辺'],
    areaPlaceholder: 'GPSを使わない場合は手入力（例：新宿駅周辺・東京駅）',
    originLabel: '出発地・スタート地点（任意・空欄時は「現在地」を使用）',
    originPlaceholder: '例：新宿駅、自宅最寄り駅（空欄なら現在地から経路案内）',
    gpsUnavailableFallbackArea: '東京駅周辺（手入力エリア）',
    gpsUnavailableMsg: 'このブラウザではGPS測位が利用できないため、駅名エリア欄から手入力できます。',
    gpsCoordLabel: (lat, lng) => `現在地周辺（北緯${lat}・東経${lng}）`,
    gpsAppliedMsg: '現在地の座標エリアを反映しました（経路案内の出発地も「現在地」を使用します）。',
    gpsDeclinedMsg: '現在地の共有がオフのため、下の入力欄に駅名・地域名を手入力してください。',
    searchingClinicsBtn: '症状・診療科を整理しています...',
    searchClinicsBtn: '症状・診療科を整理して検索（Step 2へ）',
    organizedSummaryBadge: '整理された受診目安・症状サマリー',
    recommendedPrefix: (dept) => `推奨診療科: ${dept}`,
    pinnedSandboxBadge: '審査・検証用ピン留め（誤発信防止・AI受付対応）',
    sandboxName: '[審査・検証用] EchoBridge Care 模擬クリニック',
    sandboxDepts: ['総合内科', '耳鼻咽喉科', '皮膚科', '小児科'],
    sandboxAddress: '東京都千代田区丸の内1-9-1 メディカルモール3F（模擬・東京駅徒歩3分）',
    sandboxHours: '平日・土曜 9:00〜18:00（模擬受付は24時間対応）',
    sandboxFeatures: [
      'AI音声・テキスト予約対応',
      '外部電話発信なし（安全テスト）',
      '多言語・発話困難サポート',
    ],
    sandboxDistance: '現在地・指定エリアから案内可能（テスト専用）',
    sandboxReason:
      '実在の病院へ電話をかけずに、AI模擬受付との双方向音声・テキスト予約から経路案内・カレンダー登録まで最後まで体験できます。',
    selectSandboxBtn: 'この模擬クリニックを選んで Step 3 へ進む',
    selectRegularClinicBtn: 'このクリニックを選んで Step 3 へ進む',
    preCallNotice:
      'Step 1・2から自動生成された用件文を確認・微調整してから、AI模擬受付通話を開始できます（外部への実際の電話発信は行われません）。',
    partnerNameLabel: '相手の名前（医療機関名）',
    openingMsgLabel: '最初に伝える用件',
    openingMsgPlaceholder: '症状と希望日時候補を含む最初の用件...',
    intentPolishEmptyTitle: '用件を入力するとAIブラッシュアップが使えます',
    jpGreetingPreviewLabel: '相手が出たときに読み上げる日本語',
    readingVoiceLabel: '読み上げの声',
    startCallBtn: 'AI模擬クリニックへ予約通話を開始（Step 4へ）',
  },
  'en-US': {
    headerConsultBtn: 'Consult Mode',
    backToHomeBtn: 'Back to Home',
    backBtn: 'Back',
    liveCallLabel: 'AI Reception Call',
    noRealCallDetail: 'No real call',
    stepTitles: {
      0: 'AI Multimodal Symptom Triage',
      1: 'Preferred Area (GPS), Timing & Clinic Search',
      2: 'Smart Clinic Search & Selection',
      3: 'Final Pre-Call Review & Quick Phrases',
      4: 'AI Mock Clinic Call & Post-Call Actions',
    },
    step1Heading: 'Step 1: Visit Preferences (Current GPS, Area & Timing) & Clinic Search',
    step1Subheading:
      'Select your GPS location or station area and preferred timing to search nearby clinics for your department.',
    step1GroundingInheritedPrefix: 'Carried over from Step 0:',
    symptomsLabel: '1. Symptoms & Specific Request',
    symptomsPlaceholder:
      'e.g., 38°C fever and sore throat since last night. Looking for a first-visit appointment.',
    polishEmptyTitle: 'Enter your symptoms first to polish with AI',
    polishingLabel: 'Polishing...',
    polishBtn: '✨ AI Polish',
    fillExampleBtn: 'Fill Example',
    deptHeading: '2. Preferred Department',
    deptAria: 'Preferred Department',
    timingHeading: '3. Preferred Timing & Date/Time Slots',
    timingHint:
      'Choose Earliest / Today / Weekday and up to 3 preferred slots — automatically carried over to clinic search & AI call.',
    slotPresets: [
      'Today AM (9:30–12:00)',
      'Today PM (14:00–17:00)',
      'Tomorrow AM (10:00–12:00)',
      'Tomorrow PM (14:00–17:00)',
      'Day after tomorrow AM',
      'Earliest available slot',
    ],
    slotChoiceLabels: ['1st Choice', '2nd Choice', '3rd Choice'],
    areaHeading: '4. Preferred Area',
    useGpsBtn: '📍 Use Current Location (GPS)',
    fillFieldExampleBtn: '✨ Fill Example',
    areaExampleValue: 'Around Shibuya Station',
    originExampleValue: 'Shinjuku Station',
    areaPresetChips: ['Shinjuku Sta.', 'Tokyo Sta.', 'Shibuya Sta.'],
    areaPlaceholder: 'Or type manually: e.g., Shinjuku Station / Shibuya',
    originLabel: 'Starting Point / Origin for Directions (Optional — blank uses Current Location)',
    originPlaceholder: 'e.g., Shinjuku Station, Home Station (blank = Current Location)',
    gpsUnavailableFallbackArea: 'Near Tokyo Station (Manual Area)',
    gpsUnavailableMsg:
      'GPS is unavailable in this browser. Filled a sample station area — feel free to edit manually.',
    gpsCoordLabel: (lat, lng) => `Current Location (${lat}, ${lng})`,
    gpsAppliedMsg: 'Applied your current GPS area (directions will start from Current Location).',
    gpsDeclinedMsg:
      'Location permission was declined. Please enter a station or neighborhood manually below.',
    searchingClinicsBtn: 'Organizing & Finding Clinics...',
    searchClinicsBtn: 'Analyze Symptoms & Find Clinics (Step 2)',
    organizedSummaryBadge: 'Organized Triage Summary',
    recommendedPrefix: (dept) => `Recommended: ${dept}`,
    pinnedSandboxBadge: 'Pinned Safe Sandbox · No Real Call',
    sandboxName: '[Review Sandbox] EchoBridge Care Mock Clinic',
    sandboxDepts: ['Internal Medicine', 'ENT', 'Dermatology', 'Pediatrics'],
    sandboxAddress: '1-9-1 Marunouchi, Chiyoda-ku, Tokyo (Mock · 3 min walk from Tokyo Sta.)',
    sandboxHours: 'Mon–Sat 9:00–18:00 (24/7 AI Reception Sandbox)',
    sandboxFeatures: [
      'AI Voice & Text Booking',
      'Safe Test (No Real Outbound Call)',
      'Multilingual & Speech-Impairment Support',
    ],
    sandboxDistance: 'Safe Test Sandbox (No real phone call placed)',
    sandboxReason:
      'Safely test end-to-end AI Japanese voice & text booking, directions, and Google Calendar registration without dialing a real hospital.',
    selectSandboxBtn: 'Select Mock Clinic & Proceed to Step 3',
    selectRegularClinicBtn: 'Select This Clinic (Demo Call) → Step 3',
    preCallNotice:
      'Review the auto-generated opening message below before starting the in-browser AI reception call (no external phone call is placed).',
    partnerNameLabel: 'Clinic / Recipient Name',
    openingMsgLabel: 'Opening Message',
    openingMsgPlaceholder: 'Your symptoms and preferred appointment times...',
    intentPolishEmptyTitle: 'Enter your message first to polish with AI',
    jpGreetingPreviewLabel: 'Spoken in Japanese when the call connects',
    readingVoiceLabel: 'Reading Voice',
    startCallBtn: 'Start AI Reception Call (Step 4)',
  },
  'cmn-Hans-CN': {
    headerConsultBtn: '面对面诊疗',
    backToHomeBtn: '返回首页',
    backBtn: '返回',
    liveCallLabel: 'AI模拟前台通话',
    noRealCallDetail: '无外部拨号',
    stepTitles: {
      0: 'AI多模态症状分诊',
      1: '希望地区・GPS定位・期望时间・医院搜索',
      2: '智能医院检索与选择',
      3: '拨号前最终确认与常用语',
      4: 'AI模拟诊所通话与预约完成',
    },
    step1Heading: 'Step 1：就诊条件（当前GPS・希望地区・期望时间）与医院检索',
    step1Subheading: '选择当前位置（GPS）或车站区域及期望就诊时间，系统将检索对应推荐科室的附近诊所。',
    step1GroundingInheritedPrefix: '已继承 Step 0 官方分诊结果：',
    symptomsLabel: '1. 主要症状与具体需求',
    symptomsPlaceholder: '例如：昨晚开始发烧38度、嗓子疼，希望预约今天可以初诊的医院。',
    polishEmptyTitle: '请先输入症状后再使用 AI 润色',
    polishingLabel: '润色中...',
    polishBtn: '✨ AI润色',
    fillExampleBtn: '填入示例',
    deptHeading: '2. 期望就诊科室',
    deptAria: '期望就诊科室',
    timingHeading: '3. 期望就诊时间与候选时段（第1〜第3志愿）',
    timingHint: '选择“最快／今天之内／指定星期”及候选时段后，将自动同步至医院筛选与日语预约通话。',
    slotPresets: [
      '今天上午（9:30〜12:00）',
      '今天下午（14:00〜17:00）',
      '明天上午（10:00〜12:00）',
      '明天下午（14:00〜17:00）',
      '后天上午（10:00〜12:00）',
      '最早可约的时间',
    ],
    slotChoiceLabels: ['第1志愿', '第2志愿', '第3志愿'],
    areaHeading: '4. 希望就诊地区（GPS当前位置 或 车站名）',
    useGpsBtn: '📍 使用当前位置（GPS）',
    fillFieldExampleBtn: '✨ 填入示例',
    areaExampleValue: '涩谷站周边',
    originExampleValue: '新宿站',
    areaPresetChips: ['新宿站周边', '东京站周边', '涩谷站周边'],
    areaPlaceholder: '不使用GPS时可手动输入（例：新宿站周边・东京站）',
    originLabel: '路线导航出发地（选填・留空默认使用“当前位置”）',
    originPlaceholder: '例如：新宿站、住所最近车站（留空则从当前位置导航）',
    gpsUnavailableFallbackArea: '东京站周边（手动输入区域）',
    gpsUnavailableMsg: '当前浏览器无法使用GPS定位，已填入示例区域，您可自由修改。',
    gpsCoordLabel: (lat, lng) => `当前位置周边（北纬${lat}・东经${lng}）`,
    gpsAppliedMsg: '已填入当前GPS坐标区域（路线导航出发地也将使用“当前位置”）。',
    gpsDeclinedMsg: '未开启位置权限，请在下方输入框手动填写车站或地区名。',
    searchingClinicsBtn: '正在整理症状并检索附近医院...',
    searchClinicsBtn: '按此条件检索附近诊所（下一步）',
    organizedSummaryBadge: '已整理的就诊参考与症状摘要',
    recommendedPrefix: (dept) => `推荐科室: ${dept}`,
    pinnedSandboxBadge: '评审验证专用置顶（防误拨・支持AI日语前台）',
    sandboxName: '[评审验证专用] EchoBridge Care 模拟诊所',
    sandboxDepts: ['综合内科', '耳鼻咽喉科', '皮肤科', '小儿科'],
    sandboxAddress: '东京都千代田区丸之内1-9-1 医疗中心3F（模拟・距东京站步行3分钟）',
    sandboxHours: '周一至周六 9:00〜18:00（AI模拟前台24小时开放）',
    sandboxFeatures: ['支持AI语音与文字预约', '无外部真实拨号（安全沙盒）', '多语言与发声障碍支持'],
    sandboxDistance: '安全测试沙盒（不会拨打真实医院电话）',
    sandboxReason: '无需拨打真实医院电话，即可完整体验日语AI语音预约、Google地图导航与日历登记全流程。',
    selectSandboxBtn: '选择此模拟诊所并前往确认画面',
    selectRegularClinicBtn: '选择此诊所（演示通话）→ 下一步',
    preCallNotice: '请确认下方自动生成的开场说明，确认无误后即可开始 AI 日语前台预约通话（不会向外拨打真实电话）。',
    partnerNameLabel: '联系医院名称',
    openingMsgLabel: '开场传达内容',
    openingMsgPlaceholder: '包含症状与期望就诊时间的开场说明...',
    intentPolishEmptyTitle: '请先输入内容后再使用 AI 润色',
    jpGreetingPreviewLabel: '电话接通时将用日语朗读的内容',
    readingVoiceLabel: '日语朗读音色',
    startCallBtn: '开始 AI 模拟诊所预约通话',
  },
  'yue-Hant-HK': {
    headerConsultBtn: '面對面診症',
    backToHomeBtn: '返去主頁',
    backBtn: '返去',
    liveCallLabel: 'AI模擬接待通話',
    noRealCallDetail: '無外部撥號',
    stepTitles: {
      0: 'AI多模態症狀分流',
      1: '希望地區・GPS定位・希望時間・診所搜尋',
      2: '智能診所搜尋同揀選',
      3: '打出前最後確認同常用句',
      4: 'AI模擬診所通話同預約完成',
    },
    step1Heading: 'Step 1：求診條件（而家位置GPS・希望地區・希望時間）＆ 搜尋診所',
    step1Subheading: '揀選而家位置（GPS）或車站地區同希望應診時間，系統會搜尋對應建議專科嘅附近診所。',
    step1GroundingInheritedPrefix: '已帶入 Step 0 官方分流結果：',
    symptomsLabel: '1. 主要症狀同具體要求',
    symptomsPlaceholder: '例如：尋晚開始發燒38度同喉嚨痛，想預約今日可以睇初診嘅診所。',
    polishEmptyTitle: '請先輸入症狀再用 AI 潤飾',
    polishingLabel: '潤飾緊...',
    polishBtn: '✨ AI潤飾',
    fillExampleBtn: '填入例子',
    deptHeading: '2. 希望求診專科',
    deptAria: '希望求診專科',
    timingHeading: '3. 希望應診時間同候補時段（第1〜第3選擇）',
    timingHint: '揀選「最快／今日之內／指定星期」同候補時段後，會自動帶入診所篩選同日語預約通話。',
    slotPresets: [
      '今日朝早（9:30〜12:00）',
      '今日下晝（14:00〜17:00）',
      '聽日朝早（10:00〜12:00）',
      '聽日下晝（14:00〜17:00）',
      '後日朝早（10:00〜12:00）',
      '最早有位嘅時間',
    ],
    slotChoiceLabels: ['第1選擇', '第2選擇', '第3選擇'],
    areaHeading: '4. 希望地區（GPS而家位置 或 車站名）',
    useGpsBtn: '📍 用而家位置（GPS）',
    fillFieldExampleBtn: '✨ 填入例子',
    areaExampleValue: '澀谷站附近',
    originExampleValue: '新宿站',
    areaPresetChips: ['新宿站附近', '東京站附近', '澀谷站附近'],
    areaPlaceholder: '唔用GPS可以自己打字（例：新宿站附近・東京站）',
    originLabel: '路線導航出發地點（可選填・留空會用「而家位置」）',
    originPlaceholder: '例如：新宿站、酒店附近車站（留空由而家位置導航）',
    gpsUnavailableFallbackArea: '東京站附近（手動輸入地區）',
    gpsUnavailableMsg: '呢個瀏覽器用唔到GPS定位，已填入例子地區，你可以自由修改。',
    gpsCoordLabel: (lat, lng) => `而家位置附近（北緯${lat}・東經${lng}）`,
    gpsAppliedMsg: '已反映而家嘅GPS座標地區（路線導航出發地亦會用「而家位置」）。',
    gpsDeclinedMsg: '未開啟位置權限，請喺下面輸入框手動輸入車站或地區名。',
    searchingClinicsBtn: '緊係整理緊症狀同搜尋附近診所...',
    searchClinicsBtn: '用呢個條件搜尋附近診所（下一步）',
    organizedSummaryBadge: '已整理嘅求診參考同症狀摘要',
    recommendedPrefix: (dept) => `建議專科: ${dept}`,
    pinnedSandboxBadge: '評審驗證專用置頂（防誤撥・支援AI日語接待處）',
    sandboxName: '[評審驗證專用] EchoBridge Care 模擬診所',
    sandboxDepts: ['綜合內科', '耳鼻喉科', '皮膚科', '兒科'],
    sandboxAddress: '東京都千代田區丸之內1-9-1 醫療大樓3F（模擬・東京站行3分鐘）',
    sandboxHours: '星期一至六 9:00〜18:00（AI模擬接待處24小時開放）',
    sandboxFeatures: ['支援AI語音同文字預約', '無外部真實撥號（安全沙盒）', '多語言同發聲困難支援'],
    sandboxDistance: '安全測試沙盒（唔會打出真實診所電話）',
    sandboxReason: '唔使打電話畀真實診所，都可以安全體驗日語AI語音預約、Google Maps路線同日曆登記全過程。',
    selectSandboxBtn: '揀選呢間模擬診所並前往確認畫面',
    selectRegularClinicBtn: '揀選呢間診所（示範通話）→ 下一步',
    preCallNotice: '請確認下面自動產生嘅開場內容，確認後即可開始 AI 日語接待處預約通話（唔會對外打出真實電話）。',
    partnerNameLabel: '診所／醫療機構名稱',
    openingMsgLabel: '一開頭要講嘅內容',
    openingMsgPlaceholder: '包含症狀同希望應診時間嘅開場內容...',
    intentPolishEmptyTitle: '請先輸入內容再用 AI 潤飾',
    jpGreetingPreviewLabel: '接通電話時會用日文讀出嘅內容',
    readingVoiceLabel: '日語發聲音色',
    startCallBtn: '開始 AI 模擬診所預約通話',
  },
  'ko-KR': {
    headerConsultBtn: '대면 진료',
    backToHomeBtn: '홈으로',
    backBtn: '뒤로',
    liveCallLabel: 'AI 모의 접수 통화',
    noRealCallDetail: '외부 발신 없음',
    stepTitles: {
      0: 'AI 멀티모달 증상 트리아지',
      1: '희망 지역 · GPS · 진료 시간 · 병원 검색',
      2: '스마트 병원 검색 및 선택',
      3: '발신 전 최종 확인 및 자주 쓰는 문구',
      4: 'AI 모의 클리닉 통화 및 예약 완료',
    },
    step1Heading: 'Step 1: 수진 조건(현재 위치 GPS · 희망 지역 · 희망 일시) 및 병원 검색',
    step1Subheading: '현재 위치(GPS) 또는 역 주변 지역과 희망 진료 일시를 선택하면 권장 진료과에 맞는 병원을 검색합니다.',
    step1GroundingInheritedPrefix: 'Step 0 공식 트리아지 결과 연동됨:',
    symptomsLabel: '1. 주요 증상 및 요청 사항',
    symptomsPlaceholder: '예: 어젯밤부터 38도 열과 인후통이 있어 오늘 초진 가능한 병원을 예약하고 싶습니다.',
    polishEmptyTitle: '증상을 먼저 입력하면 AI 다듬기를 사용할 수 있습니다',
    polishingLabel: '다듬는 중...',
    polishBtn: '✨ AI 다듬기',
    fillExampleBtn: '예시 입력',
    deptHeading: '2. 희망 진료과',
    deptAria: '희망 진료과',
    timingHeading: '3. 희망 진료 시간대 및 후보 일시 (1~3순위)',
    timingHint: '「최단 시간 · 오늘 중 · 요일 지정」과 희망 시간대를 선택하면 병원 검색 필터와 일본어 예약 통화에 자동 반영됩니다.',
    slotPresets: [
      '오늘 오전 (9:30~12:00)',
      '오늘 오후 (14:00~17:00)',
      '내일 오전 (10:00~12:00)',
      '내일 오후 (14:00~17:00)',
      '모레 오전 (10:00~12:00)',
      '가장 빠른 가능 시간',
    ],
    slotChoiceLabels: ['1순위 희망', '2순위 희망', '3순위 희망'],
    areaHeading: '4. 희망 지역 (현재 위치 GPS 또는 역 이름)',
    useGpsBtn: '📍 현재 위치 사용 (GPS)',
    fillFieldExampleBtn: '✨ 예시 입력',
    areaExampleValue: '시부야역 주변',
    originExampleValue: '신주쿠역',
    areaPresetChips: ['신주쿠역 주변', '도쿄역 주변', '시부야역 주변'],
    areaPlaceholder: 'GPS를 쓰지 않을 경우 직접 입력 (예: 신주쿠역 주변 · 도쿄역)',
    originLabel: '길찾기 출발지 (선택 · 비워두면 「현재 위치」 사용)',
    originPlaceholder: '예: 신주쿠역, 숙소 근처 역 (비워두면 현재 위치에서 안내)',
    gpsUnavailableFallbackArea: '도쿄역 주변 (직접 입력 지역)',
    gpsUnavailableMsg: '이 브라우저에서는 GPS 측위를 사용할 수 없어 예시 역 지역을 입력했습니다. 자유롭게 수정하세요.',
    gpsCoordLabel: (lat, lng) => `현재 위치 주변 (북위 ${lat} · 동경 ${lng})`,
    gpsAppliedMsg: '현재 GPS 좌표 지역을 반영했습니다 (길찾기 출발지도 「현재 위치」로 설정됩니다).',
    gpsDeclinedMsg: '위치 권한이 꺼져 있습니다. 아래 입력란에 역 이름이나 지역명을 직접 입력해 주세요.',
    searchingClinicsBtn: '증상 · 진료과 정리 및 주변 병원 검색 중...',
    searchClinicsBtn: '이 조건으로 주변 병원 검색하기 (다음)',
    organizedSummaryBadge: '정리된 수진 안내 · 증상 요약',
    recommendedPrefix: (dept) => `권장 진료과: ${dept}`,
    pinnedSandboxBadge: '심사 · 검증용 상단 고정 (오발신 방지 · AI 접수 지원)',
    sandboxName: '[심사 · 검증용] EchoBridge Care 모의 클리닉',
    sandboxDepts: ['종합내과', '이비인후과', '피부과', '소아과'],
    sandboxAddress: '도쿄도 지요다구 마루노우치 1-9-1 메디컬몰 3F (모의 · 도쿄역 도보 3분)',
    sandboxHours: '월~토 9:00~18:00 (AI 모의 접수는 24시간 대응)',
    sandboxFeatures: ['AI 음성 · 텍스트 예약 지원', '실제 전화 발신 없음 (안전 테스트)', '다국어 · 발화 장애 지원'],
    sandboxDistance: '안전 테스트 전용 클리닉 (실제 병원 발신 없음)',
    sandboxReason: '실제 병원에 전화를 걸지 않고 일본어 AI 접수 통화, 길찾기, Google 캘린더 등록까지 끝까지 안전하게 검증할 수 있습니다.',
    selectSandboxBtn: '이 모의 클리닉을 선택하고 확인 화면으로 이동',
    selectRegularClinicBtn: '이 클리닉 선택 (데모 통화) → 다음',
    preCallNotice: '자동 생성된 첫 인사말을 확인 · 수정한 뒤 AI 모의 접수 통화를 시작할 수 있습니다 (외부 실제 전화 발신 없음).',
    partnerNameLabel: '병원 / 의료기관 이름',
    openingMsgLabel: '처음 전달할 용건',
    openingMsgPlaceholder: '증상과 희망 진료 일시를 포함한 첫 용건...',
    intentPolishEmptyTitle: '내용을 입력하면 AI 다듬기를 사용할 수 있습니다',
    jpGreetingPreviewLabel: '통화 연결 시 일본어로 읽어줄 인사말',
    readingVoiceLabel: '일본어 음성 선택',
    startCallBtn: 'AI 모의 클리닉 예약 통화 시작하기',
  },
  'fr-FR': {
    headerConsultBtn: 'Consultation',
    backToHomeBtn: 'Accueil',
    backBtn: 'Retour',
    liveCallLabel: 'Appel réception IA',
    noRealCallDetail: 'Appel simulé',
    stepTitles: {
      0: 'Triage IA multimodal des symptômes',
      1: 'Quartier (GPS), Horaire souhaité & Recherche',
      2: 'Recherche intelligente & Choix de la clinique',
      3: 'Vérification avant appel & Phrases rapides',
      4: 'Appel IA avec la clinique & Confirmation',
    },
    step1Heading: 'Step 1 : Critères de visite (Position GPS, Quartier & Horaire) & Recherche',
    step1Subheading:
      'Choisissez votre position GPS ou une gare ainsi que vos créneaux souhaités pour trouver les cliniques adaptées.',
    step1GroundingInheritedPrefix: 'Transmis depuis le triage officiel Step 0 :',
    symptomsLabel: '1. Symptômes & Demande précise',
    symptomsPlaceholder:
      'ex. Fièvre à 38 °C et mal de gorge depuis hier soir. Je cherche un premier rendez-vous.',
    polishEmptyTitle: 'Saisissez vos symptômes avant d’utiliser Polir IA',
    polishingLabel: 'Polissage...',
    polishBtn: '✨ Polir IA',
    fillExampleBtn: 'Exemple',
    deptHeading: '2. Spécialité souhaitée',
    deptAria: 'Spécialité souhaitée',
    timingHeading: '3. Horaire souhaité & Créneaux (1er au 3e choix)',
    timingHint:
      'Sélectionnez « Au plus tôt / Aujourd’hui / Par jour » et jusqu’à 3 créneaux — transmis automatiquement à la recherche et à l’appel IA.',
    slotPresets: [
      'Aujourd’hui matin (9h30–12h00)',
      'Aujourd’hui après-midi (14h00–17h00)',
      'Demain matin (10h00–12h00)',
      'Demain après-midi (14h00–17h00)',
      'Après-demain matin (10h00–12h00)',
      'Au plus tôt disponible',
    ],
    slotChoiceLabels: ['1er choix', '2e choix', '3e choix'],
    areaHeading: '4. Quartier souhaité (GPS actuel ou Gare)',
    useGpsBtn: '📍 Utiliser ma position (GPS)',
    fillFieldExampleBtn: '✨ Exemple',
    areaExampleValue: 'Gare de Shibuya',
    originExampleValue: 'Gare de Shinjuku',
    areaPresetChips: ['Gare Shinjuku', 'Gare Tokyo', 'Gare Shibuya'],
    areaPlaceholder: 'Ou saisissez manuellement : ex. Gare de Shinjuku / Shibuya',
    originLabel: 'Point de départ pour l’itinéraire (Optionnel — vide = Position actuelle)',
    originPlaceholder: 'ex. Gare de Shinjuku, Hôtel (vide = Position actuelle)',
    gpsUnavailableFallbackArea: 'Près de la gare de Tokyo (saisie manuelle)',
    gpsUnavailableMsg:
      'Le GPS n’est pas disponible sur ce navigateur. Un quartier exemple a été prérempli — modifiable librement.',
    gpsCoordLabel: (lat, lng) => `Position actuelle (${lat}, ${lng})`,
    gpsAppliedMsg: 'Zone GPS actuelle appliquée (l’itinéraire partira de votre position actuelle).',
    gpsDeclinedMsg:
      'Accès à la position refusé. Veuillez saisir une gare ou un quartier ci-dessous.',
    searchingClinicsBtn: 'Analyse et recherche des cliniques...',
    searchClinicsBtn: 'Rechercher les cliniques avec ces critères (Suivant)',
    organizedSummaryBadge: 'Résumé structuré de l’orientation',
    recommendedPrefix: (dept) => `Spécialité recommandée : ${dept}`,
    pinnedSandboxBadge: 'Clinique simulée sécurisée · Aucun appel externe',
    sandboxName: '[Bac à sable d’évaluation] Clinique simulée EchoBridge Care',
    sandboxDepts: ['Médecine interne', 'ORL', 'Dermatologie', 'Pédiatrie'],
    sandboxAddress: '1-9-1 Marunouchi, Chiyoda-ku, Tokyo (Simulé · 3 min à pied de Tokyo Sta.)',
    sandboxHours: 'Lun–Sam 9h00–18h00 (Réception IA simulée 24h/24)',
    sandboxFeatures: [
      'Réservation vocale & texte IA',
      'Test sécurisé (aucun appel externe)',
      'Support multilingue & troubles de la parole',
    ],
    sandboxDistance: 'Clinique de test sécurisée (aucun appel réel émis)',
    sandboxReason:
      'Testez de bout en bout l’appel vocal IA en japonais, l’itinéraire Google Maps et l’ajout Google Calendar sans appeler un vrai hôpital.',
    selectSandboxBtn: 'Choisir la clinique simulée & Continuer',
    selectRegularClinicBtn: 'Choisir cette clinique (Appel démo) → Suivant',
    preCallNotice:
      'Vérifiez le message d’ouverture généré ci-dessous avant de lancer l’appel IA simulé (aucun appel téléphonique externe n’est passé).',
    partnerNameLabel: 'Nom de la clinique / destinataire',
    openingMsgLabel: 'Message d’ouverture',
    openingMsgPlaceholder: 'Vos symptômes et créneaux de rendez-vous souhaités...',
    intentPolishEmptyTitle: 'Saisissez un message avant d’utiliser Polir IA',
    jpGreetingPreviewLabel: 'Message prononcé en japonais à la connexion de l’appel',
    readingVoiceLabel: 'Voix de synthèse (TTS)',
    startCallBtn: 'Démarrer l’appel IA avec la clinique',
  },
};

export function getWizardUiCopy(locale: SupportedLocale): WizardUiCopy {
  return WIZARD_UI_COPY_6[locale] ?? WIZARD_UI_COPY_6['ja-JP'];
}

export interface SharedUiCopy {
  // DemoDataNotice
  demoUserTitle: string;
  demoUserBody: string;
  // LocalStorageBadge
  localCompactLabel: string;
  localCompactTitle: string;
  localFullTitle: string;
  localFullBody: string;
  // CareAiModeBadge
  aiGeminiActive: string;
  aiLocalDemo: string;
  // CustomPhrasesSection
  phrasesSetupTitle: string;
  phrasesSavedCount: (count: number) => string;
  phrasesFractionCount: (count: number, max: number) => string;
  phrasesSetupDesc: string;
  phrasesPrivacyNotice: string;
  phrasesSaveFailedNotice: string;
  phrasesListAria: string;
  phrasesEditBtn: string;
  phrasesEditAria: (text: string) => string;
  phrasesDeleteBtn: string;
  phrasesDeleteAria: (text: string) => string;
  phrasesEditHeading: string;
  phrasesAddHeading: string;
  phrasesInsertExampleBtn: string;
  phrasesPlaceholderPrefix: (example: string) => string;
  phrasesConfirmEditBtn: string;
  phrasesConfirmAddBtn: string;
  phrasesCancelBtn: string;
  phrasesAutoCommitHint: string;
  phrasesSaveChangesBtn: string;
  phrasesSaveBtn: string;
  phrasesDeleteAllBtn: string;
  phrasesDeleteAllConfirm: string;
  phrasesDoneBtn: string;
  phrasesCallHeading: string;
  phrasesCallEmptyDesc: string;
  phrasesCallSendBtn: string;
  phrasesCallEditBtn: string;
  phrasesExamples: readonly [string, string, string];
  // HomeHistorySection
  historyHeading: string;
  historyCounts: (bookings: number, consults: number) => string;
  historyEmpty: string;
  historyLatestConsult: string;
  historyLatestBooking: string;
  historyCloseBtn: string;
  historyDetailsBtn: string;
  historyConsultListHeading: (count: number) => string;
  historyDeleteConsultAria: string;
  historyDiagnosticPoints: string;
  historyPrescriptions: string;
  historyRebookConsultMemo: (complaint: string) => string;
  historyRebookConsultBtn: string;
  historyToConsultBtn: string;
  historyBookingListHeading: (count: number) => string;
  historyBookedPrefix: string;
  historyDeleteBookingAria: string;
  historyRebookBookingBtn: string;
  // AppointmentReviewCard
  calRequiredBadge: string;
  calAiExtractedBadge: string;
  calMockNotice: string;
  calAiNotice: (model: string) => string;
  calManualNotice: (hasLocation: boolean) => string;
  calEventTitleLabel: string;
  calDateLabel: string;
  calSpokenInCall: (spoken: string) => string;
  calStartLabel: string;
  calEndLabel: string;
  calLocationLabel: string;
  calAddressLabel: string;
  calAddressPlaceholder: string;
  calSearchMaps: (place: string) => string;
  calOpenDirections: string;
  calVerifyMapsHint: string;
  calNotesLabel: string;
  calAddBtnSingle: string | null;
  calReadyHint: string;
  calFixHeading: string;
  calViewDay: string;
  calOpenCalendar: string;
}

export const SHARED_UI_COPY_6: Record<SupportedLocale, SharedUiCopy> = {
  'ja-JP': {
    demoUserTitle: '実在の個人情報は入力しないでください',
    demoUserBody:
      'これはデモ版です。氏名・病名・保険証の番号などは使わず、架空の内容でお試しください。入力した文と相手の声は、文字起こし・返答の作成・読み上げのためにGoogle Cloud（Speech-to-Text、Gemini、Text-to-Speech）で処理されます。',
    localCompactLabel: '端末ローカル安全保存',
    localCompactTitle:
      '医療対話ログはクラウドに永続保存せず、このブラウザの localStorage のみに保存します',
    localFullTitle: '端末ローカル安全保存（クラウド非保存）',
    localFullBody:
      'センシティブな医療対話ログ・要約はサーバーに永続保存せず、お使いのブラウザ（localStorage）のみに保存します。',
    aiGeminiActive: 'Gemini AI 応答中',
    aiLocalDemo: 'ローカルデモ応答（APIキー不要）',
    phrasesSetupTitle: 'よく使う文の登録（任意）',
    phrasesSavedCount: (n) => `${n}件`,
    phrasesFractionCount: (n, max) => `${n} / ${max}件`,
    phrasesSetupDesc:
      '自己紹介や体の状態の説明など、通話でよく使う文を登録しておくと、通話中にそのまま送れます。',
    phrasesPrivacyNotice:
      '登録した文はこの端末のブラウザにだけ保存され、サーバーにもAIにも送られません。相手に届くのは、通話中にあなたが「この文を送る」を押したときだけで、文は変更されません。共有の端末では、使い終わったら「すべて削除」を押してください。デモ版では、実在の氏名・連絡先・病名などは登録しないでください。',
    phrasesSaveFailedNotice:
      'この端末に保存できませんでした（プライベートモードなど）。この画面を閉じると消えます。',
    phrasesListAria: '登録した文の一覧',
    phrasesEditBtn: '直す',
    phrasesEditAria: (t) => `直す: ${t}`,
    phrasesDeleteBtn: '削除',
    phrasesDeleteAria: (t) => `削除: ${t}`,
    phrasesEditHeading: '登録した文を直す',
    phrasesAddHeading: '新しい文を登録',
    phrasesInsertExampleBtn: '例文を入れる',
    phrasesPlaceholderPrefix: (ex) => `例：${ex}`,
    phrasesConfirmEditBtn: '[✅ 直した文を確定して保存]',
    phrasesConfirmAddBtn: '[✅ 登録文を確定してリストに追加]',
    phrasesCancelBtn: '直すのをやめる',
    phrasesAutoCommitHint:
      '※ このまま「通話開始 / 診察開始」を押した場合も、自動的にリストへ確定・追加されます。',
    phrasesSaveChangesBtn: '直した文を保存',
    phrasesSaveBtn: '登録する',
    phrasesDeleteAllBtn: 'すべて削除',
    phrasesDeleteAllConfirm: '登録した文をすべて削除しますか？\nこの端末から消え、元に戻せません。',
    phrasesDoneBtn: '完了',
    phrasesCallHeading: '登録した文',
    phrasesCallEmptyDesc: '自己紹介など、よく使う文を登録しておくと、ここから送れます。',
    phrasesCallSendBtn: 'この文を送る',
    phrasesCallEditBtn: '登録した文を編集',
    phrasesExamples: [
      '発話に障害があるため、AIの音声でお話ししています。ゆっくりお話しいただけると助かります。',
      '聴覚に障害があるため、画面の文字で確認しています。一文ずつお話しいただけると助かります。',
      '初診のため、持参する持ち物と受付時間をもう一度教えていただけますでしょうか。',
    ],
    historyHeading: '📋 過去の予約・受診記録（端末ローカル保存）',
    historyCounts: (b, c) => `予約 ${b}件・受診 ${c}件`,
    historyEmpty:
      'まだ履歴はありません。予約通話や対面診察を完了すると、このブラウザ内（localStorage）だけに安全保存され、ここから確認・引き継ぎができます。',
    historyLatestConsult: '直近の受診記録',
    historyLatestBooking: '直近の予約記録',
    historyCloseBtn: '閉じる',
    historyDetailsBtn: '確認・引き継ぎ',
    historyConsultListHeading: (c) => `🩺 診察要約・処方内容（${c}件）`,
    historyDeleteConsultAria: 'この受診記録を削除',
    historyDiagnosticPoints: '診断・診察のポイント',
    historyPrescriptions: '処方・今後の指示',
    historyRebookConsultMemo: (c) => `前回受診（${c}）の経過・再診予約をお願いしたいです`,
    historyRebookConsultBtn: '再診予約へ',
    historyToConsultBtn: '対面診察へ',
    historyBookingListHeading: (b) => `🏥 電話予約の記録（${b}件）`,
    historyBookedPrefix: '予約日時:',
    historyDeleteBookingAria: 'この予約記録を削除',
    historyRebookBookingBtn: '再予約へ',
    calRequiredBadge: '要確認',
    calAiExtractedBadge: 'AIの読み取り',
    calMockNotice:
      '開発用のモックが台本から作った下書きです（AIではありません）。「AIの読み取り」の印は、画面の確認のために付けています。',
    calAiNotice: (m) =>
      `Geminiが通話内容から読み取った下書きです（${m}）。「AIの読み取り」と付いた項目はAIが入れた値です。正しいか確かめてから追加してください。`,
    calManualNotice: (hasLoc) =>
      `あなたが入力する予定です。AIは使っていません。${
        hasLoc
          ? '予定の名前と場所には、発信のときの入力を入れています。'
          : '予定の名前には、発信のときの用件を入れています。'
      }`,
    calEventTitleLabel: '予定の名前',
    calDateLabel: '日付',
    calSpokenInCall: (s) => `会話での言い方：「${s}」`,
    calStartLabel: '開始',
    calEndLabel: '終了（任意）',
    calLocationLabel: '場所（施設名など）',
    calAddressLabel: '住所（任意）',
    calAddressPlaceholder: '会話で話された住所だけが入ります',
    calSearchMaps: (p) => `Googleマップで「${p}」を検索`,
    calOpenDirections: 'この場所への経路案内を開く',
    calVerifyMapsHint: '検索結果が目的の場所か確かめてください。施設や住所は自動では決めません。',
    calNotesLabel: 'メモ（持ち物など）',
    calAddBtnSingle: null,
    calReadyHint: 'Googleカレンダーの作成画面が開きます。保存はその画面で行います。',
    calFixHeading: '追加する前に、次を直してください。',
    calViewDay: 'この日の予定をGoogleカレンダーで見る',
    calOpenCalendar: 'Googleカレンダーで予定を見る',
  },
  'en-US': {
    demoUserTitle: 'Do not enter real personal information',
    demoUserBody:
      'This is a demo environment. Please use fictional names, symptoms, and insurance details. Your text and speech are processed via Google Cloud (Speech-to-Text, Gemini, Text-to-Speech) for transcription, translation, and voice synthesis.',
    localCompactLabel: 'Saved Locally Only',
    localCompactTitle:
      'Sensitive medical logs are never stored in the cloud — saved only in this browser (localStorage)',
    localFullTitle: 'Saved Locally Only (Never Stored in Cloud)',
    localFullBody:
      'Sensitive consultation transcripts and summaries are saved strictly in your browser (localStorage), never on external servers.',
    aiGeminiActive: 'Gemini AI Active',
    aiLocalDemo: 'Local Demo Mode (No API Key)',
    phrasesSetupTitle: 'Saved Quick Phrases (Optional)',
    phrasesSavedCount: (n) => `${n} saved`,
    phrasesFractionCount: (n, max) => `${n} / ${max} saved`,
    phrasesSetupDesc:
      'Register self-introductions or medical communication notes beforehand so you can send them in one tap during a call.',
    phrasesPrivacyNotice:
      'Saved phrases are stored strictly in this browser (localStorage) and are never sent to external servers or AI unless you tap "Send Phrase" during a call. Please do not register real personal data in this demo.',
    phrasesSaveFailedNotice:
      'Could not persist to browser storage (e.g., private browsing). Phrases will clear when you close this tab.',
    phrasesListAria: 'Saved phrases list',
    phrasesEditBtn: 'Edit',
    phrasesEditAria: (t) => `Edit: ${t}`,
    phrasesDeleteBtn: 'Delete',
    phrasesDeleteAria: (t) => `Delete: ${t}`,
    phrasesEditHeading: 'Edit Quick Phrase',
    phrasesAddHeading: 'Add a Quick Phrase',
    phrasesInsertExampleBtn: 'Insert Example',
    phrasesPlaceholderPrefix: (ex) => `e.g., ${ex}`,
    phrasesConfirmEditBtn: '[✅ Confirm & Save Edited Phrase]',
    phrasesConfirmAddBtn: '[✅ Confirm & Save Phrase to List]',
    phrasesCancelBtn: 'Cancel',
    phrasesAutoCommitHint:
      'Note: If you start the call/consultation right away, this phrase will also be added automatically.',
    phrasesSaveChangesBtn: 'Save Changes',
    phrasesSaveBtn: 'Save Phrase',
    phrasesDeleteAllBtn: 'Delete All',
    phrasesDeleteAllConfirm: 'Delete all saved quick phrases from this browser?\nThis cannot be undone.',
    phrasesDoneBtn: 'Done',
    phrasesCallHeading: 'Saved Quick Phrases',
    phrasesCallEmptyDesc: 'Save self-introductions or helpful phrases to send during calls.',
    phrasesCallSendBtn: 'Send Phrase',
    phrasesCallEditBtn: 'Edit Saved Phrases',
    phrasesExamples: [
      'I am using an AI voice assistant to communicate in Japanese. Thank you for speaking slowly and clearly.',
      'I am an English speaker using real-time medical translation. Please speak one short sentence at a time.',
      'Could you please confirm my appointment time and what items I should bring for my first visit?',
    ],
    historyHeading: '📋 Past Bookings & Consultation Records (Saved Locally)',
    historyCounts: (b, c) => `Bookings ${b} · Consults ${c}`,
    historyEmpty:
      'No local history yet. Completed bookings and consultation summaries are saved strictly in this browser for 1-tap follow-up.',
    historyLatestConsult: 'Latest Consult',
    historyLatestBooking: 'Latest Booking',
    historyCloseBtn: 'Close',
    historyDetailsBtn: 'Details & Handoff',
    historyConsultListHeading: (c) => `🩺 Consultation Summaries & Prescriptions (${c})`,
    historyDeleteConsultAria: 'Delete consultation record',
    historyDiagnosticPoints: 'Diagnostic Points',
    historyPrescriptions: 'Prescriptions & Instructions',
    historyRebookConsultMemo: (c) => `Follow-up visit regarding: ${c}`,
    historyRebookConsultBtn: 'Re-book Call',
    historyToConsultBtn: 'To Consult',
    historyBookingListHeading: (b) => `🏥 Saved Phone Bookings (${b})`,
    historyBookedPrefix: 'Booked:',
    historyDeleteBookingAria: 'Delete booking record',
    historyRebookBookingBtn: 'Re-book Call',
    calRequiredBadge: 'Required',
    calAiExtractedBadge: 'AI Extracted',
    calMockNotice: 'Scripted mock draft for development testing (not live AI).',
    calAiNotice: (m) =>
      `Draft extracted by Gemini (${m}). Fields marked "AI Extracted" were pre-filled from the call — please review before adding to your calendar.`,
    calManualNotice: () => 'Manual calendar entry (AI was not used).',
    calEventTitleLabel: 'Event Title',
    calDateLabel: 'Date',
    calSpokenInCall: (s) => `Spoken in call: "${s}"`,
    calStartLabel: 'Start',
    calEndLabel: 'End (Optional)',
    calLocationLabel: 'Clinic / Location',
    calAddressLabel: 'Address (Optional)',
    calAddressPlaceholder: 'Address mentioned during the call',
    calSearchMaps: (p) => `Search "${p}" on Google Maps`,
    calOpenDirections: 'Open Directions to This Location',
    calVerifyMapsHint: 'Please verify the destination on Google Maps before heading out.',
    calNotesLabel: 'Notes (Items to bring)',
    calAddBtnSingle: 'Add to Google Calendar',
    calReadyHint: 'Opens Google Calendar in a new tab so you can review and save the event.',
    calFixHeading: 'Please complete the following before adding:',
    calViewDay: 'View this day in Google Calendar',
    calOpenCalendar: 'Open Google Calendar',
  },
  'cmn-Hans-CN': {
    demoUserTitle: '请勿输入真实的个人隐私信息',
    demoUserBody:
      '当前为演示验证环境，请勿填写您的真实姓名、病历号或医保卡号码，请使用虚拟信息体验。您输入的文字与语音将通过 Google Cloud（Speech-to-Text、Gemini、Text-to-Speech）进行实时翻译与语音合成处理。',
    localCompactLabel: '仅本机安全保存',
    localCompactTitle: '医疗对话记录绝不上传云端长期存储，仅保存在当前浏览器的 localStorage 中',
    localFullTitle: '仅保存在本设备（不上传云端存储）',
    localFullBody: '敏感的就诊对话与摘要仅保存在您当前浏览器的本地存储（localStorage）中，绝不在外部服务器留存。',
    aiGeminiActive: 'Gemini AI 实时响应中',
    aiLocalDemo: '本地演示模式（免API密钥）',
    phrasesSetupTitle: '常用语预设（选填）',
    phrasesSavedCount: (n) => `已存 ${n} 条`,
    phrasesFractionCount: (n, max) => `${n} / ${max} 条`,
    phrasesSetupDesc: '提前保存自我介绍或沟通偏好（如过敏史、希望慢速交流），通话或问诊中可一键发送。',
    phrasesPrivacyNotice:
      '常用语仅保存在当前浏览器（localStorage）中，不会上传至外部服务器。仅在您点击发送时才会传达给诊所。演示环境下请勿登记真实个人信息。',
    phrasesSaveFailedNotice: '无法写入浏览器存储（如无痕浏览模式），关闭标签页后将会清空。',
    phrasesListAria: '已保存常用语列表',
    phrasesEditBtn: '编辑',
    phrasesEditAria: (t) => `编辑: ${t}`,
    phrasesDeleteBtn: '删除',
    phrasesDeleteAria: (t) => `删除: ${t}`,
    phrasesEditHeading: '修改常用语',
    phrasesAddHeading: '添加新的常用语',
    phrasesInsertExampleBtn: '填入示例',
    phrasesPlaceholderPrefix: (ex) => `例：${ex}`,
    phrasesConfirmEditBtn: '[✅ 确认并保存修改]',
    phrasesConfirmAddBtn: '[✅ 确认添加至常用语列表]',
    phrasesCancelBtn: '取消',
    phrasesAutoCommitHint: '※ 若直接点击开始通话或问诊，输入框中的内容也会自动保存。',
    phrasesSaveChangesBtn: '保存修改',
    phrasesSaveBtn: '保存常用语',
    phrasesDeleteAllBtn: '全部删除',
    phrasesDeleteAllConfirm: '确定要删除所有已保存的常用语吗？此操作无法撤销。',
    phrasesDoneBtn: '完成',
    phrasesCallHeading: '常用语列表',
    phrasesCallEmptyDesc: '保存自我介绍等常用语句，通话中可一键发送。',
    phrasesCallSendBtn: '发送此句',
    phrasesCallEditBtn: '编辑常用语',
    phrasesExamples: [
      '我正在使用AI日语语音助手与您沟通，劳驾请您讲慢一点、清晰一点。',
      '我是中文使用者，正在通过实时医疗翻译查看内容，请每次说简短的一句话。',
      '因为是初诊，劳驾请再确认一下预约时间以及当天需要携带的证件物品。',
    ],
    historyHeading: '📋 历史预约与就诊记录（仅保存在本设备）',
    historyCounts: (b, c) => `预约 ${b}条 · 就诊 ${c}条`,
    historyEmpty: '暂无本地记录。完成电话预约或面对面问诊后，记录仅保存在本浏览器中，支持一键复诊衔接。',
    historyLatestConsult: '最近就诊记录',
    historyLatestBooking: '最近预约记录',
    historyCloseBtn: '收起',
    historyDetailsBtn: '查看详情与衔接',
    historyConsultListHeading: (c) => `🩺 问诊摘要与处方指示（${c}条）`,
    historyDeleteConsultAria: '删除此条就诊记录',
    historyDiagnosticPoints: '问诊与检查要点',
    historyPrescriptions: '处方与康复指示',
    historyRebookConsultMemo: (c) => `我想预约复诊（上次主诉：${c}）`,
    historyRebookConsultBtn: '预约复诊电话',
    historyToConsultBtn: '进入诊室模式',
    historyBookingListHeading: (b) => `🏥 电话预约记录（${b}条）`,
    historyBookedPrefix: '预约时间:',
    historyDeleteBookingAria: '删除此条预约记录',
    historyRebookBookingBtn: '重新预约',
    calRequiredBadge: '待确认',
    calAiExtractedBadge: 'AI提取',
    calMockNotice: '当前为开发验证用模拟日程草稿。',
    calAiNotice: (m) => `由 Gemini（${m}）从通话内容自动提取。标有“AI提取”的字段请核对无误后再添加至日历。`,
    calManualNotice: () => '手动输入日历日程（未使用AI提取）。',
    calEventTitleLabel: '日程标题',
    calDateLabel: '就诊日期',
    calSpokenInCall: (s) => `通话中原话：“${s}”`,
    calStartLabel: '开始时间',
    calEndLabel: '结束时间（选填）',
    calLocationLabel: '医院／诊所名称',
    calAddressLabel: '地址（选填）',
    calAddressPlaceholder: '通话中提及的诊所地址',
    calSearchMaps: (p) => `在 Google Maps 搜索“${p}”`,
    calOpenDirections: '打开前往该地点的路线导航',
    calVerifyMapsHint: '出发前请在 Google Maps 上确认目的地位置是否准确。',
    calNotesLabel: '备注（携带物品等）',
    calAddBtnSingle: '添加至 Google Calendar 日历',
    calReadyHint: '将在新标签页打开 Google Calendar 创建页面，确认后保存即可。',
    calFixHeading: '添加前请先完善以下项目：',
    calViewDay: '在 Google Calendar 查看当天日程',
    calOpenCalendar: '打开 Google Calendar',
  },
  'yue-Hant-HK': {
    demoUserTitle: '請勿輸入真實個人私隱資料',
    demoUserBody:
      '呢個係示範驗證環境，請唔好輸入真實姓名、病歷號或保險證號碼，請用虛擬資料測試。你輸入嘅文字同語音會經由 Google Cloud（Speech-to-Text、Gemini、Text-to-Speech）作即時翻譯同語音合成。',
    localCompactLabel: '只儲存喺本機',
    localCompactTitle: '醫療對話紀錄唔會上傳雲端，只會儲存喺呢個瀏覽器嘅 localStorage',
    localFullTitle: '只儲存喺本機（唔會上傳雲端）',
    localFullBody: '敏感嘅診症對話同摘要只會儲存喺你部裝置嘅瀏覽器（localStorage），絕唔會留喺外部伺服器。',
    aiGeminiActive: 'Gemini AI 即時回應中',
    aiLocalDemo: '本地示範模式（免API密鑰）',
    phrasesSetupTitle: '常用句設定（可選填）',
    phrasesSavedCount: (n) => `已存 ${n} 句`,
    phrasesFractionCount: (n, max) => `${n} / ${max} 句`,
    phrasesSetupDesc: '預先儲存自我介紹或溝通需要（例如藥物敏感、想對方講慢啲），傾電話或睇醫生時可以一撳發送。',
    phrasesPrivacyNotice:
      '儲存嘅句子只會留喺呢個瀏覽器（localStorage），唔會傳去外部伺服器。示範版本請勿輸入真實個人資料。',
    phrasesSaveFailedNotice: '無法寫入瀏覽器儲存空間（例如私隱瀏覽模式），閂埋分頁後會清除。',
    phrasesListAria: '已儲存常用句清單',
    phrasesEditBtn: '修改',
    phrasesEditAria: (t) => `修改: ${t}`,
    phrasesDeleteBtn: '刪除',
    phrasesDeleteAria: (t) => `刪除: ${t}`,
    phrasesEditHeading: '修改常用句',
    phrasesAddHeading: '新增常用句',
    phrasesInsertExampleBtn: '填入例子',
    phrasesPlaceholderPrefix: (ex) => `例：${ex}`,
    phrasesConfirmEditBtn: '[✅ 確認並儲存修改]',
    phrasesConfirmAddBtn: '[✅ 確認加入常用句清單]',
    phrasesCancelBtn: '取消',
    phrasesAutoCommitHint: '※ 如果直接撳開始通話或開始診症，輸入框入面嘅句子亦會自動儲存。',
    phrasesSaveChangesBtn: '儲存修改',
    phrasesSaveBtn: '儲存句子',
    phrasesDeleteAllBtn: '全部刪除',
    phrasesDeleteAllConfirm: '確定要刪除晒所有常用句？刪除後無得復原。',
    phrasesDoneBtn: '完成',
    phrasesCallHeading: '已儲存常用句',
    phrasesCallEmptyDesc: '預先儲存常用句子，通話時可以喺呢度發送。',
    phrasesCallSendBtn: '發送呢句',
    phrasesCallEditBtn: '編輯常用句',
    phrasesExamples: [
      '我用緊AI日語語音助手同你傾電話，唔該請你講慢少少、清楚少少。',
      '我係廣東話使用者，用緊即時醫療翻譯畫面，請每次講簡短一句。',
      '因為係第一次睇初診，唔該可唔可以再確認一次預約時間同要帶咩證件？',
    ],
    historyHeading: '📋 過去嘅預約同求診紀錄（只儲存喺本機）',
    historyCounts: (b, c) => `預約 ${b}宗 · 診症 ${c}宗`,
    historyEmpty: '暫時未有本地紀錄。完成預約通話或面對面診症後，紀錄只會安全儲存喺呢個瀏覽器入面。',
    historyLatestConsult: '最近診症紀錄',
    historyLatestBooking: '最近預約紀錄',
    historyCloseBtn: '收埋',
    historyDetailsBtn: '查看詳情同接駁',
    historyConsultListHeading: (c) => `🩺 診症摘要同處方指示（${c}宗）`,
    historyDeleteConsultAria: '刪除呢條診症紀錄',
    historyDiagnosticPoints: '診症重點',
    historyPrescriptions: '處方藥物同護理指示',
    historyRebookConsultMemo: (c) => `我想預約覆診（上次症狀：${c}）`,
    historyRebookConsultBtn: '預約覆診電話',
    historyToConsultBtn: '打開面對面診症',
    historyBookingListHeading: (b) => `🏥 電話預約紀錄（${b}宗）`,
    historyBookedPrefix: '預約時間:',
    historyDeleteBookingAria: '刪除呢條預約紀錄',
    historyRebookBookingBtn: '重新預約',
    calRequiredBadge: '待確認',
    calAiExtractedBadge: 'AI讀取',
    calMockNotice: '開發驗證用模擬草稿。',
    calAiNotice: (m) => `由 Gemini（${m}）喺通話內容自動讀取。標有「AI讀取」嘅項目請核對清楚先加入日曆。`,
    calManualNotice: () => '手動輸入日曆行程（無使用AI讀取）。',
    calEventTitleLabel: '行程名稱',
    calDateLabel: '應診日期',
    calSpokenInCall: (s) => `通話入面講法：「${s}」`,
    calStartLabel: '開始時間',
    calEndLabel: '結束時間（可選填）',
    calLocationLabel: '診所／醫院名稱',
    calAddressLabel: '地址（可選填）',
    calAddressPlaceholder: '通話中提到嘅診所地址',
    calSearchMaps: (p) => `喺 Google Maps 搜尋「${p}」`,
    calOpenDirections: '打開去呢個地點嘅路線導航',
    calVerifyMapsHint: '出門口前請喺 Google Maps 確認目的地位置。',
    calNotesLabel: '備註（要帶嘅物品等）',
    calAddBtnSingle: '加入 Google Calendar 日曆',
    calReadyHint: '會喺新分頁打開 Google Calendar 建立畫面，確認後儲存即可。',
    calFixHeading: '加入日曆前請先修正以下項目：',
    calViewDay: '喺 Google Calendar 睇呢日嘅行程',
    calOpenCalendar: '打開 Google Calendar',
  },
  'ko-KR': {
    demoUserTitle: '실제 개인정보는 입력하지 마세요',
    demoUserBody:
      '이 화면은 데모 환경입니다. 실제 성명, 보험증 번호 등은 입력하지 마시고 가상의 내용으로 테스트해 주세요. 입력한 텍스트와 음성은 실시간 번역 및 음성 합성을 위해 Google Cloud(Speech-to-Text, Gemini, Text-to-Speech)에서 처리됩니다.',
    localCompactLabel: '기기 로컬 안전 저장',
    localCompactTitle: '민감한 의료 대화 기록은 클라우드에 저장하지 않고 이 브라우저(localStorage)에만 저장합니다',
    localFullTitle: '기기 로컬 전용 저장 (클라우드 미저장)',
    localFullBody: '민감한 진료 대화 기록과 요약은 외부 서버에 저장되지 않으며, 현재 브라우저(localStorage)에만 안전하게 보관됩니다.',
    aiGeminiActive: 'Gemini AI 응답 중',
    aiLocalDemo: '로컬 데모 모드 (API 키 불필요)',
    phrasesSetupTitle: '자주 쓰는 문구 등록 (선택)',
    phrasesSavedCount: (n) => `${n}개 저장됨`,
    phrasesFractionCount: (n, max) => `${n} / ${max}개 저장됨`,
    phrasesSetupDesc: '자기소개나 의사소통 안내 문구를 미리 등록해 두면 통화나 진료 중 원탭으로 보낼 수 있습니다.',
    phrasesPrivacyNotice:
      '등록한 문구는 이 브라우저(localStorage)에만 저장되며 외부 서버로 전송되지 않습니다. 데모 환경에서는 실제 개인정보를 등록하지 마세요.',
    phrasesSaveFailedNotice: '브라우저 저장소에 기록할 수 없습니다(시크릿 모드 등). 탭을 닫으면 초기화됩니다.',
    phrasesListAria: '저장된 자주 쓰는 문구 목록',
    phrasesEditBtn: '수정',
    phrasesEditAria: (t) => `수정: ${t}`,
    phrasesDeleteBtn: '삭제',
    phrasesDeleteAria: (t) => `삭제: ${t}`,
    phrasesEditHeading: '저장 문구 수정',
    phrasesAddHeading: '새 자주 쓰는 문구 추가',
    phrasesInsertExampleBtn: '예문 넣기',
    phrasesPlaceholderPrefix: (ex) => `예: ${ex}`,
    phrasesConfirmEditBtn: '[✅ 수정한 문구 확정 및 저장]',
    phrasesConfirmAddBtn: '[✅ 문구 확정 및 목록에 추가]',
    phrasesCancelBtn: '취소',
    phrasesAutoCommitHint: '※ 이대로 통화 시작 / 진료 시작을 눌러도 입력 중인 문구가 자동으로 목록에 추가됩니다.',
    phrasesSaveChangesBtn: '변경사항 저장',
    phrasesSaveBtn: '문구 저장',
    phrasesDeleteAllBtn: '전체 삭제',
    phrasesDeleteAllConfirm: '저장된 모든 문구를 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.',
    phrasesDoneBtn: '완료',
    phrasesCallHeading: '자주 쓰는 문구',
    phrasesCallEmptyDesc: '자기소개 등 자주 쓰는 문구를 등록해 바로 전송할 수 있습니다.',
    phrasesCallSendBtn: '이 문구 보내기',
    phrasesCallEditBtn: '문구 편집',
    phrasesExamples: [
      'AI 일본어 음성 도우미로 통화하고 있습니다. 천천히 또렷하게 말씀해 주시면 감사하겠습니다.',
      '실시간 의료 번역 화면으로 확인하고 있으니 한 문장씩 짧게 말씀해 주세요.',
      '초진이므로 예약 시간과 당일 지참해야 할 준비물을 다시 한 번 확인해 주시겠어요?',
    ],
    historyHeading: '📋 지난 예약 · 진료 기록 (기기 로컬 저장)',
    historyCounts: (b, c) => `예약 ${b}건 · 진료 ${c}건`,
    historyEmpty: '아직 저장된 기록이 없습니다. 예약 통화나 대면 진료를 마치면 이 브라우저에만 안전하게 저장됩니다.',
    historyLatestConsult: '최근 진료 기록',
    historyLatestBooking: '최근 예약 기록',
    historyCloseBtn: '닫기',
    historyDetailsBtn: '상세 확인 · 이어받기',
    historyConsultListHeading: (c) => `🩺 진료 요약 및 처방 내용 (${c}건)`,
    historyDeleteConsultAria: '이 진료 기록 삭제',
    historyDiagnosticPoints: '진찰 및 소견 포인트',
    historyPrescriptions: '처방 및 요양 지시',
    historyRebookConsultMemo: (c) => `지난 진료(${c}) 경과 확인 및 재진 예약을 부탁드립니다`,
    historyRebookConsultBtn: '재진 예약 통화',
    historyToConsultBtn: '대면 진료로',
    historyBookingListHeading: (b) => `🏥 전화 예약 기록 (${b}건)`,
    historyBookedPrefix: '예약 일시:',
    historyDeleteBookingAria: '이 예약 기록 삭제',
    historyRebookBookingBtn: '다시 예약',
    calRequiredBadge: '확인 필요',
    calAiExtractedBadge: 'AI 자동 추출',
    calMockNotice: '개발 검증용 모의 초안입니다.',
    calAiNotice: (m) => `Gemini(${m})가 통화 내용에서 추출한 초안입니다. 캘린더에 추가하기 전에 일시를 확인해 주세요.`,
    calManualNotice: () => '수동 캘린더 입력 모드입니다.',
    calEventTitleLabel: '일정 제목',
    calDateLabel: '날짜',
    calSpokenInCall: (s) => `통화 중 표현: "${s}"`,
    calStartLabel: '시작 시간',
    calEndLabel: '종료 시간 (선택)',
    calLocationLabel: '병원 / 장소',
    calAddressLabel: '주소 (선택)',
    calAddressPlaceholder: '통화에서 안내된 주소',
    calSearchMaps: (p) => `Google Maps에서 "${p}" 검색`,
    calOpenDirections: '이 장소로 가는 길찾기 열기',
    calVerifyMapsHint: '방문 전 Google Maps에서 정확한 위치를 확인해 주세요.',
    calNotesLabel: '메모 (준비물 등)',
    calAddBtnSingle: 'Google Calendar에 일정 추가',
    calReadyHint: '새 탭에서 Google Calendar 일정 등록 화면이 열립니다.',
    calFixHeading: '캘린더에 추가하기 전에 다음 항목을 확인해 주세요:',
    calViewDay: 'Google Calendar에서 이 날짜 일정 보기',
    calOpenCalendar: 'Google Calendar 열기',
  },
  'fr-FR': {
    demoUserTitle: 'Ne saisissez aucune donnée personnelle réelle',
    demoUserBody:
      'Ceci est un environnement de démonstration. Veuillez utiliser des noms, symptômes et numéros d’assurance fictifs. Vos textes et paroles sont traités via Google Cloud (Speech-to-Text, Gemini, Text-to-Speech) pour la transcription, la traduction et la synthèse vocale.',
    localCompactLabel: 'Sauvegarde locale uniquement',
    localCompactTitle:
      'Les journaux médicaux sensibles ne sont jamais stockés dans le cloud — uniquement dans ce navigateur (localStorage)',
    localFullTitle: 'Sauvegarde locale uniquement (Aucun stockage cloud)',
    localFullBody:
      'Les transcriptions et résumés médicaux sont enregistrés exclusivement dans votre navigateur (localStorage), jamais sur des serveurs externes.',
    aiGeminiActive: 'IA Gemini active',
    aiLocalDemo: 'Mode démo local (Sans clé API)',
    phrasesSetupTitle: 'Phrases rapides enregistrées (Optionnel)',
    phrasesSavedCount: (n) => `${n} enregistrée${n > 1 ? 's' : ''}`,
    phrasesFractionCount: (n, max) => `${n} / ${max} enregistrées`,
    phrasesSetupDesc:
      'Préparez vos phrases de présentation ou précisions médicales à l’avance pour les envoyer en 1 clic pendant l’appel.',
    phrasesPrivacyNotice:
      'Les phrases enregistrées restent strictement dans ce navigateur (localStorage) et ne sont envoyées que lorsque vous appuyez sur Envoyer. N’entrez pas de données réelles dans cette démo.',
    phrasesSaveFailedNotice:
      'Impossible d’enregistrer dans le stockage du navigateur (navigation privée). Les phrases seront effacées à la fermeture.',
    phrasesListAria: 'Liste des phrases enregistrées',
    phrasesEditBtn: 'Modifier',
    phrasesEditAria: (t) => `Modifier : ${t}`,
    phrasesDeleteBtn: 'Supprimer',
    phrasesDeleteAria: (t) => `Supprimer : ${t}`,
    phrasesEditHeading: 'Modifier la phrase rapide',
    phrasesAddHeading: 'Ajouter une phrase rapide',
    phrasesInsertExampleBtn: 'Insérer un exemple',
    phrasesPlaceholderPrefix: (ex) => `ex. ${ex}`,
    phrasesConfirmEditBtn: '[✅ Confirmer & Enregistrer la modification]',
    phrasesConfirmAddBtn: '[✅ Confirmer & Ajouter à la liste]',
    phrasesCancelBtn: 'Annuler',
    phrasesAutoCommitHint:
      'Remarque : si vous lancez directement l’appel ou la consultation, ce brouillon sera ajouté automatiquement.',
    phrasesSaveChangesBtn: 'Enregistrer',
    phrasesSaveBtn: 'Ajouter la phrase',
    phrasesDeleteAllBtn: 'Tout supprimer',
    phrasesDeleteAllConfirm: 'Supprimer toutes les phrases enregistrées de ce navigateur ?\nAction irréversible.',
    phrasesDoneBtn: 'Terminé',
    phrasesCallHeading: 'Phrases rapides enregistrées',
    phrasesCallEmptyDesc: 'Enregistrez des phrases utiles pour les envoyer pendant l’appel.',
    phrasesCallSendBtn: 'Envoyer cette phrase',
    phrasesCallEditBtn: 'Gérer les phrases',
    phrasesExamples: [
      'J’utilise un assistant vocal IA pour communiquer en japonais. Merci de parler lentement et distinctement.',
      'Je suis francophone et j’utilise la traduction médicale en temps réel. Merci de faire des phrases courtes.',
      'Pourriez-vous confirmer l’horaire du rendez-vous ainsi que les documents à apporter pour une première visite ?',
    ],
    historyHeading: '📋 Historique des rendez-vous & consultations (Local)',
    historyCounts: (b, c) => `RDV ${b} · Consult. ${c}`,
    historyEmpty:
      'Aucun historique local pour le moment. Vos rendez-vous et résumés restent stockés uniquement dans ce navigateur.',
    historyLatestConsult: 'Dernière consultation',
    historyLatestBooking: 'Dernier rendez-vous',
    historyCloseBtn: 'Fermer',
    historyDetailsBtn: 'Détails & Suivi',
    historyConsultListHeading: (c) => `🩺 Résumés de consultation & Ordonnances (${c})`,
    historyDeleteConsultAria: 'Supprimer ce résumé de consultation',
    historyDiagnosticPoints: 'Points clés de la consultation',
    historyPrescriptions: 'Prescriptions & Consignes',
    historyRebookConsultMemo: (c) => `Rendez-vous de suivi concernant : ${c}`,
    historyRebookConsultBtn: 'Reprendre RDV',
    historyToConsultBtn: 'Mode Consult.',
    historyBookingListHeading: (b) => `🏥 Rendez-vous téléphoniques enregistrés (${b})`,
    historyBookedPrefix: 'Horaire :',
    historyDeleteBookingAria: 'Supprimer ce rendez-vous',
    historyRebookBookingBtn: 'Reprendre RDV',
    calRequiredBadge: 'À vérifier',
    calAiExtractedBadge: 'Extrait par IA',
    calMockNotice: 'Brouillon simulé pour les tests de développement.',
    calAiNotice: (m) =>
      `Brouillon extrait par Gemini (${m}). Vérifiez les champs marqués « Extrait par IA » avant l’ajout à votre agenda.`,
    calManualNotice: () => 'Saisie manuelle d’agenda (sans IA).',
    calEventTitleLabel: 'Titre de l’événement',
    calDateLabel: 'Date',
    calSpokenInCall: (s) => `Mentionné pendant l’appel : « ${s} »`,
    calStartLabel: 'Début',
    calEndLabel: 'Fin (Optionnel)',
    calLocationLabel: 'Clinique / Lieu',
    calAddressLabel: 'Adresse (Optionnel)',
    calAddressPlaceholder: 'Adresse indiquée lors de l’appel',
    calSearchMaps: (p) => `Rechercher « ${p} » sur Google Maps`,
    calOpenDirections: 'Ouvrir l’itinéraire vers ce lieu',
    calVerifyMapsHint: 'Veuillez vérifier l’emplacement exact sur Google Maps avant votre départ.',
    calNotesLabel: 'Notes (Documents à apporter)',
    calAddBtnSingle: 'Ajouter à Google Calendar',
    calReadyHint: 'Ouvre Google Calendar dans un nouvel onglet pour vérifier et enregistrer.',
    calFixHeading: 'Veuillez compléter les éléments suivants avant l’ajout :',
    calViewDay: 'Voir cette journée dans Google Calendar',
    calOpenCalendar: 'Ouvrir Google Calendar',
  },
};

export function getSharedUiCopy(locale: SupportedLocale): SharedUiCopy {
  return SHARED_UI_COPY_6[locale] ?? SHARED_UI_COPY_6['ja-JP'];
}

export interface ConsultUiCopy {
  headerHomeBtn: string;
  statusActive: string;
  statusActiveDetail: string;
  statusSummarizing: string;
  statusSummaryReady: string;
  statusPrepStep: (step: 1 | 2) => string;
  backBtn: string;
  summaryBadge: string;
  step1Subtitle: string;
  step2Subtitle: string;
  summarySubtitle: string;
  heroTitle: string;
  heroDesc: string;
  langPairHeading: string;
  langPairDesc: (flag: string, nativeName: string) => string;
  domesticPairDesc: (nativeName: string) => string;
  carryOverHeading: string;
  bookedPrefix: string;
  deleteSavedBookingAria: string;
  loadedBookingBtn: string;
  loadBookingBtn: string;
  walkInTitle: string;
  walkInDesc: string;
  setupNextBtn: string;
  savedSummariesHeading: (count: number) => string;
  deleteSavedConsultAria: string;
  handoffAppliedBanner: string;
  memoCardHeading: string;
  memoCardDesc: string;
  symptomsLabel: string;
  polishEmptyTitle: string;
  polishingLabel: string;
  polishBtn: string;
  fillExampleBtn: string;
  symptomsPlaceholder: string;
  allergyLabel: string;
  allergyPlaceholder: string;
  allergySampleText: string;
  allergyNotePrefix: string;
  clinicNameLabel: string;
  startConsultBtn: string;
  nextQuestionDemoBtn: string;
  endAndSummarizeBtn: string;
  timelineEmptyHint: string;
  doctorBoxHeader: string;
  replayBtn: string;
  youPatientLabel: string;
  shownToDoctorPrefix: string;
  doctorRespondingStatus: string;
  preparingSuggestionsBtn: string;
  closeSuggestionsBtn: (count: number) => string;
  openSuggestionsBtn: (count: number) => string;
  sentNextHintBtn: string;
  preparingSuggestionsBody: string;
  sentNextBody: string;
  quickPhrasesLabel: string;
  savedPhrasesBtn: (count: number) => string;
  noSavedPhrasesHint: string;
  freeInputAria: string;
  freeInputPlaceholder: string;
  voiceStopLabel: string;
  voiceStartLabel: string;
  voiceStopAria: string;
  voiceStartAria: string;
  activePolishBtn: string;
  showToDoctorBtn: string;
  voiceUnsupportedError: string;
  advanceError: string;
  summarizingTitle: string;
  summarizingDesc: string;
  // ConsultationSummaryCard
  summaryCardTitle: string;
  summarySavedDesc: string;
  summaryRestrictedDesc: string;
  chiefComplaintHeading: string;
  diagnosticPointsHeading: string;
  prescriptionsHeading: string;
  followUpHeading: string;
  followUpExtracted: (spoken: string) => string;
  followUpNone: string;
  followUpManualExpandBtn: string;
  followUpDefaultTitle: (clinic: string) => string;
  followUpTitleLabel: string;
  followUpAddressLabel: string;
  followUpAddressPlaceholder: string;
  followUpDateLabel: string;
  followUpTimeLabel: string;
  followUpAllDayHint: string;
  followUpAddCalendarBtn: string;
  followUpViewDayLink: string;
  transcriptAccordionTitle: string;
  transcriptCountLabel: (count: number) => string;
  speakerDoctor: string;
  speakerPatient: string;
  backToHomeBtn: string;
  startAnotherConsultBtn: string;
}

export const CONSULT_UI_COPY_6: Record<SupportedLocale, ConsultUiCopy> = {
  'ja-JP': {
    headerHomeBtn: 'トップへ',
    statusActive: '診察中',
    statusActiveDetail: '机上平置きUI',
    statusSummarizing: '診察要約を作成中',
    statusSummaryReady: '診察要約完了',
    statusPrepStep: (s) => `準備 Step ${s}/2`,
    backBtn: '戻る',
    summaryBadge: '診察要約・再診登録',
    step1Subtitle: '対話言語ペア・予約選択',
    step2Subtitle: '症状メモ・登録文の確認',
    summarySubtitle: '診察後の構造化要約・再診登録',
    heroTitle: '対面診察モード',
    heroDesc:
      'スマホを診察机に平置きし、上部1/3を医師向けに上下反転表示、下部2/3をあなた向けに正立表示して双方向対話を支援します。',
    langPairHeading: '1. 対話言語ペア（選択言語に自動連動）',
    langPairDesc: () =>
      '国内受診の音声・筆談モードです。外国語との通訳や海外受診モードを使う場合は、上部ヘッダーから言語（EN / 简 / 粵 / 한 / FR）を選択してください。',
    domesticPairDesc: () => '国内受診モード（発話・聴覚サポート・筆談・AI医療表現への整形）',
    carryOverHeading: '2. 📋 予約済みの診察記録から引き継ぐ（任意・予約なしでも可）',
    bookedPrefix: '予約日時:',
    deleteSavedBookingAria: 'この予約記録を削除',
    loadedBookingBtn: '✓ 予約情報を読み込みました（下の「次へ進む」へ）',
    loadBookingBtn: '1タップでこの予約情報（病院名・症状）を読み込む',
    walkInTitle: '2. 予約なしでそのまま新規開始できます',
    walkInDesc: '飛び込み受診や再診時も、次のステップで症状メモ（任意）を確認してすぐ開始できます。',
    setupNextBtn: '次へ進む（症状メモ・登録文の確認へ）',
    savedSummariesHeading: (n) => `この端末に保存された診察要約（${n}件）`,
    deleteSavedConsultAria: 'この記録を端末から削除',
    handoffAppliedBanner: '予約記録を引き継ぎ済み（下で自由に追記・編集できます）',
    memoCardHeading: '診察前の症状・アレルギーメモ（任意）',
    memoCardDesc: '空のままでもすぐ診察を開始できます。審査時は「例を入力」が便利です。',
    symptomsLabel: '最初に医師へ見せる主訴メモ（任意）',
    polishEmptyTitle: 'メモを入力するとAIブラッシュアップが使えます',
    polishingLabel: '整形中...',
    polishBtn: '✨ AIブラッシュアップ',
    fillExampleBtn: '例を入力',
    symptomsPlaceholder: '例：昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました',
    allergyLabel: 'アレルギー・服用中のお薬メモ（任意）',
    allergyPlaceholder: '例：薬・食物アレルギーなし。現在服用中の薬はありません。',
    allergySampleText: '服用中の薬：なし / アレルギー：特になし',
    allergyNotePrefix: 'アレルギー・服用薬メモ：',
    clinicNameLabel: '受診先の医療機関名（再診カレンダー登録用）',
    startConsultBtn: '[診察を開始する（机上平置きUIへ）]',
    nextQuestionDemoBtn: '🤖 次の質問(デモ用)',
    endAndSummarizeBtn: '✅ 診察終了・要約へ',
    timelineEmptyHint: '上の「🤖 次の質問(デモ用)」を押すと問診が進みます。',
    doctorBoxHeader: '🩺 医師からの質問・説明（患者用・翻訳表示）',
    replayBtn: '読み上げ',
    youPatientLabel: '🙋 あなた（患者）',
    shownToDoctorPrefix: '医師表示:',
    doctorRespondingStatus: '医師の発言と3択回答候補を準備しています...',
    preparingSuggestionsBtn: '💡 AI3択回答候補を生成中...',
    closeSuggestionsBtn: (n) => `💡 AI3択回答候補を閉じる（${n}件） ▼`,
    openSuggestionsBtn: (n) => `💡 AI3択回答候補を開く（${n}件） ▲`,
    sentNextHintBtn: '✓ 返答送信済み（上の「🤖 次の質問(デモ用)」へ）',
    preparingSuggestionsBody: '文脈から3択回答を生成しています...',
    sentNextBody:
      '✓ 返答を医師側画面に表示しました。光っている中央バーの「🤖 次の質問(デモ用)」を押すと次の質問へ進みます。',
    quickPhrasesLabel: '即答フレーズ（ワンタップ伝達）：',
    savedPhrasesBtn: (n) => `📌 登録文（${n}件）`,
    noSavedPhrasesHint: '登録済みの文はありません（準備 Step 2で登録できます）。',
    freeInputAria: '医師に伝える内容',
    freeInputPlaceholder: '症状や質問を入力（「✨ AI整形」で編集、「📤 医師へ表示」で確定）',
    voiceStopLabel: '停止',
    voiceStartLabel: '🎤 音声入力',
    voiceStopAria: '音声入力を停止',
    voiceStartAria: '患者の音声入力',
    activePolishBtn: '✨ AI整形',
    showToDoctorBtn: '📤 医師へ表示',
    voiceUnsupportedError: 'このブラウザでは音声認識が利用できません。テキスト入力欄をお使いください。',
    advanceError: '医師の質問進行に失敗しました。もう一度お試しください。',
    summarizingTitle: '診察内容を要約しています...',
    summarizingDesc:
      '対話ログから「主訴・診断ポイント・処方/指示・次回受診日」を構造化し、端末ローカルに安全保存しています。',
    summaryCardTitle: '診察内容の要約・次回受診メモ',
    summarySavedDesc:
      '診察ログと構造化要約をこの端末のブラウザ（localStorage）に安全に保存しました。',
    summaryRestrictedDesc:
      'ブラウザの設定により端末保存が制限されていますが、この画面で内容を確認できます。',
    chiefComplaintHeading: '主訴',
    diagnosticPointsHeading: '診断・診察のポイント',
    prescriptionsHeading: '処方・療養の指示',
    followUpHeading: '次回受診（再診）のカレンダー登録',
    followUpExtracted: (s) => `会話からの抽出：「${s}」`,
    followUpNone: '対話内で明確な次回受診時期の指示はありませんでした。',
    followUpManualExpandBtn: '＋ 必要に応じて次回の受診予定を手動で登録する',
    followUpDefaultTitle: (c) => `再診予定（${c}）`,
    followUpTitleLabel: '予定タイトル',
    followUpAddressLabel: '医療機関の住所（場所）',
    followUpAddressPlaceholder: '例：東京都千代田区丸の内1-9-1',
    followUpDateLabel: '再診予定日',
    followUpTimeLabel: '開始時刻',
    followUpAllDayHint:
      '会話内で時刻の指定がないため「終日予定」として登録します（時刻を入力すると時間指定になります）。',
    followUpAddCalendarBtn: 'Google Calendar に再診予定を登録',
    followUpViewDayLink: 'この日のGoogleカレンダー予定を確認する',
    transcriptAccordionTitle: '対面診察の対話ログを見る（端末ローカル保存）',
    transcriptCountLabel: (n) => `${n}件`,
    speakerDoctor: '医師',
    speakerPatient: '患者（あなた）',
    backToHomeBtn: 'トップへ戻る',
    startAnotherConsultBtn: '新しい対面診察を始める',
  },
  'en-US': {
    headerHomeBtn: 'Home',
    statusActive: 'Active · Consult',
    statusActiveDetail: 'Flat 180° UI',
    statusSummarizing: 'Creating Summary',
    statusSummaryReady: 'Summary Ready',
    statusPrepStep: (s) => `Prep Step ${s}/2`,
    backBtn: 'Back',
    summaryBadge: 'Summary & Follow-up',
    step1Subtitle: 'Language Pair & Booking',
    step2Subtitle: 'Symptoms & Quick Phrases',
    summarySubtitle: 'Post-Consultation Summary & Follow-up',
    heroTitle: 'Face-to-Face Consultation',
    heroDesc:
      'Place your phone flat on the desk: top 1/3 rotates 180° for the doctor, bottom 2/3 stays upright for you.',
    langPairHeading: '1. Consultation Language Pair (Patient ⇄ Doctor)',
    langPairDesc: (flag, nativeName) =>
      `Linked to ${flag} ${nativeName} in the header — switch between visiting a clinic in Japan or a Japanese patient visiting a ${nativeName} clinic.`,
    domesticPairDesc: (nativeName) =>
      `Domestic Clinic in Japan — Bidirectional ${nativeName} ⇄ Japanese medical interpretation`,
    carryOverHeading: '2. 📋 Carry Over from Saved Appointment (Optional)',
    bookedPrefix: 'Booked:',
    deleteSavedBookingAria: 'Delete saved booking record',
    loadedBookingBtn: '✓ Loaded — Tap "Next" Below',
    loadBookingBtn: 'Load This Booking in 1 Tap',
    walkInTitle: '2. Walk-in / No Prior Booking Needed',
    walkInDesc: 'Proceed to Step 2 to optionally enter a symptom memo or start immediately.',
    setupNextBtn: 'Next: Symptoms & Saved Phrases (Step 2/2)',
    savedSummariesHeading: (n) => `Saved Consultation Summaries (${n})`,
    deleteSavedConsultAria: 'Delete this record from device',
    handoffAppliedBanner: 'Booking info carried over (you can edit or add allergies below).',
    memoCardHeading: 'Pre-Consultation Symptom & Allergy Memo',
    memoCardDesc: 'Optional — you can also leave fields blank and start right away.',
    symptomsLabel: 'Today’s Symptoms / Notes (Optional)',
    polishEmptyTitle: 'Enter your symptoms first to polish with AI',
    polishingLabel: 'Polishing...',
    polishBtn: '✨ AI Polish',
    fillExampleBtn: 'Fill Example',
    symptomsPlaceholder: 'e.g., Sore throat and 38.0°C fever since last night',
    allergyLabel: 'Allergies & Current Medications (Optional)',
    allergyPlaceholder: 'e.g., No drug allergies. Not taking any medications.',
    allergySampleText: 'Current medications: None / Allergies: None',
    allergyNotePrefix: 'Allergies / Medications: ',
    clinicNameLabel: 'Clinic Name (for follow-up calendar)',
    startConsultBtn: '[Start Consultation (Flat-on-Desk 180° UI)]',
    nextQuestionDemoBtn: '🤖 Next Question (Demo)',
    endAndSummarizeBtn: '✅ End & Summarize',
    timelineEmptyHint: 'Tap "🤖 Next Question (Demo)" above to start the doctor consultation.',
    doctorBoxHeader: "🩺 Doctor's Question (Translated for Patient)",
    replayBtn: 'Replay',
    youPatientLabel: '🙋 You (Patient)',
    shownToDoctorPrefix: 'Shown to Doctor:',
    doctorRespondingStatus: 'Doctor is responding & preparing 3-choice replies...',
    preparingSuggestionsBtn: '💡 Preparing AI 3-Choice Replies...',
    closeSuggestionsBtn: (n) => `💡 Close AI 3-Choice Replies (${n}) ▼`,
    openSuggestionsBtn: (n) => `💡 Open AI 3-Choice Replies (${n}) ▲`,
    sentNextHintBtn: '✓ Sent — Tap "🤖 Next Question (Demo)" above',
    preparingSuggestionsBody: 'Preparing 3 context-aware replies...',
    sentNextBody:
      '✓ Sent to Doctor View. Tap "🤖 Next Question (Demo)" above for the next question.',
    quickPhrasesLabel: 'Quick Phrases (1-Tap):',
    savedPhrasesBtn: (n) => `📌 Saved Phrases (${n})`,
    noSavedPhrasesHint: 'No saved phrases yet. You can add them in Prep Step 2.',
    freeInputAria: 'Message for the doctor',
    freeInputPlaceholder: 'Type or speak your message — edit after AI Polish, then Show to Doctor',
    voiceStopLabel: 'Stop',
    voiceStartLabel: '🎤 Voice',
    voiceStopAria: 'Stop voice input',
    voiceStartAria: 'Voice input',
    activePolishBtn: '✨ AI Polish',
    showToDoctorBtn: '📤 Show to Doctor',
    voiceUnsupportedError: 'Voice input is not supported in this browser. Please type in the box below.',
    advanceError: 'Failed to advance doctor question. Please try again.',
    summarizingTitle: 'Summarizing Consultation...',
    summarizingDesc:
      'Structuring your Chief Complaint, Key Points, Prescriptions, and Follow-up Date, saving strictly to this browser.',
    summaryCardTitle: 'Consultation Summary & Follow-up',
    summarySavedDesc:
      'Your consultation transcript and structured summary were safely saved in this browser (localStorage).',
    summaryRestrictedDesc:
      'Browser storage is restricted in this mode, but you can review your summary below.',
    chiefComplaintHeading: 'Chief Complaint',
    diagnosticPointsHeading: 'Key Diagnostic Points',
    prescriptionsHeading: 'Prescriptions & Instructions',
    followUpHeading: 'Next Visit / Follow-up Calendar',
    followUpExtracted: (s) => `Extracted from conversation: "${s}"`,
    followUpNone: 'No explicit follow-up timeframe was mentioned during this consultation.',
    followUpManualExpandBtn: '＋ Manually Add a Next Visit to Calendar (Optional)',
    followUpDefaultTitle: (c) => `Follow-up Visit (${c})`,
    followUpTitleLabel: 'Event Title',
    followUpAddressLabel: 'Clinic Address / Location',
    followUpAddressPlaceholder: 'e.g., 1-9-1 Marunouchi, Chiyoda-ku, Tokyo',
    followUpDateLabel: 'Follow-up Date',
    followUpTimeLabel: 'Start Time',
    followUpAllDayHint:
      'No specific time was stated — registers as an All-Day event (or select a time above).',
    followUpAddCalendarBtn: 'Add Follow-up to Google Calendar',
    followUpViewDayLink: 'View this day in Google Calendar',
    transcriptAccordionTitle: 'View Consultation Transcript (Saved Locally)',
    transcriptCountLabel: (n) => `${n} turns`,
    speakerDoctor: 'Doctor',
    speakerPatient: 'You (Patient)',
    backToHomeBtn: 'Back to Home',
    startAnotherConsultBtn: 'Start Another Consultation',
  },
  'cmn-Hans-CN': {
    headerHomeBtn: '返回首页',
    statusActive: '诊室问诊中',
    statusActiveDetail: '桌面平放180°界面',
    statusSummarizing: '正在生成问诊摘要',
    statusSummaryReady: '问诊摘要已完成',
    statusPrepStep: (s) => `准备 第 ${s}/2 步`,
    backBtn: '返回',
    summaryBadge: '问诊摘要与复诊日历',
    step1Subtitle: '对话语言配对与预约载入',
    step2Subtitle: '症状备注与常用语确认',
    summarySubtitle: '诊后结构化摘要与复诊登记',
    heroTitle: '面对面诊疗模式（180度翻转界面）',
    heroDesc: '将手机平放在诊桌上：上方1/3旋转180度以日语面向医生，下方2/3正向面向您显示中文翻译与3选回复。',
    langPairHeading: '1. 问诊语言配对（与顶部语言同步）',
    langPairDesc: (flag, nativeName) =>
      `已与顶部选择的语言（${flag} ${nativeName}）联动，可切换日本国内就诊或海外诊所模式。`,
    domesticPairDesc: () => '日本国内就诊模式 — 中文 ⇄ 日语双向医疗翻译',
    carryOverHeading: '2. 📋 从已保存的预约记录自动载入（选填）',
    bookedPrefix: '预约时间:',
    deleteSavedBookingAria: '删除此条预约记录',
    loadedBookingBtn: '✓ 已载入预约信息 — 请点击下方“下一步”',
    loadBookingBtn: '一键载入此预约信息（医院名与症状）',
    walkInTitle: '2. 无预约也可直接开始',
    walkInDesc: '直接前往医院初诊或复诊时，点击下一步即可填写症状备注并开始问诊。',
    setupNextBtn: '下一步：填写症状备注与常用语（2/2）',
    savedSummariesHeading: (n) => `保存在本设备的问诊摘要（${n}条）`,
    deleteSavedConsultAria: '删除本条问诊记录',
    handoffAppliedBanner: '已自动载入预约信息（可在下方自由补充过敏史等）',
    memoCardHeading: '问诊前症状与过敏史备注（选填）',
    memoCardDesc: '留空也可立即开始问诊；评审测试时可点击“填入示例”。',
    symptomsLabel: '开场展示给医生的主诉备注（选填）',
    polishEmptyTitle: '请先输入内容后再使用 AI 润色',
    polishingLabel: '润色中...',
    polishBtn: '✨ AI润色',
    fillExampleBtn: '填入示例',
    symptomsPlaceholder: '例如：昨晚开始嗓子疼，今早发烧38.0度',
    allergyLabel: '药物过敏与当前用药备注（选填）',
    allergyPlaceholder: '例如：无药物及食物过敏，目前未服用其他药物。',
    allergySampleText: '当前用药：无 / 过敏史：无',
    allergyNotePrefix: '过敏史与用药：',
    clinicNameLabel: '就诊医院名称（用于复诊日历登记）',
    startConsultBtn: '[开始面对面问诊（进入桌面平放180°界面）]',
    nextQuestionDemoBtn: '🤖 下一句医生提问(演示)',
    endAndSummarizeBtn: '✅ 结束问诊・生成摘要',
    timelineEmptyHint: '点击上方“🤖 下一句医生提问(演示)”推进模拟问诊。',
    doctorBoxHeader: '🩺 医生的提问与说明（中文翻译）',
    replayBtn: '重播日语',
    youPatientLabel: '🙋 您（患者）',
    shownToDoctorPrefix: '医生端日语:',
    doctorRespondingStatus: '正在识别医生发言并生成3选回复...',
    preparingSuggestionsBtn: '💡 正在生成 AI 3选回复建议...',
    closeSuggestionsBtn: (n) => `💡 收起 AI 3选回复建议（${n}项） ▼`,
    openSuggestionsBtn: (n) => `💡 展开 AI 3选回复建议（${n}项） ▲`,
    sentNextHintBtn: '✓ 已发送 — 点击上方“🤖 下一句医生提问(演示)”继续',
    preparingSuggestionsBody: '正在根据上下文生成3项回复建议...',
    sentNextBody: '✓ 已在上方医生屏幕显示日语。点击“🤖 下一句医生提问(演示)”继续下一轮。',
    quickPhrasesLabel: '快捷短语（一键发送）：',
    savedPhrasesBtn: (n) => `📌 常用语（${n}条）`,
    noSavedPhrasesHint: '暂无已保存常用语（可在准备第2步中添加）。',
    freeInputAria: '向医生传达的内容',
    freeInputPlaceholder: '输入中文症状或问题 — ✨ AI润色后点击“📤 向医生展示”',
    voiceStopLabel: '停止',
    voiceStartLabel: '🎤 语音',
    voiceStopAria: '停止语音输入',
    voiceStartAria: '开始语音输入',
    activePolishBtn: '✨ AI润色',
    showToDoctorBtn: '📤 向医生展示',
    voiceUnsupportedError: '当前浏览器不支持语音识别，请使用文字输入框。',
    advanceError: '推进医生提问失败，请重试。',
    summarizingTitle: '正在生成问诊摘要...',
    summarizingDesc: '正在整理“主诉・诊断要点・处方与指示・复诊日期”，并安全保存在本设备浏览器中。',
    summaryCardTitle: '问诊结构化摘要与复诊备忘',
    summarySavedDesc: '问诊对话记录与结构化摘要已安全保存在当前浏览器（localStorage）中。',
    summaryRestrictedDesc: '当前浏览器限制了本地存储，但您仍可在此页面查看完整摘要。',
    chiefComplaintHeading: '主诉（主要症状）',
    diagnosticPointsHeading: '问诊与检查要点',
    prescriptionsHeading: '处方与居家康复指示',
    followUpHeading: '复诊日程（Google Calendar 登记）',
    followUpExtracted: (s) => `从对话中提取：“${s}”`,
    followUpNone: '本次问诊对话中未明确提及具体的复诊时间。',
    followUpManualExpandBtn: '＋ 手动添加下次复诊日历日程（选填）',
    followUpDefaultTitle: (c) => `复诊预约（${c}）`,
    followUpTitleLabel: '日程标题',
    followUpAddressLabel: '医院地址／位置',
    followUpAddressPlaceholder: '例：东京都千代田区丸之内1-9-1',
    followUpDateLabel: '复诊日期',
    followUpTimeLabel: '开始时间',
    followUpAllDayHint: '未指定具体时刻，将按“全天日程”添加（也可在上方选择具体时间）。',
    followUpAddCalendarBtn: '将复诊日程添加至 Google Calendar',
    followUpViewDayLink: '在 Google Calendar 查看当天安排',
    transcriptAccordionTitle: '查看面对面问诊双语对话记录（本机保存）',
    transcriptCountLabel: (n) => `${n}条`,
    speakerDoctor: '医生',
    speakerPatient: '您（患者）',
    backToHomeBtn: '返回首页',
    startAnotherConsultBtn: '开始新的面对面问诊',
  },
  'yue-Hant-HK': {
    headerHomeBtn: '返主頁',
    statusActive: '診症進行中',
    statusActiveDetail: '平放枱面180°介面',
    statusSummarizing: '緊係整理緊診症摘要',
    statusSummaryReady: '診症摘要完成',
    statusPrepStep: (s) => `準備 第 ${s}/2 步`,
    backBtn: '返去',
    summaryBadge: '診症摘要同覆診日曆',
    step1Subtitle: '對話語言配對同載入預約',
    step2Subtitle: '症狀備註同常用句確認',
    summarySubtitle: '診症後結構化摘要同覆診登記',
    heroTitle: '面對面診症模式（180度反轉介面）',
    heroDesc: '將手機平放喺診症枱：上方1/3反轉180度用日文畀醫生睇，下方2/3正向畀你睇廣東話翻譯同3選回答。',
    langPairHeading: '1. 診症語言配對（與頂部語言同步）',
    langPairDesc: (flag, nativeName) =>
      `已同頂部揀選嘅語言（${flag} ${nativeName}）連動，可切換日本本地求診或海外診所模式。`,
    domesticPairDesc: () => '日本本地求診模式 — 廣東話 ⇄ 日語雙向醫療翻譯',
    carryOverHeading: '2. 📋 由已儲存嘅預約紀錄自動帶入（可選填）',
    bookedPrefix: '預約時間:',
    deleteSavedBookingAria: '刪除呢條預約紀錄',
    loadedBookingBtn: '✓ 已載入預約資料 — 請撳下面「下一步」',
    loadBookingBtn: '一撳載入呢條預約資料（診所名同症狀）',
    walkInTitle: '2. 無預約都可以直接開始',
    walkInDesc: 'Walk-in 求診或覆診時，撳下一步即可填寫症狀備註並即刻開始。',
    setupNextBtn: '下一步：確認症狀備註同常用句（2/2）',
    savedSummariesHeading: (n) => `儲存喺呢部機嘅診症摘要（${n}宗）`,
    deleteSavedConsultAria: '刪除呢條診症紀錄',
    handoffAppliedBanner: '已自動帶入預約資料（可喺下面自由補充藥物敏感等）',
    memoCardHeading: '診症前症狀同藥物敏感備註（可選填）',
    memoCardDesc: '留空都可以即刻開始；測試時撳「填入例子」最方便。',
    symptomsLabel: '一開頭畀醫生睇嘅症狀備註（可選填）',
    polishEmptyTitle: '請先輸入內容再用 AI 潤飾',
    polishingLabel: '潤飾緊...',
    polishBtn: '✨ AI潤飾',
    fillExampleBtn: '填入例子',
    symptomsPlaceholder: '例如：尋晚開始喉嚨痛，今朝發燒38.0度',
    allergyLabel: '藥物敏感同食緊嘅藥備註（可選填）',
    allergyPlaceholder: '例如：無藥物同食物敏感，而家無食緊其他藥。',
    allergySampleText: '而家食緊嘅藥：無 / 藥物敏感：無',
    allergyNotePrefix: '藥物敏感及用藥：',
    clinicNameLabel: '求診診所名稱（覆診日曆登記用）',
    startConsultBtn: '[開始面對面診症（進入平放枱面180°介面）]',
    nextQuestionDemoBtn: '🤖 下一句醫生提問(示範)',
    endAndSummarizeBtn: '✅ 完成診症・產生摘要',
    timelineEmptyHint: '撳上面「🤖 下一句醫生提問(示範)」推進模擬問診。',
    doctorBoxHeader: '🩺 醫生嘅提問同解釋（廣東話翻譯）',
    replayBtn: '重播日文',
    youPatientLabel: '🙋 你（病人）',
    shownToDoctorPrefix: '畀醫生睇日文:',
    doctorRespondingStatus: '正在翻譯醫生講話並準備3選回答...',
    preparingSuggestionsBtn: '💡 正在產生 AI 3選回答建議...',
    closeSuggestionsBtn: (n) => `💡 收埋 AI 3選回答建議（${n}項） ▼`,
    openSuggestionsBtn: (n) => `💡 打開 AI 3選回答建議（${n}項） ▲`,
    sentNextHintBtn: '✓ 已傳送 — 請撳上面「🤖 下一句醫生提問(示範)」',
    preparingSuggestionsBody: '正根據對話內容產生3個回答選項...',
    sentNextBody: '✓ 已喺上方醫生畫面顯示日文。撳「🤖 下一句醫生提問(示範)」繼續。',
    quickPhrasesLabel: '快捷短句（一撳傳達）：',
    savedPhrasesBtn: (n) => `📌 常用句（${n}句）`,
    noSavedPhrasesHint: '暫時未有常用句（可喺準備第2步新增）。',
    freeInputAria: '同醫生講嘅內容',
    freeInputPlaceholder: '輸入廣東話症狀或問題 — ✨ AI潤飾後撳「📤 畀醫生睇」',
    voiceStopLabel: '停止',
    voiceStartLabel: '🎤 語音',
    voiceStopAria: '停止語音輸入',
    voiceStartAria: '開始語音輸入',
    activePolishBtn: '✨ AI潤飾',
    showToDoctorBtn: '📤 畀醫生睇',
    voiceUnsupportedError: '呢個瀏覽器唔支援語音識別，請用文字輸入框。',
    advanceError: '推進醫生提問失敗，請再試一次。',
    summarizingTitle: '緊係整理緊診症摘要...',
    summarizingDesc: '正由對話紀錄整理「主要症狀・診症重點・處方指示・覆診日期」，並安全儲存喺本機。',
    summaryCardTitle: '診症內容摘要及覆診備忘',
    summarySavedDesc: '診症對話紀錄同結構化摘要已安全儲存喺呢個瀏覽器（localStorage）。',
    summaryRestrictedDesc: '瀏覽器限制咗本地儲存，但你仍然可以喺呢度查看摘要。',
    chiefComplaintHeading: '主要症狀（主訴）',
    diagnosticPointsHeading: '診症同檢查重點',
    prescriptionsHeading: '處方藥物同休息指示',
    followUpHeading: '下次覆診 Google Calendar 登記',
    followUpExtracted: (s) => `由對話中提取：「${s}」`,
    followUpNone: '對話入面未有明確提到下次覆診日期。',
    followUpManualExpandBtn: '＋ 手動新增下次覆診行程到日曆（可選填）',
    followUpDefaultTitle: (c) => `覆診預約（${c}）`,
    followUpTitleLabel: '行程名稱',
    followUpAddressLabel: '診所地址／位置',
    followUpAddressPlaceholder: '例：東京都千代田區丸之內1-9-1',
    followUpDateLabel: '覆診日期',
    followUpTimeLabel: '開始時間',
    followUpAllDayHint: '未指定具體時間，會以「全日行程」登記（亦可喺上面揀時間）。',
    followUpAddCalendarBtn: '將覆診行程加入 Google Calendar',
    followUpViewDayLink: '喺 Google Calendar 睇呢日嘅行程',
    transcriptAccordionTitle: '查看面對面診症雙語對話紀錄（本機儲存）',
    transcriptCountLabel: (n) => `${n}句`,
    speakerDoctor: '醫生',
    speakerPatient: '你（病人）',
    backToHomeBtn: '返去主頁',
    startAnotherConsultBtn: '開始新嘅面對面診症',
  },
  'ko-KR': {
    headerHomeBtn: '홈으로',
    statusActive: '진료 중',
    statusActiveDetail: '책상 평면 180° UI',
    statusSummarizing: '진료 요약 생성 중',
    statusSummaryReady: '진료 요약 완료',
    statusPrepStep: (s) => `준비 Step ${s}/2`,
    backBtn: '뒤로',
    summaryBadge: '진료 요약 · 재진 등록',
    step1Subtitle: '대화 언어 쌍 · 예약 불러오기',
    step2Subtitle: '증상 메모 · 자주 쓰는 문구',
    summarySubtitle: '진료 후 구조화 요약 · 재진 등록',
    heroTitle: '대면 진료 모드 (180도 상하 반전 UI)',
    heroDesc: '스마트폰을 진료 책상에 평평하게 놓으면 상단 1/3은 의사용으로 180도 회전 표시되고, 하단 2/3은 환자용 한국어로 표시됩니다.',
    langPairHeading: '1. 진료 대화 언어 쌍 (선택 언어 자동 연동)',
    langPairDesc: (flag, nativeName) =>
      `상단 헤더의 ${flag} ${nativeName} 설정과 연동되어 일본 국내 병원 진료 또는 해외 병원 모드를 전환할 수 있습니다.`,
    domesticPairDesc: () => '일본 국내 병원 진료 — 한국어 ⇄ 일본어 양방향 의료 통역',
    carryOverHeading: '2. 📋 저장된 예약 기록에서 불러오기 (선택)',
    bookedPrefix: '예약 일시:',
    deleteSavedBookingAria: '저장된 예약 기록 삭제',
    loadedBookingBtn: '✓ 예약 정보를 불러왔습니다 — 아래 「다음」 클릭',
    loadBookingBtn: '원탭으로 이 예약 정보(병원명 · 증상) 불러오기',
    walkInTitle: '2. 사전 예약 없이 바로 시작 가능',
    walkInDesc: '당일 방문이나 재진 시에도 다음 단계에서 증상 메모(선택)를 확인하고 바로 시작할 수 있습니다.',
    setupNextBtn: '다음: 증상 메모 및 자주 쓰는 문구 확인 (2/2)',
    savedSummariesHeading: (n) => `이 기기에 저장된 진료 요약 (${n}건)`,
    deleteSavedConsultAria: '이 진료 기록 삭제',
    handoffAppliedBanner: '예약 정보가 연동되었습니다 (아래에서 알레르기 등을 추가 편집 가능)',
    memoCardHeading: '진료 전 증상 · 알레르기 메모 (선택)',
    memoCardDesc: '비워둔 채로 바로 시작할 수도 있습니다. 검증 시 「예시 입력」이 편리합니다.',
    symptomsLabel: '처음 의사에게 보여줄 주요 증상 메모 (선택)',
    polishEmptyTitle: '내용을 입력하면 AI 다듬기를 사용할 수 있습니다',
    polishingLabel: '다듬는 중...',
    polishBtn: '✨ AI 다듬기',
    fillExampleBtn: '예시 입력',
    symptomsPlaceholder: '예: 어젯밤부터 목이 아프고 오늘 아침 38.0도 열이 났습니다',
    allergyLabel: '알레르기 및 복용 중인 약 메모 (선택)',
    allergyPlaceholder: '예: 약물·음식 알레르기 없음. 현재 복용 중인 약 없음.',
    allergySampleText: '복용 중인 약: 없음 / 알레르기: 없음',
    allergyNotePrefix: '알레르기 · 복용약: ',
    clinicNameLabel: '방문 병원 이름 (재진 캘린더 등록용)',
    startConsultBtn: '[대면 진료 시작하기 (책상 평면 180° UI)]',
    nextQuestionDemoBtn: '🤖 다음 질문(데모용)',
    endAndSummarizeBtn: '✅ 진료 종료 · 요약 보기',
    timelineEmptyHint: '상단의 「🤖 다음 질문(데모용)」 버튼을 누르면 문진이 진행됩니다.',
    doctorBoxHeader: '🩺 의사의 질문 · 설명 (환자용 한국어 번역)',
    replayBtn: '다시 듣기',
    youPatientLabel: '🙋 나 (환자)',
    shownToDoctorPrefix: '의사 화면 표시:',
    doctorRespondingStatus: '의사 발언 번역 및 3지선다 답변을 준비하고 있습니다...',
    preparingSuggestionsBtn: '💡 AI 3지선다 답변 후보 생성 중...',
    closeSuggestionsBtn: (n) => `💡 AI 3지선다 답변 후보 닫기 (${n}개) ▼`,
    openSuggestionsBtn: (n) => `💡 AI 3지선다 답변 후보 열기 (${n}개) ▲`,
    sentNextHintBtn: '✓ 전송 완료 — 상단 「🤖 다음 질문(데모용)」 클릭',
    preparingSuggestionsBody: '대화 맥락에 맞는 3가지 답변 후보를 준비 중입니다...',
    sentNextBody: '✓ 의사 화면에 일본어로 표시했습니다. 「🤖 다음 질문(데모용)」을 눌러 이어가세요.',
    quickPhrasesLabel: '빠른 답변 문구 (원탭 전달):',
    savedPhrasesBtn: (n) => `📌 저장 문구 (${n}개)`,
    noSavedPhrasesHint: '저장된 문구가 없습니다 (준비 Step 2에서 추가 가능).',
    freeInputAria: '의사에게 전달할 내용',
    freeInputPlaceholder: '한국어로 증상이나 질문 입력 — ✨ AI 다듬기 후 📤 의사에게 표시',
    voiceStopLabel: '중지',
    voiceStartLabel: '🎤 음성',
    voiceStopAria: '음성 입력 중지',
    voiceStartAria: '음성 입력 시작',
    activePolishBtn: '✨ AI 다듬기',
    showToDoctorBtn: '📤 의사에게 표시',
    voiceUnsupportedError: '이 브라우저에서는 음성 인식을 지원하지 않습니다. 텍스트 입력란을 이용해 주세요.',
    advanceError: '의사 질문 진행에 실패했습니다. 다시 시도해 주세요.',
    summarizingTitle: '진료 내용을 요약하고 있습니다...',
    summarizingDesc: '대화 기록에서 주요 증상, 진찰 포인트, 처방/지시, 재진 예정일을 정리해 기기에 안전하게 저장합니다.',
    summaryCardTitle: '진료 내용 요약 및 재진 메모',
    summarySavedDesc: '진료 대화 기록과 구조화된 요약이 이 브라우저(localStorage)에 안전하게 저장되었습니다.',
    summaryRestrictedDesc: '브라우저 설정으로 저장이 제한되어 있으나 아래에서 요약 내용을 확인할 수 있습니다.',
    chiefComplaintHeading: '주요 증상 (주소)',
    diagnosticPointsHeading: '진찰 및 소견 포인트',
    prescriptionsHeading: '처방 및 요양 지시',
    followUpHeading: '다음 진료(재진) 캘린더 등록',
    followUpExtracted: (s) => `대화에서 추출됨: "${s}"`,
    followUpNone: '대화 중 명확한 다음 방문 시기 언급이 없었습니다.',
    followUpManualExpandBtn: '＋ 다음 진료 일정을 수동으로 캘린더에 추가하기 (선택)',
    followUpDefaultTitle: (c) => `재진 예정 (${c})`,
    followUpTitleLabel: '일정 제목',
    followUpAddressLabel: '병원 주소 / 위치',
    followUpAddressPlaceholder: '예: 도쿄도 지요다구 마루노우치 1-9-1',
    followUpDateLabel: '재진 예정일',
    followUpTimeLabel: '시작 시각',
    followUpAllDayHint: '구체적인 시각 지정이 없어 종일 일정으로 등록됩니다 (시간 선택 가능).',
    followUpAddCalendarBtn: 'Google Calendar에 재진 일정 등록',
    followUpViewDayLink: 'Google Calendar에서 이 날짜 일정 확인하기',
    transcriptAccordionTitle: '대면 진료 대화 기록 보기 (기기 로컬 저장)',
    transcriptCountLabel: (n) => `${n}건`,
    speakerDoctor: '의사',
    speakerPatient: '나 (환자)',
    backToHomeBtn: '홈으로 돌아가기',
    startAnotherConsultBtn: '새로운 대면 진료 시작하기',
  },
  'fr-FR': {
    headerHomeBtn: 'Accueil',
    statusActive: 'En consultation',
    statusActiveDetail: 'Interface 180° à plat',
    statusSummarizing: 'Création du résumé',
    statusSummaryReady: 'Résumé prêt',
    statusPrepStep: (s) => `Préparation ${s}/2`,
    backBtn: 'Retour',
    summaryBadge: 'Résumé & Suivi',
    step1Subtitle: 'Couple de langues & RDV',
    step2Subtitle: 'Symptômes & Phrases rapides',
    summarySubtitle: 'Résumé structuré & Prochain RDV',
    heroTitle: 'Consultation face-à-face (UI 180°)',
    heroDesc:
      'Posez votre téléphone à plat sur le bureau : le tiers supérieur pivote à 180° en japonais pour le médecin, le bas reste orienté vers vous en français.',
    langPairHeading: '1. Couple de langues (Patient ⇄ Médecin)',
    langPairDesc: (flag, nativeName) =>
      `Synchronisé avec ${flag} ${nativeName} dans l’en-tête — choisissez entre une clinique au Japon ou un patient japonais à l’étranger.`,
    domesticPairDesc: () => 'Clinique au Japon — Interprétation médicale bidirectionnelle Français ⇄ Japonais',
    carryOverHeading: '2. 📋 Reprendre un rendez-vous enregistré (Optionnel)',
    bookedPrefix: 'RDV :',
    deleteSavedBookingAria: 'Supprimer ce rendez-vous enregistré',
    loadedBookingBtn: '✓ Chargé — Appuyez sur « Suivant » ci-dessous',
    loadBookingBtn: 'Charger ce rendez-vous en 1 clic',
    walkInTitle: '2. Sans rendez-vous préalable',
    walkInDesc: 'Passez à l’étape 2 pour saisir une note facultative ou démarrer immédiatement.',
    setupNextBtn: 'Suivant : Symptômes & Phrases enregistrées (2/2)',
    savedSummariesHeading: (n) => `Résumés de consultation enregistrés (${n})`,
    deleteSavedConsultAria: 'Supprimer cet enregistrement',
    handoffAppliedBanner: 'Informations du rendez-vous reprises (modifiables ci-dessous).',
    memoCardHeading: 'Note de symptômes & allergies avant consultation',
    memoCardDesc: 'Optionnel — vous pouvez aussi laisser vide et démarrer tout de suite.',
    symptomsLabel: 'Symptômes du jour / Motif (Optionnel)',
    polishEmptyTitle: 'Saisissez vos symptômes avant d’utiliser Polir IA',
    polishingLabel: 'Polissage...',
    polishBtn: '✨ Polir IA',
    fillExampleBtn: 'Exemple',
    symptomsPlaceholder: 'ex. Mal de gorge et fièvre à 38,0 °C depuis hier soir',
    allergyLabel: 'Allergies & Traitements en cours (Optionnel)',
    allergyPlaceholder: 'ex. Aucune allergie médicamenteuse. Aucun traitement en cours.',
    allergySampleText: 'Traitements actuels : Aucun / Allergies : Aucune',
    allergyNotePrefix: 'Allergies / Traitements : ',
    clinicNameLabel: 'Nom de la clinique (pour l’agenda de suivi)',
    startConsultBtn: '[Démarrer la consultation (Interface à plat 180°)]',
    nextQuestionDemoBtn: '🤖 Question suivante (Démo)',
    endAndSummarizeBtn: '✅ Terminer & Résumer',
    timelineEmptyHint: 'Appuyez sur « 🤖 Question suivante (Démo) » ci-dessus pour avancer.',
    doctorBoxHeader: '🩺 Question / Explication du médecin (Traduite en français)',
    replayBtn: 'Réécouter',
    youPatientLabel: '🙋 Vous (Patient)',
    shownToDoctorPrefix: 'Affiché au médecin :',
    doctorRespondingStatus: 'Le médecin répond & préparation des 3 choix...',
    preparingSuggestionsBtn: '💡 Préparation des 3 réponses IA...',
    closeSuggestionsBtn: (n) => `💡 Fermer les ${n} réponses IA ▼`,
    openSuggestionsBtn: (n) => `💡 Ouvrir les ${n} réponses IA ▲`,
    sentNextHintBtn: '✓ Envoyé — Appuyez sur « 🤖 Question suivante (Démo) »',
    preparingSuggestionsBody: 'Génération de 3 réponses adaptées au contexte...',
    sentNextBody: '✓ Affiché côté médecin. Appuyez sur « 🤖 Question suivante (Démo) » ci-dessus.',
    quickPhrasesLabel: 'Réponses rapides (1 clic) :',
    savedPhrasesBtn: (n) => `📌 Phrases (${n})`,
    noSavedPhrasesHint: 'Aucune phrase enregistrée (ajout possible à l’étape 2).',
    freeInputAria: 'Message destiné au médecin',
    freeInputPlaceholder: 'Écrivez ou parlez en français — ✨ Polir IA puis 📤 Montrer au médecin',
    voiceStopLabel: 'Arrêter',
    voiceStartLabel: '🎤 Voix',
    voiceStopAria: 'Arrêter la saisie vocale',
    voiceStartAria: 'Saisie vocale',
    activePolishBtn: '✨ Polir IA',
    showToDoctorBtn: '📤 Montrer au médecin',
    voiceUnsupportedError: 'La reconnaissance vocale n’est pas disponible sur ce navigateur. Utilisez le champ texte.',
    advanceError: 'Impossible d’avancer la question du médecin. Veuillez réessayer.',
    summarizingTitle: 'Création du résumé de la consultation...',
    summarizingDesc:
      'Structuration du motif, des points clés, des prescriptions et de la date de suivi (sauvegarde locale uniquement).',
    summaryCardTitle: 'Résumé de la consultation & Suivi',
    summarySavedDesc:
      'La transcription et le résumé structuré ont été enregistrés localement dans ce navigateur (localStorage).',
    summaryRestrictedDesc:
      'Le stockage local est restreint dans ce mode, mais vous pouvez consulter votre résumé ci-dessous.',
    chiefComplaintHeading: 'Motif principal',
    diagnosticPointsHeading: 'Points clés de l’examen',
    prescriptionsHeading: 'Prescriptions & Consignes médicales',
    followUpHeading: 'Calendrier de suivi / Prochaine visite',
    followUpExtracted: (s) => `Extrait de la conversation : « ${s} »`,
    followUpNone: 'Aucun délai précis de prochaine visite n’a été mentionné.',
    followUpManualExpandBtn: '＋ Ajouter manuellement une visite de suivi à l’agenda (Optionnel)',
    followUpDefaultTitle: (c) => `Visite de suivi (${c})`,
    followUpTitleLabel: 'Titre de l’événement',
    followUpAddressLabel: 'Adresse / Lieu de la clinique',
    followUpAddressPlaceholder: 'ex. 1-9-1 Marunouchi, Chiyoda-ku, Tokyo',
    followUpDateLabel: 'Date de suivi',
    followUpTimeLabel: 'Heure de début',
    followUpAllDayHint:
      'Aucune heure précise indiquée — sera créé en événement « Toute la journée » (ou choisissez une heure).',
    followUpAddCalendarBtn: 'Ajouter le suivi à Google Calendar',
    followUpViewDayLink: 'Voir cette journée dans Google Calendar',
    transcriptAccordionTitle: 'Voir la transcription de la consultation (sauvegarde locale)',
    transcriptCountLabel: (n) => `${n} échanges`,
    speakerDoctor: 'Médecin',
    speakerPatient: 'Vous (Patient)',
    backToHomeBtn: 'Retour à l’accueil',
    startAnotherConsultBtn: 'Démarrer une nouvelle consultation',
  },
};

export function getConsultUiCopy(locale: SupportedLocale): ConsultUiCopy {
  return CONSULT_UI_COPY_6[locale] ?? CONSULT_UI_COPY_6['ja-JP'];
}
