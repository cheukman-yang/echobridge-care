import type { SandboxQuickPhraseItem, ConsultQuickPhraseItem } from './i18n';
import type { ClinicSpokenLocale } from './clinicRegion';
import type { SupportedLocale } from './userLanguage';

export interface SandboxCallUiCopy {
  simulatedCallBadge: string;
  ttsOn: string;
  ttsOff: string;
  endCallBtn: string;
  dialingHeading: string;
  dialingStatus: string;
  dialingNoRealCallNote: string;
  sandboxPhoneFallback: string;
  speakerReceptionist: string;
  speakerPatient: string;
  replayBtn: string;
  botThinkingStatus: string;
  partnerListeningStatus: string;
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
  completedSummaryTitle: string;
  completedSummaryDesc: string;
  itemsToBringHeading: string;
  itemsToBringBody: string;
  savedBannerText: string;
  directionsHeading: string;
  originLabel: (origin: string) => string;
  currentLocationWord: string;
  openMapsDirectionsBtn: string;
  viewAreaMapBtn: string;
  calendarHeading: string;
  calendarDraftTitle: string;
  calendarExpandBtn: string;
  calendarCollapseBtn: string;
  transcriptAccordionTitle: string;
  transcriptCountLabel: (count: number) => string;
  handoffSectionLabel: string;
  handoffConsultLinkLabel: string;
  backToHubBtn: string;
}

export const SANDBOX_UI_COPY_6: Record<SupportedLocale, SandboxCallUiCopy> = {
  'ja-JP': {
    simulatedCallBadge: 'AI模擬通話 — 実際の電話発信なし',
    ttsOn: '音声ON',
    ttsOff: '音声OFF',
    endCallBtn: '通話終了・予約確認',
    dialingHeading: '発信中…',
    dialingStatus: '模擬クリニック受付へ接続しています（プルルル…）',
    dialingNoRealCallNote: '※AI模擬通話テスト：実際の医療機関へは発信されません',
    sandboxPhoneFallback: '0000-00-0000（AI模擬受付）',
    speakerReceptionist: 'AI模擬受付（日本語音声）',
    speakerPatient: 'あなた（患者）',
    replayBtn: '再生',
    botThinkingStatus: 'AI模擬受付が返答を作成しています...',
    partnerListeningStatus: '相手が聞いています…',
    confirmedTitle: '予約日時の案内が完了しました',
    confirmedHint:
      '「通話を終了して予約・経路を確認」を押すと、予約情報を保存して予約確定サマリー・カレンダー登録へ進みます。',
    confirmedEndBtn: '通話を終了して予約・経路を確認',
    speakingTtsStatus: '日本語の音声を読み上げ中...',
    openSuggestionsBtn: (n) => `AI3択回答候補を開く（${n}件）`,
    closeSuggestionsBtn: (n) => `AI3択回答候補を閉じる（${n}件）`,
    jpTtsBadge: '日本語読み上げ',
    spokenPrefix: '読み上げ:',
    savedPhrasesBtn: (n) => `登録文（${n}件）`,
    noSavedPhrasesHint: '登録済みの文はありません（Step 3で登録できます）。',
    voiceUnsupportedNotice:
      'このブラウザでは音声認識が利用できません。テキスト入力欄をお使いください。',
    freeInputAriaLabel: '受付に伝える内容',
    freeInputPlaceholder: '自由入力・音声入力（「AI整形」で編集、「送信」で伝える）',
    voiceBtnStart: '音声入力',
    voiceBtnStop: '停止',
    voiceAriaStart: '音声で入力',
    voiceAriaStop: '音声入力を停止',
    polishBtn: 'AI整形',
    sendBtn: '送信',
    summarizingTitle: '予約内容と経路案内を作成中...',
    summarizingDesc: '模擬クリニックとの通話内容から予約日時・持ち物を整理しています。',
    completedBadge: '予約通話完了',
    completedSummaryTitle: '予約確定サマリー・持ち物・カレンダー登録',
    completedSummaryDesc:
      '予約情報を端末内（localStorage）に自動保存しました。Googleカレンダー登録、対話ログの確認、来院後の「対面診察モード」引き継ぎが行えます。',
    itemsToBringHeading: '受診当日の持ち物リスト',
    itemsToBringBody:
      '健康保険証（または資格確認書） ※お持ちでない方・観光の方はパスポート・海外旅行保険証・お支払い手段、およびお薬手帳',
    savedBannerText: '予約記録（クリニック名・日時・主訴メモ）を端末内に自動保存しました。',
    directionsHeading: '病院への経路案内（Google Maps）',
    originLabel: (o) => `出発地：${o}`,
    currentLocationWord: '現在地',
    openMapsDirectionsBtn: 'Google Maps で病院への経路案内を開く',
    viewAreaMapBtn: '周辺地図を確認する',
    calendarHeading: 'Google Calendar 予約登録プレビュー',
    calendarDraftTitle: 'Google Calendar 予約登録プレビュー（AI読み取り下書き）',
    calendarExpandBtn: '詳細を開いて登録する',
    calendarCollapseBtn: 'プレビューを閉じる',
    transcriptAccordionTitle: '予約通話の対話ログを見る（端末ローカル保存）',
    transcriptCountLabel: (n) => `${n}件`,
    handoffSectionLabel: '来院後のシームレス引き継ぎ',
    handoffConsultLinkLabel:
      '病院に着いたら：このまま「対面診察モード」を開く（予約情報を引き継ぐ）',
    backToHubBtn: 'トップ画面に戻る',
  },
  'en-US': {
    simulatedCallBadge: 'SIMULATED AI CALL — NO REAL OUTBOUND CALL',
    ttsOn: 'Voice ON',
    ttsOff: 'Voice OFF',
    endCallBtn: 'End Call & Review',
    dialingHeading: 'Calling…',
    dialingStatus: 'Connecting to AI receptionist (ringing…)',
    dialingNoRealCallNote: 'AI Simulated Call Only — No real phone call is placed to any clinic',
    sandboxPhoneFallback: '0000-00-0000 (AI Mock Reception)',
    speakerReceptionist: 'AI Receptionist (JP Voice)',
    speakerPatient: 'You (Patient)',
    replayBtn: 'Replay',
    botThinkingStatus: 'AI receptionist is preparing a reply...',
    partnerListeningStatus: 'The clinic is listening…',
    confirmedTitle: 'Appointment details confirmed',
    confirmedHint:
      'Tap below to finish the call, save your booking locally, and view your Appointment Summary & Calendar.',
    confirmedEndBtn: 'End Call & View Appointment / Directions',
    speakingTtsStatus: 'Speaking Japanese audio...',
    openSuggestionsBtn: (n) => `Open AI 3-Choice Replies (${n})`,
    closeSuggestionsBtn: (n) => `Close AI 3-Choice Replies (${n})`,
    jpTtsBadge: 'JP Voice',
    spokenPrefix: 'Spoken:',
    savedPhrasesBtn: (n) => `Saved Phrases (${n})`,
    noSavedPhrasesHint: 'No saved phrases yet. You can add them in Step 3.',
    voiceUnsupportedNotice:
      'Voice input is not supported in this browser. Please type in the box below.',
    freeInputAriaLabel: 'Message for clinic reception',
    freeInputPlaceholder: 'Type or speak — edit after AI Polish, then tap Send',
    voiceBtnStart: 'Voice',
    voiceBtnStop: 'Stop',
    voiceAriaStart: 'Voice input',
    voiceAriaStop: 'Stop voice input',
    polishBtn: 'AI Polish',
    sendBtn: 'Send',
    summarizingTitle: 'Preparing Appointment & Directions...',
    summarizingDesc:
      'Extracting your appointment date, time, and required items from the call.',
    completedBadge: 'Call Completed',
    completedSummaryTitle: 'Confirmed Appointment Summary & Calendar',
    completedSummaryDesc:
      'Your booking details are saved locally on this device. Add to Google Calendar, review the call transcript, or open Face-to-Face Mode upon arrival.',
    itemsToBringHeading: 'Items to Bring on Visit Day',
    itemsToBringBody:
      'Japanese Health Insurance Card / Eligibility Certificate — or Passport, Travel Insurance Policy & payment method (for visitors / self-pay) — plus current medication list',
    savedBannerText:
      'Appointment record saved on this device (Clinic name, date/time & symptom memo).',
    directionsHeading: 'Google Maps Directions',
    originLabel: (o) => `Origin: ${o}`,
    currentLocationWord: 'Current Location',
    openMapsDirectionsBtn: 'Open Directions in Google Maps',
    viewAreaMapBtn: 'View Area Map',
    calendarHeading: 'Google Calendar Preview',
    calendarDraftTitle: 'Google Calendar Preview (AI Draft)',
    calendarExpandBtn: 'Open Details to Register',
    calendarCollapseBtn: 'Hide Preview',
    transcriptAccordionTitle: 'View Booking Call Transcript (Saved Locally)',
    transcriptCountLabel: (n) => `${n} turns`,
    handoffSectionLabel: 'Seamless Clinic Arrival Handoff',
    handoffConsultLinkLabel:
      'Arrived at the Clinic: Open Face-to-Face Mode (Carry Over Booking Info)',
    backToHubBtn: 'Back to Home Hub',
  },
  'cmn-Hans-CN': {
    simulatedCallBadge: 'AI模拟通话 — 无真实外呼',
    ttsOn: '语音开启',
    ttsOff: '语音关闭',
    endCallBtn: '结束通话・确认预约',
    dialingHeading: '正在拨号…',
    dialingStatus: '正在呼叫诊所AI前台（响铃中…）',
    dialingNoRealCallNote: '※AI模拟通话测试：不会向真实医院或诊所拨打电话',
    sandboxPhoneFallback: '0000-00-0000（AI模拟前台）',
    speakerReceptionist: '诊所前台（日语语音）',
    speakerPatient: '您（患者）',
    replayBtn: '重播',
    botThinkingStatus: '诊所前台正在准备回复...',
    partnerListeningStatus: '对方正在收听…',
    confirmedTitle: '预约时间已确认',
    confirmedHint: '点击下方按钮结束通话，保存预约信息并查看预约摘要与日历登记。',
    confirmedEndBtn: '结束通话并查看预约详情／路线',
    speakingTtsStatus: '正在播放日语语音...',
    openSuggestionsBtn: (n) => `展开 AI 3选回复建议（${n}项）`,
    closeSuggestionsBtn: (n) => `收起 AI 3选回复建议（${n}项）`,
    jpTtsBadge: '日语代读',
    spokenPrefix: '日语朗读:',
    savedPhrasesBtn: (n) => `常用语（${n}条）`,
    noSavedPhrasesHint: '暂无已保存常用语（可在 Step 3 中添加）。',
    voiceUnsupportedNotice: '当前浏览器不支持语音识别，请使用下方文字输入框。',
    freeInputAriaLabel: '向诊所前台传达的内容',
    freeInputPlaceholder: '输入中文或语音 — 可点“AI润色”后点击“发送”',
    voiceBtnStart: '语音输入',
    voiceBtnStop: '停止录音',
    voiceAriaStart: '开始语音输入',
    voiceAriaStop: '停止语音输入',
    polishBtn: 'AI润色',
    sendBtn: '发送',
    summarizingTitle: '正在整理预约摘要与路线导航...',
    summarizingDesc: '正在从通话记录中提取预约时间与携带物品清单。',
    completedBadge: '预约通话已完成',
    completedSummaryTitle: '预约确认摘要・携带物品与日历登记',
    completedSummaryDesc: '预约记录已安全保存在本设备中。可添加至 Google 日历、确认双语通话记录，或到达医院后直接打开面对面诊疗模式。',
    itemsToBringHeading: '就诊当日携带物品清单',
    itemsToBringBody:
      '日本健康保险证／资格确认书，或护照原件、海外旅行保险单与支付方式（游客／未加保自费适用），以及用药记录手册',
    savedBannerText: '预约记录（医院名称、时间、症状备注）已自动保存至本机。',
    directionsHeading: '前往医院路线导航（Google Maps）',
    originLabel: (o) => `出发地：${o}`,
    currentLocationWord: '当前位置',
    openMapsDirectionsBtn: '在 Google Maps 中打开路线导航',
    viewAreaMapBtn: '查看医院周边地图',
    calendarHeading: 'Google Calendar 预约预览',
    calendarDraftTitle: 'Google Calendar 预约预览（AI 提取草稿）',
    calendarExpandBtn: '展开详情并添加至日历',
    calendarCollapseBtn: '收起预览',
    transcriptAccordionTitle: '查看预约通话双语记录（本机保存）',
    transcriptCountLabel: (n) => `${n}条`,
    handoffSectionLabel: '到达医院后无缝衔接',
    handoffConsultLinkLabel: '到达医院后：直接打开“面对面诊疗模式”（自动继承预约信息）',
    backToHubBtn: '返回首页',
  },
  'yue-Hant-HK': {
    simulatedCallBadge: 'AI模擬通話 — 無真實打出電話',
    ttsOn: '語音開啟',
    ttsOff: '語音關閉',
    endCallBtn: '收線・確認預約',
    dialingHeading: '正在致電…',
    dialingStatus: '正接駁診所AI接待處（響鈴中…）',
    dialingNoRealCallNote: '※AI模擬通話測試：唔會向真實診所或醫院打出電話',
    sandboxPhoneFallback: '0000-00-0000（AI模擬接待處）',
    speakerReceptionist: '診所接待員（日語發聲）',
    speakerPatient: '你（病人）',
    replayBtn: '重播',
    botThinkingStatus: '診所接待處準備緊回覆...',
    partnerListeningStatus: '對方聽緊你嘅語音…',
    confirmedTitle: '預約日期時間已確認',
    confirmedHint: '撳下面個掣結束通話，儲存預約資料並查看預約確認摘要同日曆登記。',
    confirmedEndBtn: '結束通話並查看預約／路線',
    speakingTtsStatus: '正在播放日語語音...',
    openSuggestionsBtn: (n) => `打開 AI 3選回答建議（${n}項）`,
    closeSuggestionsBtn: (n) => `收埋 AI 3選回答建議（${n}項）`,
    jpTtsBadge: '日語代讀',
    spokenPrefix: '日語發聲:',
    savedPhrasesBtn: (n) => `常用句（${n}句）`,
    noSavedPhrasesHint: '暫時未有儲存常用句（可喺 Step 3 新增）。',
    voiceUnsupportedNotice: '呢個瀏覽器唔支援語音輸入，請直接喺下面打字。',
    freeInputAriaLabel: '同診所接待處講嘅內容',
    freeInputPlaceholder: '輸入廣東話或語音 — 可撳「AI潤飾」後再撳「發送」',
    voiceBtnStart: '語音輸入',
    voiceBtnStop: '停止',
    voiceAriaStart: '開始語音輸入',
    voiceAriaStop: '停止語音輸入',
    polishBtn: 'AI潤飾',
    sendBtn: '發送',
    summarizingTitle: '緊係整理緊預約摘要同路線導航...',
    summarizingDesc: '正由通話內容提取預約時間同帶齊物品清單。',
    completedBadge: '預約通話完成',
    completedSummaryTitle: '預約確認摘要・帶齊物品同日曆登記',
    completedSummaryDesc: '預約資料已自動儲存喺呢部裝置。可加入 Google Calendar、查看雙語通話紀錄，或去到診所後直接打開面對面診症模式。',
    itemsToBringHeading: '應診當日帶齊物品清單',
    itemsToBringBody:
      '日本健康保險證／資格確認書，或者護照正本、旅遊保險單及付款方式（旅客／未有醫保自費適用），同埋食緊嘅藥物清單',
    savedBannerText: '預約紀錄（診所名、日期時間、症狀備註）已儲存喺本機。',
    directionsHeading: '去診所嘅路線導航（Google Maps）',
    originLabel: (o) => `出發地：${o}`,
    currentLocationWord: '而家位置',
    openMapsDirectionsBtn: '喺 Google Maps 打開路線導航',
    viewAreaMapBtn: '查看診所附近地圖',
    calendarHeading: 'Google Calendar 預約預覽',
    calendarDraftTitle: 'Google Calendar 預約預覽（AI 擷取草稿）',
    calendarExpandBtn: '展開詳情並加入日曆',
    calendarCollapseBtn: '收起預覽',
    transcriptAccordionTitle: '查看預約通話雙語紀錄（本機儲存）',
    transcriptCountLabel: (n) => `${n}句`,
    handoffSectionLabel: '去到診所後無縫接駁',
    handoffConsultLinkLabel: '去到診所後：直接打開「面對面診症模式」（自動帶入預約資料）',
    backToHubBtn: '返去主頁',
  },
  'ko-KR': {
    simulatedCallBadge: 'AI 모의 통화 — 실제 전화 발신 없음',
    ttsOn: '음성 ON',
    ttsOff: '음성 OFF',
    endCallBtn: '통화 종료 · 예약 확인',
    dialingHeading: '발신 중…',
    dialingStatus: '병원 AI 접수처로 연결 중입니다 (연결음…)',
    dialingNoRealCallNote: '※AI 모의 통화 테스트: 실제 병원으로 전화가 발신되지 않습니다',
    sandboxPhoneFallback: '0000-00-0000 (AI 모의 접수처)',
    speakerReceptionist: '병원 접수처 (일본어 음성)',
    speakerPatient: '나 (환자)',
    replayBtn: '다시 듣기',
    botThinkingStatus: '병원 접수처에서 답변을 준비하고 있습니다...',
    partnerListeningStatus: '상대방이 듣고 있습니다…',
    confirmedTitle: '예약 일시 안내가 완료되었습니다',
    confirmedHint: '아래 버튼을 눌러 통화를 마치고 예약 확정 요약 및 캘린더 등록으로 이동하세요.',
    confirmedEndBtn: '통화 종료 후 예약 · 길찾기 확인',
    speakingTtsStatus: '일본어 음성을 읽는 중...',
    openSuggestionsBtn: (n) => `AI 3지선다 답변 후보 열기 (${n}개)`,
    closeSuggestionsBtn: (n) => `AI 3지선다 답변 후보 닫기 (${n}개)`,
    jpTtsBadge: '일본어 음성',
    spokenPrefix: '일본어 발화:',
    savedPhrasesBtn: (n) => `저장 문구 (${n}개)`,
    noSavedPhrasesHint: '저장된 문구가 없습니다 (Step 3에서 추가 가능).',
    voiceUnsupportedNotice: '이 브라우저에서는 음성 인식을 지원하지 않습니다. 텍스트 입력란을 이용해 주세요.',
    freeInputAriaLabel: '병원 접수처에 전달할 내용',
    freeInputPlaceholder: '한국어 입력 또는 음성 입력 — AI 다듬기 후 전송',
    voiceBtnStart: '음성 입력',
    voiceBtnStop: '중지',
    voiceAriaStart: '음성 입력 시작',
    voiceAriaStop: '음성 입력 중지',
    polishBtn: 'AI 다듬기',
    sendBtn: '전송',
    summarizingTitle: '예약 내용 및 길찾기 안내 생성 중...',
    summarizingDesc: '통화 내용에서 예약 날짜, 시간 및 준비물을 정리하고 있습니다.',
    completedBadge: '예약 통화 완료',
    completedSummaryTitle: '예약 확정 요약 · 준비물 · 캘린더 등록',
    completedSummaryDesc: '예약 정보가 이 기기에 안전하게 저장되었습니다. Google 캘린더 등록, 통화 대화 기록 확인, 대면 진료 모드 연동이 가능합니다.',
    itemsToBringHeading: '내원 당일 준비물 안내',
    itemsToBringBody:
      '일본 건강보험증/자격확인서, 또는 여권 원본·해외여행자보험 증서·결제 수단(관광객·미가입 자비 진료 시), 복용 중인 약 목록/약수첩',
    savedBannerText: '예약 기록(병원명 · 일시 · 증상 메모)이 기기에 안전하게 저장되었습니다.',
    directionsHeading: '병원 길찾기 안내 (Google Maps)',
    originLabel: (o) => `출발지: ${o}`,
    currentLocationWord: '현재 위치',
    openMapsDirectionsBtn: 'Google Maps에서 병원 길찾기 열기',
    viewAreaMapBtn: '주변 지도 확인하기',
    calendarHeading: 'Google Calendar 예약 미리보기',
    calendarDraftTitle: 'Google Calendar 예약 미리보기 (AI 추출 초안)',
    calendarExpandBtn: '상세 열기 및 캘린더 등록',
    calendarCollapseBtn: '미리보기 닫기',
    transcriptAccordionTitle: '예약 통화 대화 기록 보기 (기기 로컬 저장)',
    transcriptCountLabel: (n) => `${n}건`,
    handoffSectionLabel: '병원 도착 후 심리스 연동',
    handoffConsultLinkLabel: '병원 도착 시: 예약 정보를 이어받아 「대면 진료 모드」 열기',
    backToHubBtn: '홈 화면으로 돌아가기',
  },
  'fr-FR': {
    simulatedCallBadge: 'APPEL IA SIMULÉ — AUCUN APPEL RÉEL',
    ttsOn: 'Voix ON',
    ttsOff: 'Voix OFF',
    endCallBtn: 'Terminer & Vérifier',
    dialingHeading: 'Appel en cours…',
    dialingStatus: 'Connexion à la réception IA de la clinique (sonnerie…)',
    dialingNoRealCallNote: 'Test d’appel IA simulé — Aucun appel réel n’est passé vers une clinique',
    sandboxPhoneFallback: '0000-00-0000 (Réception IA simulée)',
    speakerReceptionist: 'Réception IA (Voix JP)',
    speakerPatient: 'Vous (Patient)',
    replayBtn: 'Réécouter',
    botThinkingStatus: 'La réception prépare une réponse...',
    partnerListeningStatus: 'La clinique vous écoute…',
    confirmedTitle: 'Horaire du rendez-vous confirmé',
    confirmedHint:
      'Appuyez ci-dessous pour terminer l’appel, enregistrer le rendez-vous et ouvrir le récapitulatif & Google Calendar.',
    confirmedEndBtn: 'Terminer l’appel & Voir l’itinéraire',
    speakingTtsStatus: 'Lecture vocale en japonais...',
    openSuggestionsBtn: (n) => `Ouvrir les ${n} réponses IA suggérées`,
    closeSuggestionsBtn: (n) => `Fermer les ${n} réponses IA suggérées`,
    jpTtsBadge: 'Voix JP',
    spokenPrefix: 'Prononcé en JP :',
    savedPhrasesBtn: (n) => `Phrases (${n})`,
    noSavedPhrasesHint: 'Aucune phrase enregistrée (ajout possible à l’étape 3).',
    voiceUnsupportedNotice:
      'La reconnaissance vocale n’est pas prise en charge par ce navigateur. Veuillez saisir du texte.',
    freeInputAriaLabel: 'Message pour la réception de la clinique',
    freeInputPlaceholder: 'Écrivez ou parlez en français — Polir IA puis Envoyer',
    voiceBtnStart: 'Voix',
    voiceBtnStop: 'Arrêter',
    voiceAriaStart: 'Saisie vocale',
    voiceAriaStop: 'Arrêter la saisie vocale',
    polishBtn: 'Polir IA',
    sendBtn: 'Envoyer',
    summarizingTitle: 'Préparation du récapitulatif et de l’itinéraire...',
    summarizingDesc: 'Extraction de la date, de l’heure et des documents à apporter.',
    completedBadge: 'Appel terminé',
    completedSummaryTitle: 'Récapitulatif du rendez-vous & Google Calendar',
    completedSummaryDesc:
      'Votre rendez-vous est sauvegardé localement sur cet appareil. Ajoutez-le à Google Calendar, consultez la transcription ou ouvrez le mode consultation à l’arrivée.',
    itemsToBringHeading: 'Documents et effets à apporter',
    itemsToBringBody:
      'Carte d’assurance maladie japonaise / certificat d’éligibilité — ou Passeport, assurance voyage & moyen de paiement (visiteurs / sans assurance) — et carnet de médicaments',
    savedBannerText:
      'Rendez-vous enregistré sur cet appareil (clinique, horaire et symptômes).',
    directionsHeading: 'Itinéraire Google Maps',
    originLabel: (o) => `Départ : ${o}`,
    currentLocationWord: 'Position actuelle',
    openMapsDirectionsBtn: 'Ouvrir l’itinéraire dans Google Maps',
    viewAreaMapBtn: 'Voir la carte du quartier',
    calendarHeading: 'Aperçu Google Calendar',
    calendarDraftTitle: 'Aperçu Google Calendar (Brouillon IA)',
    calendarExpandBtn: 'Ouvrir les détails pour enregistrer',
    calendarCollapseBtn: 'Masquer l’aperçu',
    transcriptAccordionTitle: 'Voir la transcription de l’appel (sauvegarde locale)',
    transcriptCountLabel: (n) => `${n} échanges`,
    handoffSectionLabel: 'Arrivée à la clinique',
    handoffConsultLinkLabel:
      'Arrivé à la clinique : Ouvrir le mode Consultation face-à-face 180°',
    backToHubBtn: 'Retour à l’accueil',
  },
};

export const SANDBOX_QUICK_PHRASES_6: Record<
  SupportedLocale,
  readonly SandboxQuickPhraseItem[]
> = {
  'ja-JP': [
    { id: 'yes-please', label: 'はい、お願いします', textJa: 'はい、お願いします' },
    {
      id: 'wait-moment',
      label: '少しお待ちください',
      textJa: '少しお待ちください',
    },
    {
      id: 'using-tts',
      label: 'テキスト読み上げで通話しています',
      textJa: 'テキスト読み上げで通話しています',
    },
  ],
  'en-US': [
    {
      id: 'yes-please',
      label: 'Yes, please',
      textJa: 'はい、お願いします',
      textEn: 'Yes, please',
    },
    {
      id: 'wait-moment',
      label: 'One moment, please',
      textJa: '少しお待ちください',
      textEn: 'One moment, please',
    },
    {
      id: 'using-tts',
      label: 'Using text-to-speech voice',
      textJa: 'テキスト読み上げで通話しています',
      textEn: 'Using text-to-speech voice',
    },
  ],
  'cmn-Hans-CN': [
    {
      id: 'yes-please',
      label: '好的，拜托了',
      textJa: 'はい、お願いします',
      textEn: '好的，拜托了',
    },
    {
      id: 'wait-moment',
      label: '请稍等一下',
      textJa: '少しお待ちください',
      textEn: '请稍等一下',
    },
    {
      id: 'using-tts',
      label: '正在使用AI语音辅助通话',
      textJa: 'テキスト読み上げで通話しています',
      textEn: '正在使用AI语音辅助通话',
    },
  ],
  'yue-Hant-HK': [
    {
      id: 'yes-please',
      label: '好呀，唔該晒',
      textJa: 'はい、お願いします',
      textEn: '好呀，唔該晒',
    },
    {
      id: 'wait-moment',
      label: '唔該等一陣',
      textJa: '少しお待ちください',
      textEn: '唔該等一陣',
    },
    {
      id: 'using-tts',
      label: '用緊AI語音輔助傾電話',
      textJa: 'テキスト読み上げで通話しています',
      textEn: '用緊AI語音輔助傾電話',
    },
  ],
  'ko-KR': [
    {
      id: 'yes-please',
      label: '네, 부탁드립니다',
      textJa: 'はい、お願いします',
      textEn: '네, 부탁드립니다',
    },
    {
      id: 'wait-moment',
      label: '잠시만 기다려 주세요',
      textJa: '少しお待ちください',
      textEn: '잠시만 기다려 주세요',
    },
    {
      id: 'using-tts',
      label: 'AI 음성 변환으로 통화 중입니다',
      textJa: 'テキスト読み上げで通話しています',
      textEn: 'AI 음성 변환으로 통화 중입니다',
    },
  ],
  'fr-FR': [
    {
      id: 'yes-please',
      label: 'Oui, s’il vous plaît',
      textJa: 'はい、お願いします',
      textEn: 'Oui, s’il vous plaît',
    },
    {
      id: 'wait-moment',
      label: 'Un instant, s’il vous plaît',
      textJa: '少しお待ちください',
      textEn: 'Un instant, s’il vous plaît',
    },
    {
      id: 'using-tts',
      label: 'J’utilise une voix synthétique IA',
      textJa: 'テキスト読み上げで通話しています',
      textEn: 'J’utilise une voix synthétique IA',
    },
  ],
};

export const CONSULT_QUICK_PHRASES_6: Record<
  SupportedLocale,
  readonly ConsultQuickPhraseItem[]
> = {
  'ja-JP': [
    { id: 'yes', label: 'はい', japaneseText: 'はい', englishText: 'Yes' },
    { id: 'no', label: 'いいえ', japaneseText: 'いいえ', englishText: 'No' },
    {
      id: 'understood',
      label: 'わかりました',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    },
    {
      id: 'slowly',
      label: '少しゆっくり話してください',
      japaneseText: '少しゆっくり話してください',
      englishText: 'Please speak a little more slowly',
    },
    {
      id: 'allergy',
      label: '薬のアレルギーがあります',
      japaneseText: '薬のアレルギーがあります',
      englishText: 'I have a medication allergy',
    },
  ],
  'en-US': [
    { id: 'yes', label: 'Yes', japaneseText: 'はい', englishText: 'Yes' },
    { id: 'no', label: 'No', japaneseText: 'いいえ', englishText: 'No' },
    {
      id: 'understood',
      label: 'Understood',
      japaneseText: 'わかりました',
      englishText: 'Understood',
    },
    {
      id: 'slowly',
      label: 'Please speak a little more slowly',
      japaneseText: '少しゆっくり話してください',
      englishText: 'Please speak a little more slowly',
    },
    {
      id: 'allergy',
      label: 'I have a medication allergy',
      japaneseText: '薬のアレルギーがあります',
      englishText: 'I have a medication allergy',
    },
  ],
  'cmn-Hans-CN': [
    { id: 'yes', label: '是的', japaneseText: 'はい', englishText: '是的' },
    { id: 'no', label: '没有／不是', japaneseText: 'いいえ', englishText: '没有／不是' },
    {
      id: 'understood',
      label: '明白了',
      japaneseText: 'わかりました',
      englishText: '明白了',
    },
    {
      id: 'slowly',
      label: '请稍微慢一点说',
      japaneseText: '少しゆっくり話してください',
      englishText: '请稍微慢一点说',
    },
    {
      id: 'allergy',
      label: '我有药物过敏',
      japaneseText: '薬のアレルギーがあります',
      englishText: '我有药物过敏',
    },
  ],
  'yue-Hant-HK': [
    { id: 'yes', label: '係', japaneseText: 'はい', englishText: '係' },
    { id: 'no', label: '唔係', japaneseText: 'いいえ', englishText: '唔係' },
    {
      id: 'understood',
      label: '明白',
      japaneseText: 'わかりました',
      englishText: '明白',
    },
    {
      id: 'slowly',
      label: '唔該講慢少少',
      japaneseText: '少しゆっくり話してください',
      englishText: '唔該講慢少少',
    },
    {
      id: 'allergy',
      label: '我有藥物敏感',
      japaneseText: '薬のアレルギーがあります',
      englishText: '我有藥物敏感',
    },
  ],
  'ko-KR': [
    { id: 'yes', label: '네', japaneseText: 'はい', englishText: '네' },
    { id: 'no', label: '아니요', japaneseText: 'いいえ', englishText: '아니요' },
    {
      id: 'understood',
      label: '알겠습니다',
      japaneseText: 'わかりました',
      englishText: '알겠습니다',
    },
    {
      id: 'slowly',
      label: '조금 천천히 말씀해 주세요',
      japaneseText: '少しゆっくり話してください',
      englishText: '조금 천천히 말씀해 주세요',
    },
    {
      id: 'allergy',
      label: '약물 알레르기가 있습니다',
      japaneseText: '薬のアレルギーがあります',
      englishText: '약물 알레르기가 있습니다',
    },
  ],
  'fr-FR': [
    { id: 'yes', label: 'Oui', japaneseText: 'はい', englishText: 'Oui' },
    { id: 'no', label: 'Non', japaneseText: 'いいえ', englishText: 'Non' },
    {
      id: 'understood',
      label: 'C’est compris',
      japaneseText: 'わかりました',
      englishText: 'C’est compris',
    },
    {
      id: 'slowly',
      label: 'Parlez un peu plus lentement',
      japaneseText: '少しゆっくり話してください',
      englishText: 'Parlez un peu plus lentement',
    },
    {
      id: 'allergy',
      label: 'J’ai une allergie médicamenteuse',
      japaneseText: '薬のアレルギーがあります',
      englishText: 'J’ai une allergie médicamenteuse',
    },
  ],
};

export interface GuideCoachCopy {
  headerGuideBtn: string;
  dismissLabel: string;
  hubSelectLanguage: string;
  step0EnterSymptoms: string;
  step0ProceedSearch: string;
  step1SelectTiming: string;
  step1SelectArea: string;
  step2SelectClinic: string;
  step3StartCall: string;
  callTap3Choice: string;
  callFinishBooking: string;
  consultPrep1Guide: string;
  consultPrep2Guide: string;
  consultActiveGuide: string;
  consultFinishSummary: string;
}

export const GUIDE_COACH_COPY_6: Record<SupportedLocale, GuideCoachCopy> = {
  'ja-JP': {
    headerGuideBtn: 'ガイド',
    dismissLabel: 'ガイドを閉じる',
    hubSelectLanguage: '① まず「あなたの言語」をタップして選択',
    step0EnterSymptoms: '症状を入力するか「通常受診の例を入力」をタップ',
    step0ProceedSearch: '推奨診療科を確認して病院検索へ進む',
    step1SelectTiming: '希望日時・エリアを選んでクリニックを検索',
    step1SelectArea: '「現在地を使う（GPS）」または駅ボタンを選択',
    step2SelectClinic: 'クリニックを選んで模擬予約デモ（Step 3）へ',
    step3StartCall: '用件を確認して予約通話を開始',
    callTap3Choice: 'ここをタップして AI 3択回答候補から返答',
    callFinishBooking: '予約確定！タップして予約サマリー・カレンダー登録へ',
    consultPrep1Guide: '対話言語ペアを確認して「次へ進む」をタップ',
    consultPrep2Guide: '「例を入力」またはそのまま「診察を開始する」をタップ',
    consultActiveGuide: 'ここをタップして AI 3択回答候補から医師へ返答',
    consultFinishSummary: '👇 診察が終わりました！下のボタンから要約・再診カレンダーへ進めます',
  },
  'en-US': {
    headerGuideBtn: 'Guide',
    dismissLabel: 'Dismiss guide',
    hubSelectLanguage: '1. Tap your preferred language first',
    step0EnterSymptoms: 'Enter symptoms or tap "Fill Standard Example"',
    step0ProceedSearch: 'Review recommended department & proceed to clinic search',
    step1SelectTiming: 'Select preferred timing & area, then search clinics',
    step1SelectArea: 'Select "Use Current Location (GPS)" or a station chip',
    step2SelectClinic: 'Select a clinic to proceed to simulated booking (Step 3)',
    step3StartCall: 'Review opening message & start the AI reception call',
    callTap3Choice: 'Tap here to reply using AI 3-Choice Suggestions',
    callFinishBooking: 'Confirmed! Tap to review summary & add to Calendar',
    consultPrep1Guide: 'Check language pair & tap "Next" below',
    consultPrep2Guide: 'Tap "Fill Example" or start consultation right away',
    consultActiveGuide: 'Tap here to reply to the doctor using AI 3-Choice',
    consultFinishSummary: '👇 Consultation complete! Tap below for your summary & follow-up calendar',
  },
  'cmn-Hans-CN': {
    headerGuideBtn: '指引',
    dismissLabel: '关闭指引',
    hubSelectLanguage: '① 请先点击选择您的语言',
    step0EnterSymptoms: '输入症状或点击“填入普通门诊示例”',
    step0ProceedSearch: '确认推荐科室并进入医院检索',
    step1SelectTiming: '选择期望时间与地区后检索附近诊所',
    step1SelectArea: '请选择“使用当前位置（GPS）”或车站按钮',
    step2SelectClinic: '选择诊所进入模拟预约演示（Step 3）',
    step3StartCall: '确认开场说明并开始 AI 预约通话',
    callTap3Choice: '点击此处从 AI 3选回复建议中作答',
    callFinishBooking: '预约确认！点击查看预约摘要与日历登记',
    consultPrep1Guide: '确认语言配对并点击下方“下一步”',
    consultPrep2Guide: '点击“填入示例”或直接开始面对面问诊',
    consultActiveGuide: '点击此处使用 AI 3选建议向医生回复',
    consultFinishSummary: '👇 问诊已结束！点击下方按钮查看摘要与复诊日历',
  },
  'yue-Hant-HK': {
    headerGuideBtn: '指引',
    dismissLabel: '閂埋指引',
    hubSelectLanguage: '① 請先撳一下揀選你嘅語言',
    step0EnterSymptoms: '輸入症狀或撳「填入一般門診例子」',
    step0ProceedSearch: '確認建議專科並進入診所搜尋',
    step1SelectTiming: '揀選希望時間同地區後搜尋附近診所',
    step1SelectArea: '請揀選「用而家位置（GPS）」或車站掣',
    step2SelectClinic: '揀選診所進入模擬預約示範（Step 3）',
    step3StartCall: '確認開場內容並開始 AI 預約通話',
    callTap3Choice: '撳呢度由 AI 3選回答建議作答',
    callFinishBooking: '預約確認！撳掣查看摘要同日曆登記',
    consultPrep1Guide: '確認語言配對並撳下面「下一步」',
    consultPrep2Guide: '撳「填入例子」或直接開始面對面診症',
    consultActiveGuide: '撳呢度用 AI 3選建議回覆醫生',
    consultFinishSummary: '👇 診症已經完成！撳下面掣睇摘要同覆診日曆',
  },
  'ko-KR': {
    headerGuideBtn: '가이드',
    dismissLabel: '가이드 닫기',
    hubSelectLanguage: '① 먼저 사용할 언어를 탭하여 선택하세요',
    step0EnterSymptoms: '증상을 입력하거나 「일반 외래 예시 입력」을 탭하세요',
    step0ProceedSearch: '권장 진료과를 확인하고 병원 검색으로 이동하세요',
    step1SelectTiming: '희망 일시와 지역을 선택해 병원을 검색하세요',
    step1SelectArea: '「현재 위치 사용 (GPS)」 또는 역 버튼을 선택하세요',
    step2SelectClinic: '클리닉을 선택해 모의 예약 데모(Step 3)로 이동하세요',
    step3StartCall: '용건을 확인하고 AI 예약 통화를 시작하세요',
    callTap3Choice: '여기를 탭하여 AI 3지선다 답변 후보로 응답하세요',
    callFinishBooking: '예약 확정! 예약 요약 및 캘린더 등록으로 이동하세요',
    consultPrep1Guide: '언어 쌍을 확인하고 아래 「다음」을 탭하세요',
    consultPrep2Guide: '「예시 입력」 또는 바로 진료 시작을 탭하세요',
    consultActiveGuide: '여기를 탭하여 AI 3지선다 답변으로 의사에게 응답하세요',
    consultFinishSummary: '👇 진료가 끝났습니다! 아래 버튼으로 요약과 재진 캘린더를 확인하세요',
  },
  'fr-FR': {
    headerGuideBtn: 'Guide',
    dismissLabel: 'Fermer le guide',
    hubSelectLanguage: '① Touchez d’abord votre langue pour la sélectionner',
    step0EnterSymptoms: 'Saisissez vos symptômes ou touchez l’exemple courant',
    step0ProceedSearch: 'Vérifiez la spécialité et passez à la recherche',
    step1SelectTiming: 'Choisissez horaire & quartier puis cherchez une clinique',
    step1SelectArea: 'Choisissez « Utiliser ma position (GPS) » ou une gare',
    step2SelectClinic: 'Choisissez une clinique pour l’appel simulé (Step 3)',
    step3StartCall: 'Vérifiez le message et démarrez l’appel IA',
    callTap3Choice: 'Appuyez ici pour répondre via les 3 choix IA',
    callFinishBooking: 'Confirmé ! Voir le récapitulatif et Google Calendar',
    consultPrep1Guide: 'Vérifiez les langues puis appuyez sur « Suivant »',
    consultPrep2Guide: 'Appuyez sur « Exemple » ou démarrez la consultation',
    consultActiveGuide: 'Appuyez ici pour répondre au médecin via les 3 choix IA',
    consultFinishSummary: '👇 Consultation terminée ! Appuyez ci-dessous pour le résumé & le suivi',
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
      '公的プロトコル準拠の症状トリアージ・GPS病院検索・AI予約通話・180度対面通訳を一気通貫で支援します。',
    startPrimaryBtn: '次へ：AI症状トリアージへ進む',
    startSubLinksLabel: 'サブ導線',
    subSkipBookingBtn: 'トリアージをスキップして病院条件・予約へ',
    subConsultBtn: '対面診察モードを開く（180度反転UI）',
    bookingBadge: '4ステップ電話予約ウィザード',
    bookingStart: '開始',
    bookingTitle: '病院を探す・AIで予約電話する',
    bookingDesc:
      '症状・診療科・希望タイミングを整理してクリニックを選び、AI音声（審査用「模擬クリニック」対応）で安全に予約します。',
    consultBadge: '机上平置き・上部180°反転UI',
    consultOpen: '開く',
    consultTitle: '診察室で使う（対面診察・上下反転モード）',
    consultDesc:
      'スマホを診察机に平置きし、医師側の180度反転表示・リアルタイム翻訳・3択返答・診察後サマリーで対話を支援します。',
  },
  'en-US': {
    heroBadge: 'Medical Access & Consultation Bridge',
    heroTitle: 'Choose Your Language to Begin',
    heroSubtitle:
      'Seamless official symptom triage, GPS clinic search, simulated AI phone booking, and 180° consultation.',
    startPrimaryBtn: 'Next: Proceed to AI Symptom Triage',
    startSubLinksLabel: 'Shortcuts',
    subSkipBookingBtn: 'Skip Triage to Clinic Search & AI Booking',
    subConsultBtn: 'Open Face-to-Face Consult Mode (180° UI)',
    bookingBadge: 'Step-by-Step AI Booking',
    bookingStart: 'Start',
    bookingTitle: 'Find a Clinic & Book by AI Call',
    bookingDesc:
      'Organize your symptoms & preferred timing, pick a clinic (including the safe Mock Clinic sandbox), and book via AI voice.',
    consultBadge: 'Flat-on-Desk 180° Split UI',
    consultOpen: 'Open',
    consultTitle: 'Use in Exam Room (Face-to-Face 180° Mode)',
    consultDesc:
      'Place your phone flat on the desk to communicate with the doctor via 180° medical Japanese display, instant 3-choice replies & summary.',
  },
  'cmn-Hans-CN': {
    heroBadge: '医疗无障碍与多语言就诊桥梁',
    heroTitle: '选择您的语言开始就诊辅助',
    heroSubtitle: '一站式完成官方标准症状分诊、GPS找医院、AI日语模拟预约与诊室180度面对面翻译。',
    startPrimaryBtn: '下一步：进入 AI 症状分诊',
    startSubLinksLabel: '快捷入口',
    subSkipBookingBtn: '跳过分诊，直接按地区／时间找医院预约',
    subConsultBtn: '打开面对面诊疗模式（180度翻转界面）',
    bookingBadge: '4步 AI 电话预约向导',
    bookingStart: '开始',
    bookingTitle: '查找诊所・使用 AI 拨打预约电话',
    bookingDesc: '整理症状、科室与期望就诊时间，选择诊所（含安全模拟诊所），通过日语AI语音完成预约。',
    consultBadge: '桌面平放・上方180°翻转界面',
    consultOpen: '打开',
    consultTitle: '在诊室使用（面对面诊疗・上下翻转模式）',
    consultDesc: '将手机平放在诊桌上，上方180度翻转面向医生显示日语医疗表达，下方为您提供3选回复与诊后摘要。',
  },
  'yue-Hant-HK': {
    heroBadge: '醫療無障礙與多語言求診橋樑',
    heroTitle: '揀選語言開始求診支援',
    heroSubtitle: '一站式支援官方標準症狀分流、GPS搵診所、AI日語模擬預約同診症室180度面對面翻譯。',
    startPrimaryBtn: '下一步：進入 AI 症狀分流',
    startSubLinksLabel: '快捷入口',
    subSkipBookingBtn: '跳過分流，直接揀地區／時間搵診所預約',
    subConsultBtn: '打開面對面診症模式（180度反轉介面）',
    bookingBadge: '4步 AI 電話預約精靈',
    bookingStart: '開始',
    bookingTitle: '搵診所・用 AI 打電話預約',
    bookingDesc: '整理症狀、專科同希望應診時間，揀選診所（支援安全模擬診所），用日語AI語音完成預約。',
    consultBadge: '放平喺枱面・上方180°反轉介面',
    consultOpen: '打開',
    consultTitle: '喺診症室用（面對面診症・上下反轉模式）',
    consultDesc: '將手機平放喺診症枱，上方180度反轉畀醫生睇日文醫療表達，下方為你顯示廣東話翻譯同3選回答。',
  },
  'ko-KR': {
    heroBadge: '의료 접근성 · 다국어 진료 브리지',
    heroTitle: '언어를 선택해 진료를 시작하세요',
    heroSubtitle: '공식 기준 증상 트리아지, GPS 병원 검색, AI 일본어 모의 예약, 진료실 180도 대면 통역을 지원합니다.',
    startPrimaryBtn: '다음: AI 증상 트리아지로 진행',
    startSubLinksLabel: '바로가기',
    subSkipBookingBtn: '트리아지 건너뛰고 지역 · 시간 선택 후 예약',
    subConsultBtn: '대면 진료 모드 열기 (180° 반전 UI)',
    bookingBadge: '4단계 AI 전화 예약 마법사',
    bookingStart: '시작',
    bookingTitle: '병원 찾기 · AI 전화 예약하기',
    bookingDesc: '증상 · 진료과 · 희망 시간을 정리해 병원을 고르고 일본어 AI 음성(모의 클리닉 포함)으로 안전하게 예약합니다.',
    consultBadge: '책상 평면 배치 · 상단 180° 반전 UI',
    consultOpen: '열기',
    consultTitle: '진료실에서 사용 (대면 진료 · 상하 반전 모드)',
    consultDesc: '스마트폰을 진료 책상에 평평하게 놓아 의사에게 180도 회전 화면을 보여주고 3지선다 답변과 요약을 지원합니다.',
  },
  'fr-FR': {
    heroBadge: 'Passerelle d’accès médical multilingue',
    heroTitle: 'Choisissez votre langue de soin',
    heroSubtitle:
      'Passez du triage officiel et de la recherche GPS de cliniques à l’appel IA simulé et à la consultation à 180°.',
    startPrimaryBtn: 'Suivant : Passer au triage IA des symptômes',
    startSubLinksLabel: 'Accès directs',
    subSkipBookingBtn: 'Ignorer le triage vers Quartier, horaire & Réservation IA',
    subConsultBtn: 'Ouvrir le mode Consultation face-à-face (UI 180°)',
    bookingBadge: 'Assistant de réservation IA en 4 étapes',
    bookingStart: 'Démarrer',
    bookingTitle: 'Chercher une clinique & Réserver par appel IA',
    bookingDesc:
      'Organisez vos symptômes et créneaux souhaités, choisissez une clinique (avec clinique simulée sécurisée) et réservez en japonais via l’IA.',
    consultBadge: 'Interface à plat sur bureau · Rotation 180°',
    consultOpen: 'Ouvrir',
    consultTitle: 'En salle d’examen (Consultation face-à-face 180°)',
    consultDesc:
      'Posez votre téléphone à plat : le haut pivote à 180° en japonais médical pour le médecin, le bas affiche vos 3 choix et le résumé.',
  },
};

export function getSandboxUiCopy(locale: SupportedLocale): SandboxCallUiCopy {
  return SANDBOX_UI_COPY_6[locale] ?? SANDBOX_UI_COPY_6['ja-JP'];
}

const TAIWAN_SANDBOX_QUICK_PHRASES: readonly SandboxQuickPhraseItem[] = [
  { id: 'yes-please', label: '好的，麻煩您了', textJa: 'はい、お願いします', textEn: '好的，麻煩您了' },
  { id: 'wait-moment', label: '請稍等一下', textJa: '少しお待ちください', textEn: '請稍等一下' },
  {
    id: 'using-tts',
    label: '正在使用AI語音輔助通話',
    textJa: 'テキスト読み上げで通話しています',
    textEn: '正在使用AI語音輔助通話',
  },
];

export function getSandboxQuickPhrases6(
  locale: SupportedLocale,
): readonly SandboxQuickPhraseItem[] {
  return SANDBOX_QUICK_PHRASES_6[locale] ?? SANDBOX_QUICK_PHRASES_6['ja-JP'];
}

export function getSandboxQuickPhraseClinicText(
  id: string,
  clinicLocale: ClinicSpokenLocale,
): string {
  const list =
    clinicLocale === 'zh-TW'
      ? TAIWAN_SANDBOX_QUICK_PHRASES
      : (SANDBOX_QUICK_PHRASES_6[clinicLocale] ?? SANDBOX_QUICK_PHRASES_6['ja-JP']);
  return (
    list.find((item) => item.id === id)?.label ??
    SANDBOX_QUICK_PHRASES_6['ja-JP'].find((item) => item.id === id)?.label ??
    ''
  );
}

export interface DoctorPanelCopy {
  areaAria: string;
  viewBadge: string;
  playAudioBtn: string;
  emptyPlaceholder: string;
  voiceInputBtn: string;
  listeningPrefix: string;
  listeningHint: string;
  transcribingLabel: string;
  manualTypeBtn: string;
  manualInputPlaceholder: string;
  manualSendBtn: string;
}

export const DOCTOR_PANEL_COPY_6: Record<SupportedLocale, DoctorPanelCopy> = {
  'ja-JP': {
    areaAria: '医師側表示エリア（180度回転）',
    viewBadge: '医師側画面（患者からの伝達）',
    playAudioBtn: '音声で聞く',
    emptyPlaceholder: '患者が症状・返答を選ぶと、ここに日本語の医療表現が大きく表示されます。',
    voiceInputBtn: '医師用 音声入力（タップ／長押し）',
    listeningPrefix: '録音中…',
    listeningHint: '（再度タップまたは離すと変換）',
    transcribingLabel: '文字起こし中...',
    manualTypeBtn: '手入力',
    manualInputPlaceholder: '医師の発言（日本語）を入力してテスト...',
    manualSendBtn: '医師として発言',
  },
  'en-US': {
    areaAria: 'Doctor rotated display area (180°)',
    viewBadge: 'Doctor View (English)',
    playAudioBtn: 'Play Audio (EN)',
    emptyPlaceholder:
      'When the patient selects or types a message, clear medical phrasing will appear here.',
    voiceInputBtn: 'Doctor Voice Input (English)',
    listeningPrefix: 'Listening…',
    listeningHint: '(Tap or release to finish)',
    transcribingLabel: 'Transcribing...',
    manualTypeBtn: 'Type (EN)',
    manualInputPlaceholder: "Type doctor's statement in English to test...",
    manualSendBtn: 'Send as Doctor (EN)',
  },
  'cmn-Hans-CN': {
    areaAria: '医生端旋转显示区域（180度）',
    viewBadge: '医生画面（患者传达内容）',
    playAudioBtn: '播放语音',
    emptyPlaceholder: '患者选择回复或输入内容后，此处将大字显示清晰的医疗沟通表达。',
    voiceInputBtn: '医生语音输入（轻按／长按）',
    listeningPrefix: '录音中…',
    listeningHint: '（再次轻按或松开即可转换）',
    transcribingLabel: '语音识别中...',
    manualTypeBtn: '手动输入',
    manualInputPlaceholder: '请输入医生的发言内容（简体中文）进行测试...',
    manualSendBtn: '以医生身份发送',
  },
  'yue-Hant-HK': {
    areaAria: '醫生端旋轉顯示區域（180度）',
    viewBadge: '醫生畫面（患者傳達內容）',
    playAudioBtn: '播放語音',
    emptyPlaceholder: '當患者揀選回覆或輸入訊息後，呢度會大字顯示清晰嘅醫療表達。',
    voiceInputBtn: '醫生語音輸入（輕點／長按）',
    listeningPrefix: '錄音中…',
    listeningHint: '（再撳一下或放手即刻轉換）',
    transcribingLabel: '語音辨識中...',
    manualTypeBtn: '手動輸入',
    manualInputPlaceholder: '請輸入醫生發言（繁體中文・廣東話）進行測試...',
    manualSendBtn: '以醫生身份發送',
  },
  'ko-KR': {
    areaAria: '의사용 회전 표시 영역 (180도)',
    viewBadge: '의사 화면 (환자 전달 내용)',
    playAudioBtn: '음성 듣기',
    emptyPlaceholder: '환자가 답변을 선택하거나 입력하면 여기에 명확한 의료 표현이 크게 표시됩니다.',
    voiceInputBtn: '의사용 음성 입력 (탭/길게 누르기)',
    listeningPrefix: '녹음 중…',
    listeningHint: '(다시 탭하거나 떼면 변환)',
    transcribingLabel: '변환 중...',
    manualTypeBtn: '직접 입력',
    manualInputPlaceholder: '의사 발화 내용(한국어)을 입력해 테스트하세요...',
    manualSendBtn: '의사로 전송',
  },
  'fr-FR': {
    areaAria: 'Zone d’affichage médecin pivotée (180°)',
    viewBadge: 'Vue Médecin (Français)',
    playAudioBtn: 'Écouter',
    emptyPlaceholder:
      'Lorsque le patient choisit ou saisit un message, la formulation médicale apparaîtra ici.',
    voiceInputBtn: 'Dictée Médecin (Appuyer / Maintenir)',
    listeningPrefix: 'Écoute…',
    listeningHint: '(Appuyez ou relâchez pour valider)',
    transcribingLabel: 'Transcription...',
    manualTypeBtn: 'Saisir',
    manualInputPlaceholder: 'Saisir les propos du médecin en français...',
    manualSendBtn: 'Envoyer (Médecin)',
  },
};

export function getDoctorPanelCopy(locale: SupportedLocale): DoctorPanelCopy {
  return DOCTOR_PANEL_COPY_6[locale] ?? DOCTOR_PANEL_COPY_6['ja-JP'];
}

const TAIWAN_DOCTOR_PANEL_COPY: DoctorPanelCopy = {
  areaAria: '醫師端旋轉顯示區域（180度）',
  viewBadge: '醫師畫面（繁體中文・台灣華語）',
  playAudioBtn: '播放語音',
  emptyPlaceholder: '當患者選擇回覆或輸入訊息後，此處會以大字體顯示清楚的醫療說明。',
  voiceInputBtn: '醫師語音輸入（輕按／長按）',
  listeningPrefix: '錄音中…',
  listeningHint: '（再按一下或放手即完成）',
  transcribingLabel: '語音辨識中...',
  manualTypeBtn: '手動輸入',
  manualInputPlaceholder: '請輸入醫師說明（繁體中文・台灣華語）...',
  manualSendBtn: '以醫師身分發送',
};

export function getDoctorPanelCopyForClinic(locale: ClinicSpokenLocale): DoctorPanelCopy {
  if (locale === 'zh-TW') {
    return TAIWAN_DOCTOR_PANEL_COPY;
  }
  return DOCTOR_PANEL_COPY_6[locale] ?? DOCTOR_PANEL_COPY_6['ja-JP'];
}

const TAIWAN_CONSULT_QUICK_PHRASES: readonly ConsultQuickPhraseItem[] = [
  { id: 'yes', label: '是的', japaneseText: 'はい', englishText: '是的' },
  { id: 'no', label: '沒有／不是', japaneseText: 'いいえ', englishText: '沒有／不是' },
  { id: 'understood', label: '明白了', japaneseText: 'わかりました', englishText: '明白了' },
  {
    id: 'slowly',
    label: '請稍微說慢一點',
    japaneseText: '少しゆっくり話してください',
    englishText: '請稍微說慢一點',
  },
  {
    id: 'allergy',
    label: '我有藥物過敏',
    japaneseText: '薬のアレルギーがあります',
    englishText: '我有藥物過敏',
  },
];

function getConsultQuickPhrasesForClinicLocale(
  clinicLocale: ClinicSpokenLocale,
): readonly ConsultQuickPhraseItem[] {
  if (clinicLocale === 'zh-TW') {
    return TAIWAN_CONSULT_QUICK_PHRASES;
  }
  return CONSULT_QUICK_PHRASES_6[clinicLocale] ?? CONSULT_QUICK_PHRASES_6['ja-JP'];
}

export function getConsultQuickPhrases6(
  locale: SupportedLocale,
  overseasDoctorMode: boolean,
  doctorLocale?: ClinicSpokenLocale,
): readonly ConsultQuickPhraseItem[] {
  const patientItems = CONSULT_QUICK_PHRASES_6[locale] ?? CONSULT_QUICK_PHRASES_6['ja-JP'];
  const resolvedDoctorLocale: ClinicSpokenLocale =
    doctorLocale ?? (overseasDoctorMode ? (locale === 'ja-JP' ? 'en-US' : locale) : 'ja-JP');
  const doctorItems = getConsultQuickPhrasesForClinicLocale(resolvedDoctorLocale);
  const jaItems = CONSULT_QUICK_PHRASES_6['ja-JP'];

  return patientItems.map((patientItem) => {
    const matchedDoctor = doctorItems.find((item) => item.id === patientItem.id);
    const matchedJa = jaItems.find((item) => item.id === patientItem.id);
    return {
      ...patientItem,
      label: patientItem.label,
      japaneseText:
        resolvedDoctorLocale === 'ja-JP'
          ? (matchedJa?.label ?? patientItem.japaneseText)
          : patientItem.label,
      englishText:
        resolvedDoctorLocale !== 'ja-JP'
          ? (matchedDoctor?.label ?? patientItem.englishText)
          : patientItem.englishText,
    };
  });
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
  clearAllSlotsBtn: string;
  clearSlotAria: (choiceLabel: string) => string;
  weekdayTimeBandLabel: string;
  weekdayAddSlotBtn: (label: string) => string;
  weekdaySlotAddedBtn: string;
  todayTimeBandLabel: string;
  dateRollingLabel: string;
  dateRollingPrevAria: string;
  dateRollingNextAria: string;
  dateRollingAm: string;
  dateRollingPm: string;
  dateRollingAddBtn: string;
  earliestSlotLockNotice: string;
  placesSourceGoogle: string;
  placesSourceMock: string;
  areaHeading: string;
  useGpsBtn: string;
  locatingGpsBtn: string;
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
  step1SymptomsError: string;
  step1AreaError: string;
  step1WeekdayError: string;
  step1Slot1Error: string;
  step2ClinicError: string;
  step2NextBtn: string;
  searchingClinicsBtn: string;
  searchClinicsBtn: string;
  organizedSummaryBadge: string;
  recommendedPrefix: (dept: string) => string;
  safeSandboxBanner: string;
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
  selectSandboxMain: string;
  selectRegularMain: string;
  selectClinicSub: string;
  preCallNotice: string;
  partnerNameLabel: string;
  openingMsgLabel: string;
  openingMsgPlaceholder: string;
  step3PartnerError: string;
  step3IntentError: string;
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
    polishBtn: 'AIブラッシュアップ',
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
    clearAllSlotsBtn: 'すべてクリア',
    clearSlotAria: (c) => `${c}を削除`,
    weekdayTimeBandLabel: '時間帯を選択',
    weekdayAddSlotBtn: (label) => `希望枠に追加（${label}）`,
    weekdaySlotAddedBtn: '希望枠に追加済み',
    todayTimeBandLabel: '今日の時間帯を選択',
    dateRollingLabel: '日付を選んで追加',
    dateRollingPrevAria: '前の日へ',
    dateRollingNextAria: '次の日へ',
    dateRollingAm: '午前',
    dateRollingPm: '午後',
    dateRollingAddBtn: '追加',
    earliestSlotLockNotice:
      '「最短」を選択中のため、第2・第3希望はロックされています（「今日中」「曜日指定」へ切り替えるか解除すると追加できます）。',
    placesSourceGoogle: 'Google Maps 検索',
    placesSourceMock: 'デモ候補データ',
    areaHeading: '4. 希望エリア',
    useGpsBtn: '現在地を使う（GPS）',
    locatingGpsBtn: '取得中...',
    fillFieldExampleBtn: '例を入力',
    areaExampleValue: '渋谷駅周辺',
    originExampleValue: '新宿駅',
    areaPresetChips: ['新宿駅周辺', '東京駅周辺', '渋谷駅周辺'],
    areaPlaceholder: 'GPSを使わない場合は手入力（例：新宿駅周辺・東京駅）',
    originLabel: '出発地・スタート地点（空欄時は「現在地」を使用）',
    originPlaceholder: '例：新宿駅、自宅最寄り駅（空欄なら現在地から経路案内）',
    gpsUnavailableFallbackArea: '東京駅周辺（手入力エリア）',
    gpsUnavailableMsg: 'このブラウザではGPS測位が利用できないため、駅ボタンまたは手入力で希望エリアを指定してください。',
    gpsCoordLabel: (lat, lng) => `現在地周辺（北緯${lat}・東経${lng}）`,
    gpsAppliedMsg: '現在地の座標エリアを反映しました（経路案内の出発地も「現在地」を使用します）。',
    gpsDeclinedMsg: '現在地の共有がオフのため、駅ボタンを選ぶか下の入力欄に駅名・地域名を手入力してください。',
    step1SymptomsError: '主訴・具体的な要件を入力してください',
    step1AreaError: '希望エリアを入力するか、現在地・駅ボタンを選択してください',
    step1WeekdayError: '曜日指定を選択した場合は、希望する曜日を選んでください',
    step1Slot1Error: '第1希望日時を選択または入力してください',
    step2ClinicError: '受診する病院（模擬クリニックまたは候補）を選択してください',
    step2NextBtn: '次へ：選択した病院で確認へ進む (Step 3)',
    searchingClinicsBtn: '症状・診療科を整理しています...',
    searchClinicsBtn: '症状・診療科を整理して検索（Step 2へ）',
    organizedSummaryBadge: '整理された受診目安・症状サマリー',
    recommendedPrefix: (dept) => `推奨診療科: ${dept}`,
    safeSandboxBanner:
      '🔒 安全サンドボックスモード：下のどのクリニックを選んでもAI模擬受付通話のみ実行され、実在の病院へ電話発信されることはありません。',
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
    selectSandboxBtn: 'この模擬クリニックで予約を試す（Step 3 へ進む · 実際の電話発信なし）',
    selectRegularClinicBtn: 'このクリニックで模擬予約を試す（Step 3 へ進む · 実際の電話発信なし）',
    selectSandboxMain: 'この模擬クリニックで予約を試す',
    selectRegularMain: 'このクリニックで模擬予約を試す',
    selectClinicSub: 'Step 3 へ進む · 実際の電話発信なし',
    preCallNotice:
      'Step 1・2から自動生成された用件文を確認・微調整してから、AI模擬受付通話を開始できます（外部への実際の電話発信は行われません）。',
    partnerNameLabel: '相手の名前（医療機関名）',
    openingMsgLabel: '最初に伝える用件',
    openingMsgPlaceholder: '症状と希望日時候補を含む最初の用件...',
    step3PartnerError: '医療機関名を入力してください',
    step3IntentError: '最初に伝える用件を入力してください',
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
    polishBtn: 'AI Polish',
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
    clearAllSlotsBtn: 'Clear All',
    clearSlotAria: (c) => `Clear ${c}`,
    weekdayTimeBandLabel: 'Select time band',
    weekdayAddSlotBtn: (label) => `Add to Preferred Slots (${label})`,
    weekdaySlotAddedBtn: 'Added to choices',
    todayTimeBandLabel: 'Select today’s time band',
    dateRollingLabel: 'Pick a Date & Add',
    dateRollingPrevAria: 'Previous day',
    dateRollingNextAria: 'Next day',
    dateRollingAm: 'AM',
    dateRollingPm: 'PM',
    dateRollingAddBtn: 'Add',
    earliestSlotLockNotice:
      '2nd & 3rd choices are locked while "Earliest" is active (switch to Today / Weekday or clear to add more).',
    placesSourceGoogle: 'Google Maps Places',
    placesSourceMock: 'Demo Clinic Data',
    areaHeading: '4. Preferred Area',
    useGpsBtn: 'Use Current Location (GPS)',
    locatingGpsBtn: 'Locating...',
    fillFieldExampleBtn: 'Fill Example',
    areaExampleValue: 'Around Shibuya Station',
    originExampleValue: 'Shinjuku Station',
    areaPresetChips: ['Shinjuku Station', 'Tokyo Station', 'Shibuya Station'],
    areaPlaceholder: 'Or type manually: e.g., Shinjuku Station / Shibuya',
    originLabel: 'Starting Point / Origin for Directions (blank uses Current Location)',
    originPlaceholder: 'e.g., Shinjuku Station, Home Station (blank = Current Location)',
    gpsUnavailableFallbackArea: 'Near Tokyo Station (Manual Area)',
    gpsUnavailableMsg:
      'GPS is unavailable in this browser. Please select a station button or enter an area manually.',
    gpsCoordLabel: (lat, lng) => `Current Location (${lat}, ${lng})`,
    gpsAppliedMsg: 'Applied your current GPS area (directions will start from Current Location).',
    gpsDeclinedMsg:
      'Location permission was declined. Please select a station chip or enter an area manually below.',
    step1SymptomsError: 'Please enter your main symptoms or specific request.',
    step1AreaError: 'Please enter a preferred area or select GPS / a station button.',
    step1WeekdayError: 'Please select your preferred day of the week when "By Weekday" is chosen.',
    step1Slot1Error: 'Please select or enter at least your 1st preferred time slot.',
    step2ClinicError: 'Please select a clinic above to proceed to pre-call confirmation.',
    step2NextBtn: 'Next: Proceed with Selected Clinic (Step 3)',
    searchingClinicsBtn: 'Organizing & Finding Clinics...',
    searchClinicsBtn: 'Analyze Symptoms & Find Clinics (Step 2)',
    organizedSummaryBadge: 'Organized Triage Summary',
    recommendedPrefix: (dept) => `Recommended: ${dept}`,
    safeSandboxBanner:
      '🔒 Safe Sandbox Mode: Selecting any clinic below runs an AI simulated reception call — no real phone call is placed to the clinic.',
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
    selectSandboxBtn: 'Select This Mock Clinic (Proceed to Step 3 · No real phone call)',
    selectRegularClinicBtn: 'Test Simulated Call for This Clinic (Proceed to Step 3 · No real phone call)',
    selectSandboxMain: 'Select This Mock Clinic',
    selectRegularMain: 'Test Simulated Call for This Clinic',
    selectClinicSub: 'Proceed to Step 3 · No real phone call',
    preCallNotice:
      'Review the auto-generated opening message below before starting the in-browser AI reception call (no external phone call is placed).',
    partnerNameLabel: 'Clinic / Recipient Name',
    openingMsgLabel: 'Opening Message',
    openingMsgPlaceholder: 'Your symptoms and preferred appointment times...',
    step3PartnerError: 'Please enter the clinic name.',
    step3IntentError: 'Please enter your opening message.',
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
    polishBtn: 'AI润色',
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
    clearAllSlotsBtn: '全部清除',
    clearSlotAria: (c) => `清除${c}`,
    weekdayTimeBandLabel: '选择时间段',
    weekdayAddSlotBtn: (label) => `添加至志愿时段（${label}）`,
    weekdaySlotAddedBtn: '已加入志愿',
    todayTimeBandLabel: '选择今日时间段',
    dateRollingLabel: '按日期选择并添加',
    dateRollingPrevAria: '前一天',
    dateRollingNextAria: '后一天',
    dateRollingAm: '上午',
    dateRollingPm: '下午',
    dateRollingAddBtn: '添加',
    earliestSlotLockNotice:
      '已选择“最快”时段，第2、第3志愿已锁定（切换至“今天之内”/“指定星期”或清除后可继续添加）。',
    placesSourceGoogle: 'Google Maps 检索',
    placesSourceMock: '演示诊所数据',
    areaHeading: '4. 希望就诊地区',
    useGpsBtn: '使用当前位置（GPS）',
    locatingGpsBtn: '定位中...',
    fillFieldExampleBtn: '填入示例',
    areaExampleValue: '涩谷站周边',
    originExampleValue: '新宿站',
    areaPresetChips: ['新宿站周边', '东京站周边', '涩谷站周边'],
    areaPlaceholder: '不使用GPS时可手动输入（例：新宿站周边・东京站）',
    originLabel: '路线导航出发地（留空默认使用“当前位置”）',
    originPlaceholder: '例如：新宿站、住所最近车站（留空则从当前位置导航）',
    gpsUnavailableFallbackArea: '东京站周边（手动输入区域）',
    gpsUnavailableMsg: '当前浏览器无法使用GPS定位，请选择车站按钮或手动输入地区名。',
    gpsCoordLabel: (lat, lng) => `当前位置周边（北纬${lat}・东经${lng}）`,
    gpsAppliedMsg: '已填入当前GPS坐标区域（路线导航出发地也将使用“当前位置”）。',
    gpsDeclinedMsg: '未开启位置权限，请选择车站按钮或在下方输入框手动填写地区名。',
    step1SymptomsError: '请输入主要症状与具体就诊需求',
    step1AreaError: '请输入希望就诊地区，或选择当前位置／车站按钮',
    step1WeekdayError: '选择“指定星期”时，请选择希望就诊的星期',
    step1Slot1Error: '请选择或输入第1志愿就诊时间',
    step2ClinicError: '请先选择一家要体验预约的诊所（模拟诊所或候选诊所）',
    step2NextBtn: '下一步：前往确认发送内容 (Step 3)',
    searchingClinicsBtn: '正在整理症状并检索附近医院...',
    searchClinicsBtn: '按此条件检索附近诊所（下一步）',
    organizedSummaryBadge: '已整理的就诊参考与症状摘要',
    recommendedPrefix: (dept) => `推荐科室: ${dept}`,
    safeSandboxBanner:
      '🔒 安全沙盒模式：选择下方任意诊所均仅运行AI模拟前台通话，不会向真实医院拨打电话。',
    pinnedSandboxBadge: '评审验证专用置顶（防误拨・支持AI日语前台）',
    sandboxName: '[评审验证专用] EchoBridge Care 模拟诊所',
    sandboxDepts: ['综合内科', '耳鼻咽喉科', '皮肤科', '小儿科'],
    sandboxAddress: '东京都千代田区丸之内1-9-1 医疗中心3F（模拟・距东京站步行3分钟）',
    sandboxHours: '周一至周六 9:00〜18:00（AI模拟前台24小时开放）',
    sandboxFeatures: ['支持AI语音与文字预约', '无外部真实拨号（安全沙盒）', '多语言与发声障碍支持'],
    sandboxDistance: '安全测试沙盒（不会拨打真实医院电话）',
    sandboxReason: '无需拨打真实医院电话，即可完整体验日语AI语音预约、Google地图导航与日历登记全流程。',
    selectSandboxBtn: '选择此模拟诊所体验预约（前往 Step 3 · 无真实电话拨号）',
    selectRegularClinicBtn: '用此诊所测试模拟预约通话（前往 Step 3 · 无真实电话拨号）',
    selectSandboxMain: '选择此模拟诊所体验预约',
    selectRegularMain: '用此诊所测试模拟预约通话',
    selectClinicSub: '前往 Step 3 · 无真实电话拨号',
    preCallNotice: '请确认下方自动生成的开场说明，确认无误后即可开始 AI 日语前台预约通话（不会向外拨打真实电话）。',
    partnerNameLabel: '联系医院名称',
    openingMsgLabel: '开场传达内容',
    openingMsgPlaceholder: '包含症状与期望就诊时间的开场说明...',
    step3PartnerError: '请输入联系医院名称',
    step3IntentError: '请输入开场传达内容',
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
    polishBtn: 'AI潤飾',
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
    clearAllSlotsBtn: '全部清除',
    clearSlotAria: (c) => `清除${c}`,
    weekdayTimeBandLabel: '揀選時段',
    weekdayAddSlotBtn: (label) => `加入希望時段（${label}）`,
    weekdaySlotAddedBtn: '已加入選擇',
    todayTimeBandLabel: '揀選今日時段',
    dateRollingLabel: '揀日期並加入',
    dateRollingPrevAria: '前一日',
    dateRollingNextAria: '下一日',
    dateRollingAm: '朝早',
    dateRollingPm: '下晝',
    dateRollingAddBtn: '加入',
    earliestSlotLockNotice:
      '揀選「最快」時段期間，第2及第3選擇會暫時鎖定（轉去「今日之內」／「指定星期」或清除後即可再加）。',
    placesSourceGoogle: 'Google Maps 搜尋',
    placesSourceMock: '示範診所資料',
    areaHeading: '4. 希望地區',
    useGpsBtn: '用而家位置（GPS）',
    locatingGpsBtn: '定位緊...',
    fillFieldExampleBtn: '填入例子',
    areaExampleValue: '澀谷站附近',
    originExampleValue: '新宿站',
    areaPresetChips: ['新宿站附近', '東京站附近', '澀谷站附近'],
    areaPlaceholder: '唔用GPS可以自己打字（例：新宿站附近・東京站）',
    originLabel: '路線導航出發地點（留空會用「而家位置」）',
    originPlaceholder: '例如：新宿站、酒店附近車站（留空由而家位置導航）',
    gpsUnavailableFallbackArea: '東京站附近（手動輸入地區）',
    gpsUnavailableMsg: '呢個瀏覽器用唔到GPS定位，請揀選車站掣或者手動輸入地區名。',
    gpsCoordLabel: (lat, lng) => `而家位置附近（北緯${lat}・東經${lng}）`,
    gpsAppliedMsg: '已反映而家嘅GPS座標地區（路線導航出發地亦會用「而家位置」）。',
    gpsDeclinedMsg: '未開啟位置權限，請揀選車站掣或者喺下面輸入框手動輸入地區名。',
    step1SymptomsError: '請輸入主要症狀同具體求診要求',
    step1AreaError: '請輸入希望地區，或揀選而家位置／車站掣',
    step1WeekdayError: '揀選「指定星期」時，請揀埋希望應診嘅星期',
    step1Slot1Error: '請揀選或輸入第1選擇應診時間',
    step2ClinicError: '請先揀選一間想體驗預約嘅診所（模擬診所或候選診所）',
    step2NextBtn: '下一步：前往確認講法 (Step 3)',
    searchingClinicsBtn: '緊係整理緊症狀同搜尋附近診所...',
    searchClinicsBtn: '用呢個條件搜尋附近診所（下一步）',
    organizedSummaryBadge: '已整理嘅求診參考同症狀摘要',
    recommendedPrefix: (dept) => `建議專科: ${dept}`,
    safeSandboxBanner:
      '🔒 安全沙盒模式：揀選下面任何一間診所都只會進行AI模擬接待通話，唔會打出電話去真實診所。',
    pinnedSandboxBadge: '評審驗證專用置頂（防誤撥・支援AI日語接待處）',
    sandboxName: '[評審驗證專用] EchoBridge Care 模擬診所',
    sandboxDepts: ['綜合內科', '耳鼻喉科', '皮膚科', '兒科'],
    sandboxAddress: '東京都千代田區丸之內1-9-1 醫療大樓3F（模擬・東京站行3分鐘）',
    sandboxHours: '星期一至六 9:00〜18:00（AI模擬接待處24小時開放）',
    sandboxFeatures: ['支援AI語音同文字預約', '無外部真實撥號（安全沙盒）', '多語言同發聲困難支援'],
    sandboxDistance: '安全測試沙盒（唔會打出真實診所電話）',
    sandboxReason: '唔使打電話畀真實診所，都可以安全體驗日語AI語音預約、Google Maps路線同日曆登記全過程。',
    selectSandboxBtn: '揀選呢間模擬診所體驗預約（前往 Step 3 · 無真實電話打出）',
    selectRegularClinicBtn: '用呢間診所測試模擬預約通話（前往 Step 3 · 無真實電話打出）',
    selectSandboxMain: '揀選呢間模擬診所體驗預約',
    selectRegularMain: '用呢間診所測試模擬預約通話',
    selectClinicSub: '前往 Step 3 · 無真實電話打出',
    preCallNotice: '請確認下面自動產生嘅開場內容，確認後即可開始 AI 日語接待處預約通話（唔會對外打出真實電話）。',
    partnerNameLabel: '診所／醫療機構名稱',
    openingMsgLabel: '一開頭要講嘅內容',
    openingMsgPlaceholder: '包含症狀同希望應診時間嘅開場內容...',
    step3PartnerError: '請輸入診所／醫療機構名稱',
    step3IntentError: '請輸入一開頭要講嘅內容',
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
    polishBtn: 'AI 다듬기',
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
    clearAllSlotsBtn: '모두 지우기',
    clearSlotAria: (c) => `${c} 삭제`,
    weekdayTimeBandLabel: '시간대 선택',
    weekdayAddSlotBtn: (label) => `희망 시간대에 추가 (${label})`,
    weekdaySlotAddedBtn: '희망 목록에 추가됨',
    todayTimeBandLabel: '오늘 시간대 선택',
    dateRollingLabel: '날짜 선택 후 추가',
    dateRollingPrevAria: '이전 날짜',
    dateRollingNextAria: '다음 날짜',
    dateRollingAm: '오전',
    dateRollingPm: '오후',
    dateRollingAddBtn: '추가',
    earliestSlotLockNotice:
      '「최단 시간」 선택 중에는 2 · 3순위가 잠깁니다 (「오늘 중」·「요일 지정」으로 전환하거나 지우면 입력할 수 있습니다).',
    placesSourceGoogle: 'Google Maps 검색',
    placesSourceMock: '데모 병원 데이터',
    areaHeading: '4. 희망 지역',
    useGpsBtn: '현재 위치 사용 (GPS)',
    locatingGpsBtn: '위치 확인 중...',
    fillFieldExampleBtn: '예시 입력',
    areaExampleValue: '시부야역 주변',
    originExampleValue: '신주쿠역',
    areaPresetChips: ['신주쿠역 주변', '도쿄역 주변', '시부야역 주변'],
    areaPlaceholder: 'GPS를 쓰지 않을 경우 직접 입력 (예: 신주쿠역 주변 · 도쿄역)',
    originLabel: '길찾기 출발지 (비워두면 「현재 위치」 사용)',
    originPlaceholder: '예: 신주쿠역, 숙소 근처 역 (비워두면 현재 위치에서 안내)',
    gpsUnavailableFallbackArea: '도쿄역 주변 (직접 입력 지역)',
    gpsUnavailableMsg: '이 브라우저에서는 GPS 측위를 사용할 수 없습니다. 역 버튼을 선택하거나 직접 입력해 주세요.',
    gpsCoordLabel: (lat, lng) => `현재 위치 주변 (북위 ${lat} · 동경 ${lng})`,
    gpsAppliedMsg: '현재 GPS 좌표 지역을 반영했습니다 (길찾기 출발지도 「현재 위치」로 설정됩니다).',
    gpsDeclinedMsg: '위치 권한이 꺼져 있습니다. 역 버튼을 선택하거나 아래 입력란에 직접 입력해 주세요.',
    step1SymptomsError: '주요 증상 및 요청 사항을 입력해 주세요',
    step1AreaError: '희망 지역을 입력하거나 현재 위치 · 역 버튼을 선택해 주세요',
    step1WeekdayError: '요일 지정을 선택한 경우 희망 요일을 선택해 주세요',
    step1Slot1Error: '1순위 희망 진료 일시를 선택하거나 입력해 주세요',
    step2ClinicError: '예약 체험할 병원(모의 클리닉 또는 후보)을 먼저 선택해 주세요',
    step2NextBtn: '다음: 선택한 병원으로 최종 확인 (Step 3)',
    searchingClinicsBtn: '증상 · 진료과 정리 및 주변 병원 검색 중...',
    searchClinicsBtn: '이 조건으로 주변 병원 검색하기 (다음)',
    organizedSummaryBadge: '정리된 수진 안내 · 증상 요약',
    recommendedPrefix: (dept) => `권장 진료과: ${dept}`,
    safeSandboxBanner:
      '🔒 안전 샌드박스 모드: 아래 어느 병원을 선택해도 AI 모의 접수 통화만 실행되며 실제 병원으로 전화가 발신되지 않습니다.',
    pinnedSandboxBadge: '심사 · 검증용 상단 고정 (오발신 방지 · AI 접수 지원)',
    sandboxName: '[심사 · 검증용] EchoBridge Care 모의 클리닉',
    sandboxDepts: ['종합내과', '이비인후과', '피부과', '소아과'],
    sandboxAddress: '도쿄도 지요다구 마루노우치 1-9-1 메디컬몰 3F (모의 · 도쿄역 도보 3분)',
    sandboxHours: '월~토 9:00~18:00 (AI 모의 접수는 24시간 대응)',
    sandboxFeatures: ['AI 음성 · 텍스트 예약 지원', '실제 전화 발신 없음 (안전 테스트)', '다국어 · 발화 장애 지원'],
    sandboxDistance: '안전 테스트 전용 클리닉 (실제 병원 발신 없음)',
    sandboxReason: '실제 병원에 전화를 걸지 않고 일본어 AI 접수 통화, 길찾기, Google 캘린더 등록까지 끝까지 안전하게 검증할 수 있습니다.',
    selectSandboxBtn: '이 모의 클리닉으로 예약 체험 (Step 3으로 이동 · 실제 전화 발신 없음)',
    selectRegularClinicBtn: '이 클리닉으로 모의 예약 통화 체험 (Step 3으로 이동 · 실제 전화 발신 없음)',
    selectSandboxMain: '이 모의 클리닉으로 예약 체험',
    selectRegularMain: '이 클리닉으로 모의 예약 통화 체험',
    selectClinicSub: 'Step 3으로 이동 · 실제 전화 발신 없음',
    preCallNotice: '자동 생성된 첫 인사말을 확인 · 수정한 뒤 AI 모의 접수 통화를 시작할 수 있습니다 (외부 실제 전화 발신 없음).',
    partnerNameLabel: '병원 / 의료기관 이름',
    openingMsgLabel: '처음 전달할 용건',
    openingMsgPlaceholder: '증상과 희망 진료 일시를 포함한 첫 용건...',
    step3PartnerError: '병원 / 의료기관 이름을 입력해 주세요',
    step3IntentError: '처음 전달할 용건을 입력해 주세요',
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
    polishBtn: 'Polir IA',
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
    clearAllSlotsBtn: 'Tout effacer',
    clearSlotAria: (c) => `Effacer ${c}`,
    weekdayTimeBandLabel: 'Choisir un créneau',
    weekdayAddSlotBtn: (label) => `Ajouter aux créneaux (${label})`,
    weekdaySlotAddedBtn: 'Ajouté aux choix',
    todayTimeBandLabel: 'Choisir un créneau aujourd’hui',
    dateRollingLabel: 'Choisir une date et ajouter',
    dateRollingPrevAria: 'Jour précédent',
    dateRollingNextAria: 'Jour suivant',
    dateRollingAm: 'Matin',
    dateRollingPm: 'Après-midi',
    dateRollingAddBtn: 'Ajouter',
    earliestSlotLockNotice:
      'Les 2e et 3e choix sont verrouillés tant que « Au plus tôt » est actif (passez à Aujourd’hui / Par jour ou effacez pour ajouter).',
    placesSourceGoogle: 'Recherche Google Maps',
    placesSourceMock: 'Données cliniques démo',
    areaHeading: '4. Quartier souhaité',
    useGpsBtn: 'Utiliser ma position (GPS)',
    locatingGpsBtn: 'Localisation...',
    fillFieldExampleBtn: 'Exemple',
    areaExampleValue: 'Gare de Shibuya',
    originExampleValue: 'Gare de Shinjuku',
    areaPresetChips: ['Gare de Shinjuku', 'Gare de Tokyo', 'Gare de Shibuya'],
    areaPlaceholder: 'Ou saisissez manuellement : ex. Gare de Shinjuku / Shibuya',
    originLabel: 'Point de départ pour l’itinéraire (vide = Position actuelle)',
    originPlaceholder: 'ex. Gare de Shinjuku, Hôtel (vide = Position actuelle)',
    gpsUnavailableFallbackArea: 'Près de la gare de Tokyo (saisie manuelle)',
    gpsUnavailableMsg:
      'Le GPS n’est pas disponible sur ce navigateur. Choisissez une gare ou saisissez un quartier manuellement.',
    gpsCoordLabel: (lat, lng) => `Position actuelle (${lat}, ${lng})`,
    gpsAppliedMsg: 'Zone GPS actuelle appliquée (l’itinéraire partira de votre position actuelle).',
    gpsDeclinedMsg:
      'Accès à la position refusé. Veuillez choisir un bouton de gare ou saisir un quartier ci-dessous.',
    step1SymptomsError: 'Veuillez saisir vos symptômes ou votre demande précise.',
    step1AreaError: 'Veuillez saisir un quartier ou choisir le GPS / un bouton de gare.',
    step1WeekdayError: 'Veuillez choisir un jour de la semaine lorsque « Par jour » est sélectionné.',
    step1Slot1Error: 'Veuillez choisir ou saisir au moins votre 1er créneau souhaité.',
    step2ClinicError: 'Veuillez sélectionner une clinique ci-dessus avant de continuer.',
    step2NextBtn: 'Suivant : Continuer avec la clinique choisie (Étape 3)',
    searchingClinicsBtn: 'Analyse et recherche des cliniques...',
    searchClinicsBtn: 'Rechercher les cliniques avec ces critères (Suivant)',
    organizedSummaryBadge: 'Résumé structuré de l’orientation',
    recommendedPrefix: (dept) => `Spécialité recommandée : ${dept}`,
    safeSandboxBanner:
      '🔒 Mode bac à sable sécurisé : choisir une clinique ci-dessous lance un appel IA simulé — aucun appel réel n’est passé à la clinique.',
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
    selectSandboxBtn: 'Choisir cette clinique simulée (Passer à l’étape 3 · Aucun appel réel)',
    selectRegularClinicBtn: 'Tester l’appel simulé pour cette clinique (Passer à l’étape 3 · Aucun appel réel)',
    selectSandboxMain: 'Choisir cette clinique simulée',
    selectRegularMain: 'Tester l’appel simulé pour cette clinique',
    selectClinicSub: 'Passer à l’étape 3 · Aucun appel réel',
    preCallNotice:
      'Vérifiez le message d’ouverture généré ci-dessous avant de lancer l’appel IA simulé (aucun appel téléphonique externe n’est passé).',
    partnerNameLabel: 'Nom de la clinique / destinataire',
    openingMsgLabel: 'Message d’ouverture',
    openingMsgPlaceholder: 'Vos symptômes et créneaux de rendez-vous souhaités...',
    step3PartnerError: 'Veuillez saisir le nom de la clinique.',
    step3IntentError: 'Veuillez saisir votre message d’ouverture.',
    intentPolishEmptyTitle: 'Saisissez un message avant d’utiliser Polir IA',
    jpGreetingPreviewLabel: 'Message prononcé en japonais à la connexion de l’appel',
    readingVoiceLabel: 'Voix de lecture',
    startCallBtn: 'Démarrer l’appel IA avec la clinique',
  },
};

export function getWizardUiCopy(locale: SupportedLocale): WizardUiCopy {
  return WIZARD_UI_COPY_6[locale] ?? WIZARD_UI_COPY_6['ja-JP'];
}

export interface SharedUiCopy {
  requiredBadge: string;
  optionalBadge: string;
  clearInputBtn: string;
  headerResetTopBtn: string;
  // DemoDataNotice
  demoUserTitle: string;
  demoUserBody: string;
  // LocalStorageBadge
  localCompactLabel: string;
  localCompactTitle: string;
  localFullTitle: string;
  localFullBody: string;
  // CareAiModeBadge
  aiChecking: string;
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
  missingRequiredToast: (fields: readonly string[]) => string;
  requiredFieldNames: {
    symptoms: string;
    area: string;
    preferredSlot1: string;
    weekday: string;
    clinic: string;
    partnerName: string;
    openingMessage: string;
  };
}

export const SHARED_UI_COPY_6: Record<SupportedLocale, SharedUiCopy> = {
  'ja-JP': {
    requiredBadge: '必須',
    optionalBadge: '任意',
    clearInputBtn: '入力をクリア',
    headerResetTopBtn: 'リセット（トップへ）',
    demoUserTitle: '実在の個人情報は入力しないでください',
    demoUserBody:
      'これはデモ版です。氏名・病名・保険証の番号などは使わず、架空の内容でお試しください。入力した文と相手の声は、文字起こし・返答の作成・読み上げのためにGoogle Cloud（Speech-to-Text、Gemini、Text-to-Speech）で処理されます。',
    localCompactLabel: '端末ローカル安全保存',
    localCompactTitle:
      '医療対話ログはクラウドに永続保存せず、このブラウザの localStorage のみに保存します',
    localFullTitle: '端末ローカル安全保存（クラウド非保存）',
    localFullBody:
      'センシティブな医療対話ログ・要約はサーバーに永続保存せず、お使いのブラウザ（localStorage）のみに保存します。',
    aiChecking: 'AI接続確認中...',
    aiGeminiActive: 'Gemini AI 接続済',
    aiLocalDemo: 'ローカルデモ応答（APIキー不要）',
    phrasesSetupTitle: 'よく使う文の登録',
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
    phrasesConfirmEditBtn: '直した文を確定して保存',
    phrasesConfirmAddBtn: '登録文を確定してリストに追加',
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
    calAiNotice: () =>
      'Geminiが通話内容から読み取った下書きです。「AIの読み取り」と付いた項目はAIが入れた値です。正しいか確かめてから追加してください。',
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
    missingRequiredToast: (fields) => `未入力の必須項目があります：${fields.join('、')}`,
    requiredFieldNames: {
      symptoms: '症状・具体的な要件',
      area: '希望エリア',
      preferredSlot1: '第1希望日時',
      weekday: '希望する曜日',
      clinic: '受診する病院',
      partnerName: '医療機関名',
      openingMessage: '最初に伝える用件',
    },
  },
  'en-US': {
    requiredBadge: 'Required',
    optionalBadge: 'Optional',
    clearInputBtn: 'Clear input',
    headerResetTopBtn: 'Reset (Top)',
    demoUserTitle: 'Do not enter real personal information',
    demoUserBody:
      'This is a demo environment. Please use fictional names, symptoms, and insurance details. Your text and speech are processed via Google Cloud (Speech-to-Text, Gemini, Text-to-Speech) for transcription, translation, and voice synthesis.',
    localCompactLabel: 'Saved Locally Only',
    localCompactTitle:
      'Sensitive medical logs are never stored in the cloud — saved only in this browser (localStorage)',
    localFullTitle: 'Saved Locally Only (Never Stored in Cloud)',
    localFullBody:
      'Sensitive consultation transcripts and summaries are saved strictly in your browser (localStorage), never on external servers.',
    aiChecking: 'Checking AI status...',
    aiGeminiActive: 'Gemini AI Connected',
    aiLocalDemo: 'Local Demo Mode (No API Key)',
    phrasesSetupTitle: 'Saved Quick Phrases',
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
    phrasesConfirmEditBtn: 'Confirm & Save Edited Phrase',
    phrasesConfirmAddBtn: 'Confirm & Save Phrase to List',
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
    calAiNotice: () =>
      'Draft extracted by Gemini AI. Fields marked "AI Extracted" were pre-filled from the call — please review before adding to your calendar.',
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
    missingRequiredToast: (fields) => `Please complete required field(s): ${fields.join(', ')}`,
    requiredFieldNames: {
      symptoms: 'Symptoms / Request',
      area: 'Preferred Area',
      preferredSlot1: '1st Preferred Time Slot',
      weekday: 'Preferred Weekday',
      clinic: 'Clinic Selection',
      partnerName: 'Clinic Name',
      openingMessage: 'Opening Message',
    },
  },
  'cmn-Hans-CN': {
    requiredBadge: '必填',
    optionalBadge: '选填',
    clearInputBtn: '清空输入',
    headerResetTopBtn: '重置（回首页）',
    demoUserTitle: '请勿输入真实的个人隐私信息',
    demoUserBody:
      '当前为演示验证环境，请勿填写您的真实姓名、病历号或医保卡号码，请使用虚拟信息体验。您输入的文字与语音将通过 Google Cloud（Speech-to-Text、Gemini、Text-to-Speech）进行实时翻译与语音合成处理。',
    localCompactLabel: '仅本机安全保存',
    localCompactTitle: '医疗对话记录绝不上传云端长期存储，仅保存在当前浏览器的 localStorage 中',
    localFullTitle: '仅保存在本设备（不上传云端存储）',
    localFullBody: '敏感的就诊对话与摘要仅保存在您当前浏览器的本地存储（localStorage）中，绝不在外部服务器留存。',
    aiChecking: '正在确认AI连接...',
    aiGeminiActive: 'Gemini AI 已连接',
    aiLocalDemo: '本地演示模式（免API密钥）',
    phrasesSetupTitle: '常用语预设',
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
    phrasesConfirmEditBtn: '确认并保存修改',
    phrasesConfirmAddBtn: '确认添加至常用语列表',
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
    calAiNotice: () => '由 Gemini AI 从通话内容自动提取。标有“AI提取”的字段请核对无误后再添加至日历。',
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
    missingRequiredToast: (fields) => `请填写以下必填项目：${fields.join('、')}`,
    requiredFieldNames: {
      symptoms: '症状描述',
      area: '希望地区',
      preferredSlot1: '第1志愿时间',
      weekday: '希望就诊星期',
      clinic: '就诊诊所',
      partnerName: '医院名称',
      openingMessage: '开场传达内容',
    },
  },
  'yue-Hant-HK': {
    requiredBadge: '必填',
    optionalBadge: '選填',
    clearInputBtn: '清除輸入',
    headerResetTopBtn: '重設（回首頁）',
    demoUserTitle: '請勿輸入真實個人私隱資料',
    demoUserBody:
      '呢個係示範驗證環境，請唔好輸入真實姓名、病歷號或保險證號碼，請用虛擬資料測試。你輸入嘅文字同語音會經由 Google Cloud（Speech-to-Text、Gemini、Text-to-Speech）作即時翻譯同語音合成。',
    localCompactLabel: '只儲存喺本機',
    localCompactTitle: '醫療對話紀錄唔會上傳雲端，只會儲存喺呢個瀏覽器嘅 localStorage',
    localFullTitle: '只儲存喺本機（唔會上傳雲端）',
    localFullBody: '敏感嘅診症對話同摘要只會儲存喺你部裝置嘅瀏覽器（localStorage），絕唔會留喺外部伺服器。',
    aiChecking: '正在確認AI連線...',
    aiGeminiActive: 'Gemini AI 已連接',
    aiLocalDemo: '本地示範模式（免API密鑰）',
    phrasesSetupTitle: '常用句設定',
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
    phrasesConfirmEditBtn: '確認並儲存修改',
    phrasesConfirmAddBtn: '確認加入常用句清單',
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
    calAiNotice: () => '由 Gemini AI 喺通話內容自動讀取。標有「AI讀取」嘅項目請核對清楚先加入日曆。',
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
    missingRequiredToast: (fields) => `仲有以下必填項目未填：${fields.join('、')}`,
    requiredFieldNames: {
      symptoms: '症狀描述',
      area: '希望地區',
      preferredSlot1: '第1選擇時間',
      weekday: '希望應診星期',
      clinic: '想預約嘅診所',
      partnerName: '診所名稱',
      openingMessage: '開場講法',
    },
  },
  'ko-KR': {
    requiredBadge: '필수',
    optionalBadge: '선택',
    clearInputBtn: '입력 지우기',
    headerResetTopBtn: '초기화 (처음으로)',
    demoUserTitle: '실제 개인정보는 입력하지 마세요',
    demoUserBody:
      '이 화면은 데모 환경입니다. 실제 성명, 보험증 번호 등은 입력하지 마시고 가상의 내용으로 테스트해 주세요. 입력한 텍스트와 음성은 실시간 번역 및 음성 합성을 위해 Google Cloud(Speech-to-Text, Gemini, Text-to-Speech)에서 처리됩니다.',
    localCompactLabel: '기기 로컬 안전 저장',
    localCompactTitle: '민감한 의료 대화 기록은 클라우드에 저장하지 않고 이 브라우저(localStorage)에만 저장합니다',
    localFullTitle: '기기 로컬 전용 저장 (클라우드 미저장)',
    localFullBody: '민감한 진료 대화 기록과 요약은 외부 서버에 저장되지 않으며, 현재 브라우저(localStorage)에만 안전하게 보관됩니다.',
    aiChecking: 'AI 연결 확인 중...',
    aiGeminiActive: 'Gemini AI 연결됨',
    aiLocalDemo: '로컬 데모 모드 (API 키 불필요)',
    phrasesSetupTitle: '자주 쓰는 문구 등록',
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
    phrasesConfirmEditBtn: '수정한 문구 확정 및 저장',
    phrasesConfirmAddBtn: '문구 확정 및 목록에 추가',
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
    calAiNotice: () => 'Gemini AI가 통화 내용에서 추출한 초안입니다. 캘린더에 추가하기 전에 일시를 확인해 주세요.',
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
    missingRequiredToast: (fields) => `입력되지 않은 필수 항목이 있습니다: ${fields.join(', ')}`,
    requiredFieldNames: {
      symptoms: '증상 설명',
      area: '희망 지역',
      preferredSlot1: '1순위 희망 일시',
      weekday: '희망 요일',
      clinic: '병원 선택',
      partnerName: '병원 이름',
      openingMessage: '첫 인사말',
    },
  },
  'fr-FR': {
    requiredBadge: 'Obligatoire',
    optionalBadge: 'Facultatif',
    clearInputBtn: 'Effacer la saisie',
    headerResetTopBtn: 'Réinitialiser (Accueil)',
    demoUserTitle: 'Ne saisissez aucune donnée personnelle réelle',
    demoUserBody:
      'Ceci est un environnement de démonstration. Veuillez utiliser des noms, symptômes et numéros d’assurance fictifs. Vos textes et paroles sont traités via Google Cloud (Speech-to-Text, Gemini, Text-to-Speech) pour la transcription, la traduction et la synthèse vocale.',
    localCompactLabel: 'Sauvegarde locale uniquement',
    localCompactTitle:
      'Les journaux médicaux sensibles ne sont jamais stockés dans le cloud — uniquement dans ce navigateur (localStorage)',
    localFullTitle: 'Sauvegarde locale uniquement (Aucun stockage cloud)',
    localFullBody:
      'Les transcriptions et résumés médicaux sont enregistrés exclusivement dans votre navigateur (localStorage), jamais sur des serveurs externes.',
    aiChecking: 'Vérification IA...',
    aiGeminiActive: 'Gemini AI connecté',
    aiLocalDemo: 'Mode démo local (Sans clé API)',
    phrasesSetupTitle: 'Phrases rapides enregistrées',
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
    phrasesConfirmEditBtn: 'Confirmer & Enregistrer la modification',
    phrasesConfirmAddBtn: 'Confirmer & Ajouter à la liste',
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
    calAiNotice: () =>
      'Brouillon extrait par Gemini AI. Vérifiez les champs marqués « Extrait par IA » avant l’ajout à votre agenda.',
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
    missingRequiredToast: (fields) => `Champ(s) obligatoire(s) manquant(s) : ${fields.join(', ')}`,
    requiredFieldNames: {
      symptoms: 'Symptômes',
      area: 'Quartier souhaité',
      preferredSlot1: '1er créneau souhaité',
      weekday: 'Jour souhaité',
      clinic: 'Choix de clinique',
      partnerName: 'Nom de la clinique',
      openingMessage: 'Message d’ouverture',
    },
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
  heroBadge: string;
  heroTitle: string;
  heroDesc: string;
  patientAreaAria: string;
  patientTimelineAria: string;
  langPairHeading: string;
  langPairDesc: (flag: string, nativeName: string) => string;
  domesticPairTitle: (flag: string, nativeName: string) => string;
  domesticPairDesc: (nativeName: string) => string;
  overseasPairTitle: (nativeName: string) => string;
  overseasPairDesc: (nativeName: string) => string;
  overseasHeroDesc: (nativeName: string) => string;
  overseasAutoDetectedDesc: (flag: string, clinicName: string, nativeName: string) => string;
  overseasSameLangTitle: (flag: string, nativeName: string) => string;
  overseasSameLangDesc: string;
  overseasForeignTitle: (patientNative: string, doctorNative: string) => string;
  overseasForeignDesc: (doctorNative: string) => string;
  overseasDoctorShownPrefix: (shortBadge: string) => string;
  overseasFreeInputPlaceholder: (patientNative: string, doctorBadge: string) => string;
  overseasShowToDoctorBtn: (doctorBadge: string) => string;
  overseasDoctorSpeakerLabel: (nativeName: string) => string;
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
  consultCompleteTitle: string;
  consultCompleteHint: string;
  consultCompleteProceedBtn: string;
  timelineEmptyHint: string;
  doctorBoxHeader: string;
  replayBtn: string;
  youPatientLabel: string;
  shownToDoctorPrefix: string;
  doctorRespondingStatus: string;
  speakingTtsStatus: string;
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
    heroBadge: '対面診察サポート',
    heroTitle: '対面診察モード',
    heroDesc:
      'スマホを診察机に平置きし、上部1/3を医師向けに上下反転表示、下部2/3をあなた向けに正立表示して双方向対話を支援します。',
    patientAreaAria: '患者側操作エリア（正立表示）',
    patientTimelineAria: '診察の会話タイムライン',
    langPairHeading: '1. 対話言語ペア（選択言語に自動連動）',
    langPairDesc: () =>
      '国内受診の音声・筆談モードです。外国語との通訳や海外受診モードを使う場合は、上部ヘッダーから言語（EN / 简 / 粵 / 한 / FR）を選択してください。',
    domesticPairTitle: (flag, nativeName) => `${flag} 患者: ${nativeName} ⇄ 医師: 日本語`,
    domesticPairDesc: () => '国内受診モード（発話・聴覚サポート・筆談・AI医療表現への整形）',
    overseasPairTitle: (nativeName) => `✈️ 患者: 日本語 ⇄ 医師: ${nativeName}`,
    overseasPairDesc: (nativeName) =>
      `海外滞在中の日本人患者が現地（${nativeName}）クリニックを受診するモード`,
    overseasHeroDesc: (nativeName) =>
      `海外（${nativeName}圏）クリニック対応：上部1/3に現地語の医療表現を医師向け180度反転表示し、下部2/3に患者向け表示と3択回答を正立表示します。`,
    overseasAutoDetectedDesc: (flag, clinicName, nativeName) =>
      `${flag} ${clinicName} の所在地に基づき、医師側の言語を ${nativeName} に自動設定しました。`,
    overseasSameLangTitle: (flag, nativeName) => `${flag} ${nativeName}（現地同一言語モード）`,
    overseasSameLangDesc:
      '患者と医療機関が同じ言語のため、重複翻訳を表示せず1言語でスムーズに対話します。',
    overseasForeignTitle: (patientNative, doctorNative) =>
      `✈️ 患者: ${patientNative} ⇄ 医師: ${doctorNative}`,
    overseasForeignDesc: (doctorNative) =>
      `海外医療機関の現地語（${doctorNative}）で音声・テキストをやり取りします。`,
    overseasDoctorShownPrefix: (shortBadge) => `医師表示 (${shortBadge}):`,
    overseasFreeInputPlaceholder: (patientNative, doctorBadge) =>
      `${patientNative}で入力（「AI整形」で編集、「${doctorBadge}で伝える」で送信）`,
    overseasShowToDoctorBtn: (doctorBadge) => `${doctorBadge}で伝える`,
    overseasDoctorSpeakerLabel: (nativeName) => `医師（${nativeName}）`,
    carryOverHeading: '2. 📋 予約済みの診察記録から引き継ぐ（任意・予約なしでも可）',
    bookedPrefix: '予約日時:',
    deleteSavedBookingAria: 'この予約記録を削除',
    loadedBookingBtn: '予約情報を読み込みました（下の「次へ進む」へ）',
    loadBookingBtn: '1タップでこの予約情報（病院名・症状）を読み込む',
    walkInTitle: '2. 予約なしでそのまま新規開始できます',
    walkInDesc: '飛び込み受診や再診時も、次のステップで症状メモを確認してすぐ開始できます。',
    setupNextBtn: '次へ進む（症状メモ・登録文の確認へ）',
    savedSummariesHeading: (n) => `この端末に保存された診察要約（${n}件）`,
    deleteSavedConsultAria: 'この記録を端末から削除',
    handoffAppliedBanner: '予約記録を引き継ぎ済み（下で自由に追記・編集できます）',
    memoCardHeading: '診察前の症状・アレルギーメモ',
    memoCardDesc: '空のままでもすぐ診察を開始できます。審査時は「例を入力」が便利です。',
    symptomsLabel: '最初に医師へ見せる主訴メモ',
    polishEmptyTitle: 'メモを入力するとAIブラッシュアップが使えます',
    polishingLabel: '整形中...',
    polishBtn: 'AIブラッシュアップ',
    fillExampleBtn: '例を入力',
    symptomsPlaceholder: '例：昨日の夜から喉の痛みがあり、今朝は38.0度の熱がありました',
    allergyLabel: 'アレルギー・服用中のお薬メモ',
    allergyPlaceholder: '例：薬・食物アレルギーなし。現在服用中の薬はありません。',
    allergySampleText: '',
    allergyNotePrefix: '服用中の薬・アレルギー：',
    clinicNameLabel: '受診先の医療機関名（再診カレンダー登録用）',
    startConsultBtn: '診察を開始する（机上平置きUIへ）',
    nextQuestionDemoBtn: '次の質問(デモ用)',
    endAndSummarizeBtn: '診察終了・要約へ',
    consultCompleteTitle: '診察が完了しました',
    consultCompleteHint:
      '「診察完了・要約＆再診カレンダーへ進む」を押すと、診察要約・処方メモと次回再診のGoogleカレンダー登録画面へ進みます。',
    consultCompleteProceedBtn: '診察完了・要約＆再診カレンダーへ進む',
    timelineEmptyHint: '上の「次の質問(デモ用)」を押すと問診が進みます。',
    doctorBoxHeader: '🩺 医師からの質問・説明（患者用・翻訳表示）',
    replayBtn: '読み上げ',
    youPatientLabel: '🙋 あなた（患者）',
    shownToDoctorPrefix: '医師表示:',
    doctorRespondingStatus: '医師が応答中...',
    speakingTtsStatus: '音声を読み上げ中…',
    preparingSuggestionsBtn: 'AI3択回答候補を生成中...',
    closeSuggestionsBtn: (n) => `AI3択回答候補を閉じる（${n}件）`,
    openSuggestionsBtn: (n) => `AI3択回答候補を開く（${n}件）`,
    sentNextHintBtn: '返答送信済み（上の「次の質問(デモ用)」へ）',
    preparingSuggestionsBody: '文脈から3択回答を生成しています...',
    sentNextBody:
      '返答を医師側画面に表示しました。中央バーの「次の質問(デモ用)」を押すと次の質問へ進みます。',
    quickPhrasesLabel: '即答フレーズ（ワンタップ伝達）：',
    savedPhrasesBtn: (n) => `登録文（${n}件）`,
    noSavedPhrasesHint: '登録済みの文はありません（準備 Step 2で登録できます）。',
    freeInputAria: '医師に伝える内容',
    freeInputPlaceholder: '症状や質問を入力（「AI整形」で編集、「医師へ伝える」で送信）',
    voiceStopLabel: '停止',
    voiceStartLabel: '音声入力',
    voiceStopAria: '音声入力を停止',
    voiceStartAria: '患者の音声入力',
    activePolishBtn: 'AI整形',
    showToDoctorBtn: '医師へ伝える',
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
    followUpManualExpandBtn: '必要に応じて次回の受診予定を手動で登録する',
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
    heroBadge: 'Face-to-Face Consultation',
    heroTitle: 'Face-to-Face Consultation',
    heroDesc:
      'Place your phone flat on the desk: top 1/3 rotates 180° for the doctor, bottom 2/3 stays upright for you.',
    patientAreaAria: 'Patient upright control area',
    patientTimelineAria: 'Consultation conversation timeline',
    langPairHeading: '1. Consultation Language Pair (Patient ⇄ Doctor)',
    langPairDesc: (flag, nativeName) =>
      `Linked to ${flag} ${nativeName} in the header — switch between visiting a clinic in Japan or a Japanese patient visiting a ${nativeName} clinic.`,
    domesticPairTitle: (flag, nativeName) => `${flag} Patient: ${nativeName} ⇄ Doctor: Japanese`,
    domesticPairDesc: (nativeName) =>
      `Domestic Clinic in Japan — Bidirectional ${nativeName} ⇄ Japanese medical interpretation`,
    overseasPairTitle: (nativeName) => `✈️ Patient: Japanese ⇄ Doctor: ${nativeName}`,
    overseasPairDesc: (nativeName) =>
      `Mode for a Japanese-speaking patient visiting a local (${nativeName}) clinic abroad`,
    overseasHeroDesc: (nativeName) =>
      `Overseas (${nativeName}) Clinic Mode: top 1/3 rotates 180° in ${nativeName} for the doctor; bottom 2/3 stays upright for the patient with 3-choice replies.`,
    overseasAutoDetectedDesc: (flag, clinicName, nativeName) =>
      `${flag} Doctor language was automatically set to ${nativeName} based on ${clinicName}'s location.`,
    overseasSameLangTitle: (flag, nativeName) => `${flag} ${nativeName} (Same-Language Mode)`,
    overseasSameLangDesc:
      'Patient and clinic share the same language, so messages display cleanly without duplicate translation.',
    overseasForeignTitle: (patientNative, doctorNative) =>
      `✈️ Patient: ${patientNative} ⇄ Doctor: ${doctorNative}`,
    overseasForeignDesc: (doctorNative) =>
      `Communicate by voice and text using the local clinic language (${doctorNative}).`,
    overseasDoctorShownPrefix: (shortBadge) => `Shown to Doctor (${shortBadge}):`,
    overseasFreeInputPlaceholder: (patientNative, doctorBadge) =>
      `Type in ${patientNative} — edit with AI Polish, then tap "Send (${doctorBadge})"`,
    overseasShowToDoctorBtn: (doctorBadge) => `Send (${doctorBadge})`,
    overseasDoctorSpeakerLabel: (nativeName) => `Doctor (${nativeName})`,
    carryOverHeading: '2. 📋 Carry Over from Saved Appointment (Optional)',
    bookedPrefix: 'Booked:',
    deleteSavedBookingAria: 'Delete saved booking record',
    loadedBookingBtn: 'Loaded — Tap "Next" Below',
    loadBookingBtn: 'Load This Booking in 1 Tap',
    walkInTitle: '2. Walk-in / No Prior Booking Needed',
    walkInDesc: 'Proceed to Step 2 to enter a symptom memo or start immediately.',
    setupNextBtn: 'Next: Symptoms & Saved Phrases (Step 2/2)',
    savedSummariesHeading: (n) => `Saved Consultation Summaries (${n})`,
    deleteSavedConsultAria: 'Delete this record from device',
    handoffAppliedBanner: 'Booking info carried over (you can edit or add allergies below).',
    memoCardHeading: 'Pre-Consultation Symptom & Allergy Memo',
    memoCardDesc: 'Optional — you can also leave fields blank and start right away.',
    symptomsLabel: 'Today’s Symptoms / Notes',
    polishEmptyTitle: 'Enter your symptoms first to polish with AI',
    polishingLabel: 'Polishing...',
    polishBtn: 'AI Polish',
    fillExampleBtn: 'Fill Example',
    symptomsPlaceholder: 'e.g., Sore throat and 38.0°C fever since last night',
    allergyLabel: 'Allergies & Current Medications',
    allergyPlaceholder: 'e.g., No drug allergies. Not taking any medications.',
    allergySampleText: '',
    allergyNotePrefix: 'Current medications & allergies: ',
    clinicNameLabel: 'Clinic Name (for follow-up calendar)',
    startConsultBtn: 'Start Consultation (Flat-on-Desk 180° UI)',
    nextQuestionDemoBtn: 'Next Question (Demo)',
    endAndSummarizeBtn: 'End & Summarize',
    consultCompleteTitle: 'Consultation complete',
    consultCompleteHint:
      'Tap below to finish the consultation and open your visit summary, prescriptions, and follow-up calendar.',
    consultCompleteProceedBtn: 'Consultation Complete — Proceed to Summary & Follow-up Calendar',
    timelineEmptyHint: 'Tap "Next Question (Demo)" above to start the doctor consultation.',
    doctorBoxHeader: "🩺 Doctor's Question (Translated for Patient)",
    replayBtn: 'Replay',
    youPatientLabel: '🙋 You (Patient)',
    shownToDoctorPrefix: 'Shown to Doctor:',
    doctorRespondingStatus: 'Doctor is responding...',
    speakingTtsStatus: 'Speaking audio…',
    preparingSuggestionsBtn: 'Preparing AI 3-Choice Replies...',
    closeSuggestionsBtn: (n) => `Close AI 3-Choice Replies (${n})`,
    openSuggestionsBtn: (n) => `Open AI 3-Choice Replies (${n})`,
    sentNextHintBtn: 'Sent — Tap "Next Question (Demo)" above',
    preparingSuggestionsBody: 'Preparing 3 context-aware replies...',
    sentNextBody:
      'Sent to Doctor View. Tap "Next Question (Demo)" above for the next question.',
    quickPhrasesLabel: 'Quick Phrases (1-Tap):',
    savedPhrasesBtn: (n) => `Saved Phrases (${n})`,
    noSavedPhrasesHint: 'No saved phrases yet. You can add them in Prep Step 2.',
    freeInputAria: 'Message for the doctor',
    freeInputPlaceholder: 'Type or speak your message — edit after AI Polish, then Send to Doctor',
    voiceStopLabel: 'Stop',
    voiceStartLabel: 'Voice',
    voiceStopAria: 'Stop voice input',
    voiceStartAria: 'Voice input',
    activePolishBtn: 'AI Polish',
    showToDoctorBtn: 'Send to Doctor',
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
    followUpManualExpandBtn: 'Manually Add a Next Visit to Calendar',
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
    heroBadge: '面对面诊疗辅助',
    heroTitle: '面对面诊疗模式（180度翻转界面）',
    heroDesc: '将手机平放在诊桌上：上方1/3旋转180度以日语面向医生，下方2/3正向面向您显示中文翻译与3选回复。',
    patientAreaAria: '患者端操作区域（正向显示）',
    patientTimelineAria: '问诊对话时间轴',
    langPairHeading: '1. 问诊语言配对（与顶部语言同步）',
    langPairDesc: (flag, nativeName) =>
      `已与顶部选择的语言（${flag} ${nativeName}）联动，可切换日本国内就诊或海外诊所模式。`,
    domesticPairTitle: (flag, nativeName) => `${flag} 患者：${nativeName} ⇄ 医生：日语`,
    domesticPairDesc: () => '日本国内就诊模式 — 中文 ⇄ 日语双向医疗翻译',
    overseasPairTitle: (nativeName) => `✈️ 患者：日语 ⇄ 医生：${nativeName}`,
    overseasPairDesc: (nativeName) =>
      `在海外停留的日语患者前往当地（${nativeName}）诊所就诊的模式`,
    overseasHeroDesc: (nativeName) =>
      `海外（${nativeName}地区）诊所模式：上方1/3翻转180度以${nativeName}面向医生，下方2/3正向面向患者显示翻译与3选回复。`,
    overseasAutoDetectedDesc: (flag, clinicName, nativeName) =>
      `${flag} 已根据「${clinicName}」的所在地，自动将医生侧语言设置为 ${nativeName}。`,
    overseasSameLangTitle: (flag, nativeName) => `${flag} ${nativeName}（当地同语种模式）`,
    overseasSameLangDesc: '患者与医院使用同一种语言，无需重复翻译，单语流畅沟通。',
    overseasForeignTitle: (patientNative, doctorNative) =>
      `✈️ 患者：${patientNative} ⇄ 医生：${doctorNative}`,
    overseasForeignDesc: (doctorNative) => `使用海外医院的当地语言（${doctorNative}）进行语音与文字沟通。`,
    overseasDoctorShownPrefix: (shortBadge) => `医生端展示 (${shortBadge})：`,
    overseasFreeInputPlaceholder: (patientNative, doctorBadge) =>
      `用${patientNative}输入（“AI润色”后点击“${doctorBadge}发送”）`,
    overseasShowToDoctorBtn: (doctorBadge) => `${doctorBadge}发送`,
    overseasDoctorSpeakerLabel: (nativeName) => `医生（${nativeName}）`,
    carryOverHeading: '2. 📋 从已保存的预约记录自动载入（选填）',
    bookedPrefix: '预约时间:',
    deleteSavedBookingAria: '删除此条预约记录',
    loadedBookingBtn: '已载入预约信息 — 请点击下方“下一步”',
    loadBookingBtn: '一键载入此预约信息（医院名与症状）',
    walkInTitle: '2. 无预约也可直接开始',
    walkInDesc: '直接前往医院初诊或复诊时，点击下一步即可填写症状备注并开始问诊。',
    setupNextBtn: '下一步：填写症状备注与常用语（2/2）',
    savedSummariesHeading: (n) => `保存在本设备的问诊摘要（${n}条）`,
    deleteSavedConsultAria: '删除本条问诊记录',
    handoffAppliedBanner: '已自动载入预约信息（可在下方自由补充过敏史等）',
    memoCardHeading: '问诊前症状与过敏史备注',
    memoCardDesc: '留空也可立即开始问诊；评审测试时可点击“填入示例”。',
    symptomsLabel: '开场展示给医生的主诉备注',
    polishEmptyTitle: '请先输入内容后再使用 AI 润色',
    polishingLabel: '润色中...',
    polishBtn: 'AI润色',
    fillExampleBtn: '填入示例',
    symptomsPlaceholder: '例如：昨晚开始嗓子疼，今早发烧38.0度',
    allergyLabel: '药物过敏与当前用药备注',
    allergyPlaceholder: '例如：无药物及食物过敏，目前未服用其他药物。',
    allergySampleText: '',
    allergyNotePrefix: '目前用药及过敏情况：',
    clinicNameLabel: '就诊医院名称（用于复诊日历登记）',
    startConsultBtn: '开始面对面问诊（进入桌面平放180°界面）',
    nextQuestionDemoBtn: '下一句医生提问(演示)',
    endAndSummarizeBtn: '结束问诊・生成摘要',
    consultCompleteTitle: '本次问诊已完成',
    consultCompleteHint:
      '点击下方按钮即可结束本次问诊，查看诊疗摘要、处方说明并登记复诊日历。',
    consultCompleteProceedBtn: '问诊完成 — 前往诊疗摘要与复诊日历',
    timelineEmptyHint: '点击上方“下一句医生提问(演示)”推进模拟问诊。',
    doctorBoxHeader: '🩺 医生的提问与说明（中文翻译）',
    replayBtn: '重播日语',
    youPatientLabel: '🙋 您（患者）',
    shownToDoctorPrefix: '医生端显示:',
    doctorRespondingStatus: '医生正在回复...',
    speakingTtsStatus: '正在朗读语音…',
    preparingSuggestionsBtn: '正在生成 AI 3选回复建议...',
    closeSuggestionsBtn: (n) => `收起 AI 3选回复建议（${n}项）`,
    openSuggestionsBtn: (n) => `展开 AI 3选回复建议（${n}项）`,
    sentNextHintBtn: '已发送 — 点击上方“下一句医生提问(演示)”继续',
    preparingSuggestionsBody: '正在根据上下文生成3项回复建议...',
    sentNextBody: '已在上方医生屏幕显示日语。点击“下一句医生提问(演示)”继续下一轮。',
    quickPhrasesLabel: '快捷短语（一键发送）：',
    savedPhrasesBtn: (n) => `常用语（${n}条）`,
    noSavedPhrasesHint: '暂无已保存常用语（可在准备第2步中添加）。',
    freeInputAria: '向医生传达的内容',
    freeInputPlaceholder: '输入中文症状或问题 — AI润色后点击“发送给医生”',
    voiceStopLabel: '停止',
    voiceStartLabel: '语音',
    voiceStopAria: '停止语音输入',
    voiceStartAria: '开始语音输入',
    activePolishBtn: 'AI润色',
    showToDoctorBtn: '发送给医生',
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
    followUpManualExpandBtn: '手动添加下次复诊日历日程',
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
    heroBadge: '面對面診症輔助',
    heroTitle: '面對面診症模式（180度反轉介面）',
    heroDesc: '將手機平放喺診症枱：上方1/3反轉180度用日文畀醫生睇，下方2/3正向畀你睇廣東話翻譯同3選回答。',
    patientAreaAria: '患者端操作區域（正向顯示）',
    patientTimelineAria: '診症對話紀錄',
    langPairHeading: '1. 診症語言配對（與頂部語言同步）',
    langPairDesc: (flag, nativeName) =>
      `已同頂部揀選嘅語言（${flag} ${nativeName}）連動，可切換日本本地求診或海外診所模式。`,
    domesticPairTitle: (flag, nativeName) => `${flag} 患者：${nativeName} ⇄ 醫生：日文`,
    domesticPairDesc: () => '日本本地求診模式 — 廣東話 ⇄ 日語雙向醫療翻譯',
    overseasPairTitle: (nativeName) => `✈️ 患者：日文 ⇄ 醫生：${nativeName}`,
    overseasPairDesc: (nativeName) =>
      `身處海外嘅日語患者去當地（${nativeName}）診所睇醫生嘅模式`,
    overseasHeroDesc: (nativeName) =>
      `海外（${nativeName}地區）診所模式：上方1/3反轉180度用${nativeName}畀醫生睇，下方2/3正向畀患者睇翻譯同3選回答。`,
    overseasAutoDetectedDesc: (flag, clinicName, nativeName) =>
      `${flag} 已根據「${clinicName}」嘅所在地，自動將醫生端語言設定為 ${nativeName}。`,
    overseasSameLangTitle: (flag, nativeName) => `${flag} ${nativeName}（當地同語言模式）`,
    overseasSameLangDesc: '患者同診所使用同一種語言，無需重複翻譯，單語流暢溝通。',
    overseasForeignTitle: (patientNative, doctorNative) =>
      `✈️ 患者：${patientNative} ⇄ 醫生：${doctorNative}`,
    overseasForeignDesc: (doctorNative) => `以海外診所當地語言（${doctorNative}）進行語音同文字溝通。`,
    overseasDoctorShownPrefix: (shortBadge) => `醫生端顯示 (${shortBadge})：`,
    overseasFreeInputPlaceholder: (patientNative, doctorBadge) =>
      `用${patientNative}輸入（「AI潤飾」後撳「${doctorBadge}傳送」）`,
    overseasShowToDoctorBtn: (doctorBadge) => `${doctorBadge}傳送`,
    overseasDoctorSpeakerLabel: (nativeName) => `醫生（${nativeName}）`,
    carryOverHeading: '2. 📋 由已儲存嘅預約紀錄自動帶入（可選填）',
    bookedPrefix: '預約時間:',
    deleteSavedBookingAria: '刪除呢條預約紀錄',
    loadedBookingBtn: '已載入預約資料 — 請撳下面「下一步」',
    loadBookingBtn: '一撳載入呢條預約資料（診所名同症狀）',
    walkInTitle: '2. 無預約都可以直接開始',
    walkInDesc: '即場求診或覆診時，撳下一步即可填寫症狀備註並即刻開始。',
    setupNextBtn: '下一步：確認症狀備註同常用句（2/2）',
    savedSummariesHeading: (n) => `儲存喺呢部機嘅診症摘要（${n}宗）`,
    deleteSavedConsultAria: '刪除呢條診症紀錄',
    handoffAppliedBanner: '已自動帶入預約資料（可喺下面自由補充藥物敏感等）',
    memoCardHeading: '診症前症狀同藥物敏感備註',
    memoCardDesc: '留空都可以即刻開始；測試時撳「填入例子」最方便。',
    symptomsLabel: '一開頭畀醫生睇嘅症狀備註',
    polishEmptyTitle: '請先輸入內容再用 AI 潤飾',
    polishingLabel: '潤飾緊...',
    polishBtn: 'AI潤飾',
    fillExampleBtn: '填入例子',
    symptomsPlaceholder: '例如：尋晚開始喉嚨痛，今朝發燒38.0度',
    allergyLabel: '藥物敏感同食緊嘅藥備註',
    allergyPlaceholder: '例如：無藥物同食物敏感，而家無食緊其他藥。',
    allergySampleText: '',
    allergyNotePrefix: '現時用藥及過敏情況：',
    clinicNameLabel: '求診診所名稱（覆診日曆登記用）',
    startConsultBtn: '開始面對面診症（進入平放枱面180°介面）',
    nextQuestionDemoBtn: '下一句醫生提問(示範)',
    endAndSummarizeBtn: '完成診症・產生摘要',
    consultCompleteTitle: '今次診症已完成',
    consultCompleteHint:
      '撳下面掣即可完成診症，查看診症摘要、處方說明同登記覆診日曆。',
    consultCompleteProceedBtn: '診症完成 — 前往診症摘要及覆診日曆',
    timelineEmptyHint: '撳上面「下一句醫生提問(示範)」推進模擬問診。',
    doctorBoxHeader: '🩺 醫生嘅提問同解釋（廣東話翻譯）',
    replayBtn: '重播日文',
    youPatientLabel: '🙋 你（病人）',
    shownToDoctorPrefix: '醫生端顯示:',
    doctorRespondingStatus: '醫生緊係回覆中...',
    speakingTtsStatus: '正在朗讀語音…',
    preparingSuggestionsBtn: '正在產生 AI 3選回答建議...',
    closeSuggestionsBtn: (n) => `收埋 AI 3選回答建議（${n}項）`,
    openSuggestionsBtn: (n) => `打開 AI 3選回答建議（${n}項）`,
    sentNextHintBtn: '已傳送 — 請撳上面「下一句醫生提問(示範)」',
    preparingSuggestionsBody: '正根據對話內容產生3個回答選項...',
    sentNextBody: '已喺上方醫生畫面顯示日文。撳「下一句醫生提問(示範)」繼續。',
    quickPhrasesLabel: '快捷短句（一撳傳達）：',
    savedPhrasesBtn: (n) => `常用句（${n}句）`,
    noSavedPhrasesHint: '暫時未有常用句（可喺準備第2步新增）。',
    freeInputAria: '同醫生講嘅內容',
    freeInputPlaceholder: '輸入廣東話症狀或問題 — AI潤飾後撳「傳送給醫生」',
    voiceStopLabel: '停止',
    voiceStartLabel: '語音',
    voiceStopAria: '停止語音輸入',
    voiceStartAria: '開始語音輸入',
    activePolishBtn: 'AI潤飾',
    showToDoctorBtn: '傳送給醫生',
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
    followUpManualExpandBtn: '手動新增下次覆診行程到日曆',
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
    heroBadge: '대면 진료 지원',
    heroTitle: '대면 진료 모드 (180도 상하 반전 UI)',
    heroDesc: '스마트폰을 진료 책상에 평평하게 놓으면 상단 1/3은 의사용으로 180도 회전 표시되고, 하단 2/3은 환자용 한국어로 표시됩니다.',
    patientAreaAria: '환자 측 조작 영역 (정방향 표시)',
    patientTimelineAria: '진료 대화 타임라인',
    langPairHeading: '1. 진료 대화 언어 쌍 (선택 언어 자동 연동)',
    langPairDesc: (flag, nativeName) =>
      `상단 헤더의 ${flag} ${nativeName} 설정과 연동되어 일본 국내 병원 진료 또는 해외 병원 모드를 전환할 수 있습니다.`,
    domesticPairTitle: (flag, nativeName) => `${flag} 환자: ${nativeName} ⇄ 의사: 일본어`,
    domesticPairDesc: () => '일본 국내 병원 진료 — 한국어 ⇄ 일본어 양방향 의료 통역',
    overseasPairTitle: (nativeName) => `✈️ 환자: 일본어 ⇄ 의사: ${nativeName}`,
    overseasPairDesc: (nativeName) =>
      `해외 체류 중인 일본어 환자가 현지(${nativeName}) 클리닉을 방문하는 모드`,
    overseasHeroDesc: (nativeName) =>
      `해외(${nativeName}권) 클리닉 대응: 상단 1/3에 현지어(${nativeName}) 의료 표현을 의사용 180도 반전 표시하고, 하단 2/3에 환자용 번역과 3지선다 답변을 표시합니다.`,
    overseasAutoDetectedDesc: (flag, clinicName, nativeName) =>
      `${flag} 「${clinicName}」의 위치에 따라 의사 측 언어를 ${nativeName}(으)로 자동 설정했습니다.`,
    overseasSameLangTitle: (flag, nativeName) => `${flag} ${nativeName} (현지 동일 언어 모드)`,
    overseasSameLangDesc: '환자와 의료기관이 같은 언어를 사용하므로 중복 번역 없이 단일 언어로 원활히 대화합니다.',
    overseasForeignTitle: (patientNative, doctorNative) =>
      `✈️ 환자: ${patientNative} ⇄ 의사: ${doctorNative}`,
    overseasForeignDesc: (doctorNative) => `해외 의료기관의 현지어(${doctorNative})로 음성 및 텍스트를 주고받습니다.`,
    overseasDoctorShownPrefix: (shortBadge) => `의사 화면 (${shortBadge}):`,
    overseasFreeInputPlaceholder: (patientNative, doctorBadge) =>
      `${patientNative}(으)로 입력 (「AI 다듬기」 후 「${doctorBadge} 전달」)`,
    overseasShowToDoctorBtn: (doctorBadge) => `${doctorBadge} 전달`,
    overseasDoctorSpeakerLabel: (nativeName) => `의사 (${nativeName})`,
    carryOverHeading: '2. 📋 저장된 예약 기록에서 불러오기 (선택)',
    bookedPrefix: '예약 일시:',
    deleteSavedBookingAria: '저장된 예약 기록 삭제',
    loadedBookingBtn: '예약 정보를 불러왔습니다 — 아래 「다음」 클릭',
    loadBookingBtn: '원탭으로 이 예약 정보(병원명 · 증상) 불러오기',
    walkInTitle: '2. 사전 예약 없이 바로 시작 가능',
    walkInDesc: '당일 방문이나 재진 시에도 다음 단계에서 증상 메모를 확인하고 바로 시작할 수 있습니다.',
    setupNextBtn: '다음: 증상 메모 및 자주 쓰는 문구 확인 (2/2)',
    savedSummariesHeading: (n) => `이 기기에 저장된 진료 요약 (${n}건)`,
    deleteSavedConsultAria: '이 진료 기록 삭제',
    handoffAppliedBanner: '예약 정보가 연동되었습니다 (아래에서 알레르기 등을 추가 편집 가능)',
    memoCardHeading: '진료 전 증상 · 알레르기 메모',
    memoCardDesc: '비워둔 채로 바로 시작할 수도 있습니다. 검증 시 「예시 입력」이 편리합니다.',
    symptomsLabel: '처음 의사에게 보여줄 주요 증상 메모',
    polishEmptyTitle: '내용을 입력하면 AI 다듬기를 사용할 수 있습니다',
    polishingLabel: '다듬는 중...',
    polishBtn: 'AI 다듬기',
    fillExampleBtn: '예시 입력',
    symptomsPlaceholder: '예: 어젯밤부터 목이 아프고 오늘 아침 38.0도 열이 났습니다',
    allergyLabel: '알레르기 및 복용 중인 약 메모',
    allergyPlaceholder: '예: 약물·음식 알레르기 없음. 현재 복용 중인 약 없음.',
    allergySampleText: '',
    allergyNotePrefix: '복용 중인 약 및 알레르기: ',
    clinicNameLabel: '방문 병원 이름 (재진 캘린더 등록용)',
    startConsultBtn: '대면 진료 시작하기 (책상 평면 180° UI)',
    nextQuestionDemoBtn: '다음 질문(데모용)',
    endAndSummarizeBtn: '진료 종료 · 요약 보기',
    consultCompleteTitle: '진료가 완료되었습니다',
    consultCompleteHint:
      '아래 버튼을 누르면 진료를 마치고 진료 요약·처방 안내 및 재진 캘린더 등록 화면으로 이동합니다.',
    consultCompleteProceedBtn: '진료 완료 — 요약 및 재진 캘린더로 이동',
    timelineEmptyHint: '상단의 「다음 질문(데모용)」 버튼을 누르면 문진이 진행됩니다.',
    doctorBoxHeader: '🩺 의사의 질문 · 설명 (환자용 한국어 번역)',
    replayBtn: '다시 듣기',
    youPatientLabel: '🙋 나 (환자)',
    shownToDoctorPrefix: '의사 화면 표시:',
    doctorRespondingStatus: '의사가 응답 중입니다...',
    speakingTtsStatus: '음성을 읽는 중…',
    preparingSuggestionsBtn: 'AI 3지선다 답변 후보 생성 중...',
    closeSuggestionsBtn: (n) => `AI 3지선다 답변 후보 닫기 (${n}개)`,
    openSuggestionsBtn: (n) => `AI 3지선다 답변 후보 열기 (${n}개)`,
    sentNextHintBtn: '전송 완료 — 상단 「다음 질문(데모용)」 클릭',
    preparingSuggestionsBody: '대화 맥락에 맞는 3가지 답변 후보를 준비 중입니다...',
    sentNextBody: '의사 화면에 일본어로 표시했습니다. 「다음 질문(데모용)」을 눌러 이어가세요.',
    quickPhrasesLabel: '빠른 답변 문구 (원탭 전달):',
    savedPhrasesBtn: (n) => `저장 문구 (${n}개)`,
    noSavedPhrasesHint: '저장된 문구가 없습니다 (준비 Step 2에서 추가 가능).',
    freeInputAria: '의사에게 전달할 내용',
    freeInputPlaceholder: '한국어로 증상이나 질문 입력 — AI 다듬기 후 의사에게 전달',
    voiceStopLabel: '중지',
    voiceStartLabel: '음성',
    voiceStopAria: '음성 입력 중지',
    voiceStartAria: '음성 입력 시작',
    activePolishBtn: 'AI 다듬기',
    showToDoctorBtn: '의사에게 전달',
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
    followUpManualExpandBtn: '다음 진료 일정을 수동으로 캘린더에 추가하기',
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
    heroBadge: 'Consultation face-à-face',
    heroTitle: 'Consultation face-à-face (UI 180°)',
    heroDesc:
      'Posez votre téléphone à plat sur le bureau : le tiers supérieur pivote à 180° en japonais pour le médecin, le bas reste orienté vers vous en français.',
    patientAreaAria: 'Zone patient (affichage à l’endroit)',
    patientTimelineAria: 'Fil de discussion de la consultation',
    langPairHeading: '1. Couple de langues (Patient ⇄ Médecin)',
    langPairDesc: (flag, nativeName) =>
      `Synchronisé avec ${flag} ${nativeName} dans l’en-tête — choisissez entre une clinique au Japon ou un patient japonais à l’étranger.`,
    domesticPairTitle: (flag, nativeName) => `${flag} Patient : ${nativeName} ⇄ Médecin : Japonais`,
    domesticPairDesc: () => 'Clinique au Japon — Interprétation médicale bidirectionnelle Français ⇄ Japonais',
    overseasPairTitle: (nativeName) => `✈️ Patient : Japonais ⇄ Médecin : ${nativeName}`,
    overseasPairDesc: (nativeName) =>
      `Mode pour un patient japonais consultant dans une clinique locale (${nativeName}) à l’étranger`,
    overseasHeroDesc: (nativeName) =>
      `Mode clinique à l’étranger (${nativeName}) : le tiers supérieur pivote à 180° en ${nativeName} pour le médecin, le bas reste orienté pour le patient avec 3 choix de réponse.`,
    overseasAutoDetectedDesc: (flag, clinicName, nativeName) =>
      `${flag} Langue du médecin réglée automatiquement sur ${nativeName} selon la localisation de ${clinicName}.`,
    overseasSameLangTitle: (flag, nativeName) => `${flag} ${nativeName} (Mode même langue locale)`,
    overseasSameLangDesc:
      'Le patient et la clinique parlent la même langue : affichage direct sans traduction redondante.',
    overseasForeignTitle: (patientNative, doctorNative) =>
      `✈️ Patient : ${patientNative} ⇄ Médecin : ${doctorNative}`,
    overseasForeignDesc: (doctorNative) =>
      `Échangez par voix et texte dans la langue locale de la clinique (${doctorNative}).`,
    overseasDoctorShownPrefix: (shortBadge) => `Affiché au médecin (${shortBadge}) :`,
    overseasFreeInputPlaceholder: (patientNative, doctorBadge) =>
      `Saisir en ${patientNative} — Polir IA puis « Envoyer (${doctorBadge}) »`,
    overseasShowToDoctorBtn: (doctorBadge) => `Envoyer (${doctorBadge})`,
    overseasDoctorSpeakerLabel: (nativeName) => `Médecin (${nativeName})`,
    carryOverHeading: '2. 📋 Reprendre un rendez-vous enregistré (Optionnel)',
    bookedPrefix: 'RDV :',
    deleteSavedBookingAria: 'Supprimer ce rendez-vous enregistré',
    loadedBookingBtn: 'Chargé — Appuyez sur « Suivant » ci-dessous',
    loadBookingBtn: 'Charger ce rendez-vous en 1 clic',
    walkInTitle: '2. Sans rendez-vous préalable',
    walkInDesc: 'Passez à l’étape 2 pour saisir une note facultative ou démarrer immédiatement.',
    setupNextBtn: 'Suivant : Symptômes & Phrases enregistrées (2/2)',
    savedSummariesHeading: (n) => `Résumés de consultation enregistrés (${n})`,
    deleteSavedConsultAria: 'Supprimer cet enregistrement',
    handoffAppliedBanner: 'Informations du rendez-vous reprises (modifiables ci-dessous).',
    memoCardHeading: 'Note de symptômes & allergies avant consultation',
    memoCardDesc: 'Optionnel — vous pouvez aussi laisser vide et démarrer tout de suite.',
    symptomsLabel: 'Symptômes du jour / Motif',
    polishEmptyTitle: 'Saisissez vos symptômes avant d’utiliser Polir IA',
    polishingLabel: 'Polissage...',
    polishBtn: 'Polir IA',
    fillExampleBtn: 'Exemple',
    symptomsPlaceholder: 'ex. Mal de gorge et fièvre à 38,0 °C depuis hier soir',
    allergyLabel: 'Allergies & Traitements en cours',
    allergyPlaceholder: 'ex. Aucune allergie médicamenteuse. Aucun traitement en cours.',
    allergySampleText: '',
    allergyNotePrefix: 'Médicaments en cours et allergies : ',
    clinicNameLabel: 'Nom de la clinique (pour l’agenda de suivi)',
    startConsultBtn: 'Démarrer la consultation (Interface à plat 180°)',
    nextQuestionDemoBtn: 'Question suivante (Démo)',
    endAndSummarizeBtn: 'Terminer & Résumer',
    consultCompleteTitle: 'Consultation terminée',
    consultCompleteHint:
      'Appuyez ci-dessous pour terminer la consultation et accéder au résumé médical, aux ordonnances et au calendrier de suivi.',
    consultCompleteProceedBtn: 'Consultation terminée — Accéder au résumé & calendrier de suivi',
    timelineEmptyHint: 'Appuyez sur « Question suivante (Démo) » ci-dessus pour avancer.',
    doctorBoxHeader: '🩺 Question / Explication du médecin (Traduite en français)',
    replayBtn: 'Réécouter',
    youPatientLabel: '🙋 Vous (Patient)',
    shownToDoctorPrefix: 'Affiché au médecin :',
    doctorRespondingStatus: 'Le médecin répond...',
    speakingTtsStatus: 'Lecture audio en cours…',
    preparingSuggestionsBtn: 'Préparation des 3 réponses IA...',
    closeSuggestionsBtn: (n) => `Fermer les ${n} réponses IA`,
    openSuggestionsBtn: (n) => `Ouvrir les ${n} réponses IA`,
    sentNextHintBtn: 'Envoyé — Appuyez sur « Question suivante (Démo) »',
    preparingSuggestionsBody: 'Génération de 3 réponses adaptées au contexte...',
    sentNextBody: 'Affiché côté médecin. Appuyez sur « Question suivante (Démo) » ci-dessus.',
    quickPhrasesLabel: 'Réponses rapides (1 clic) :',
    savedPhrasesBtn: (n) => `Phrases (${n})`,
    noSavedPhrasesHint: 'Aucune phrase enregistrée (ajout possible à l’étape 2).',
    freeInputAria: 'Message destiné au médecin',
    freeInputPlaceholder: 'Écrivez ou parlez en français — Polir IA puis Envoyer au médecin',
    voiceStopLabel: 'Arrêter',
    voiceStartLabel: 'Voix',
    voiceStopAria: 'Arrêter la saisie vocale',
    voiceStartAria: 'Saisie vocale',
    activePolishBtn: 'Polir IA',
    showToDoctorBtn: 'Envoyer au médecin',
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
    followUpManualExpandBtn: 'Ajouter manuellement une visite de suivi à l’agenda',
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

export function normalizeInitialNoteSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/[。．]{2,}/gu, '。')
    .replace(/\.{2,}/gu, '.')
    .replace(/([。．.])[\s。．.]+$/gu, '$1')
    .trim();
}

export function buildConsultInitialNote(params: {
  chiefComplaint: string;
  allergyMemo: string;
  locale: SupportedLocale;
}): string {
  const chief = normalizeInitialNoteSentence(params.chiefComplaint);
  const allergy = normalizeInitialNoteSentence(params.allergyMemo);
  if (!chief && !allergy) return '';
  if (!allergy) return chief;
  const prefix = getConsultUiCopy(params.locale).allergyNotePrefix;
  const allergyLine = `${prefix}${allergy}`;
  if (!chief) return allergyLine;
  return `${chief}\n${allergyLine}`;
}

export interface VoiceInputUiCopy {
  startLabel: string;
  stopLabel: string;
  recordingLabel: string;
  transcribingLabel: string;
  ariaStart: string;
  ariaStop: string;
  ariaTranscribing: string;
  recordingHint: string;
  permissionDeniedNotice: string;
  unsupportedNotice: string;
  noSpeechNotice: string;
  errorNotice: string;
  replayTranslatedLabel: string;
}

export const VOICE_INPUT_UI_COPY_6: Record<SupportedLocale, VoiceInputUiCopy> = {
  'ja-JP': {
    startLabel: '音声入力',
    stopLabel: '停止・変換',
    recordingLabel: '録音中',
    transcribingLabel: '文字起こし中...',
    ariaStart: '音声入力を開始（タップで切替、または600ms以上の長押しで録音）',
    ariaStop: '録音を停止して文字起こし',
    ariaTranscribing: '音声を文字起こし中',
    recordingHint:
      '録音中… もう一度タップ、または長押し後に指を離すと文字起こしして入力欄に追記します（自動送信されません）。',
    permissionDeniedNotice:
      'マイクの許可がオフになっています。このままキーボード入力で続けていただけます。',
    unsupportedNotice:
      'この環境では音声入力をご利用いただけません。下のテキスト入力欄や即答フレーズをご利用ください。',
    noSpeechNotice:
      '音声が聞き取れませんでした。もう一度お試しいただくか、文字入力をご利用ください。',
    errorNotice:
      '音声の文字起こしに接続できませんでした。このまま文字入力をご利用ください。',
    replayTranslatedLabel: '再生',
  },
  'en-US': {
    startLabel: 'Voice',
    stopLabel: 'Stop',
    recordingLabel: 'Recording',
    transcribingLabel: 'Transcribing...',
    ariaStart: 'Start voice input (tap to toggle or hold 600ms+ to push-to-talk)',
    ariaStop: 'Stop recording and transcribe',
    ariaTranscribing: 'Transcribing voice input',
    recordingHint:
      'Recording… Tap again or release hold to transcribe into the box (nothing is sent automatically).',
    permissionDeniedNotice:
      'Microphone access is turned off. You can continue typing normally.',
    unsupportedNotice:
      'Voice input is unavailable in this browser. Please type below or tap a Quick Phrase.',
    noSpeechNotice: 'No speech detected. Please try again or type your message.',
    errorNotice: 'Could not transcribe voice right now. Please type your message instead.',
    replayTranslatedLabel: 'Audio',
  },
  'cmn-Hans-CN': {
    startLabel: '语音输入',
    stopLabel: '停止',
    recordingLabel: '录音中',
    transcribingLabel: '识别中...',
    ariaStart: '开始语音输入（轻按切换，或长按600毫秒以上松开识别）',
    ariaStop: '停止录音并转写为文字',
    ariaTranscribing: '正在识别语音',
    recordingHint:
      '正在录音… 再次轻按或长按后松开，将转写文字填入输入框（不会自动发送）。',
    permissionDeniedNotice: '未授予麦克风权限。您可直接使用键盘继续输入。',
    unsupportedNotice: '当前环境不支持语音输入，请使用下方文字输入框或快捷短语。',
    noSpeechNotice: '未检测到清晰语音。请重试或直接输入文字。',
    errorNotice: '语音识别暂时不可用，请直接使用文字输入。',
    replayTranslatedLabel: '朗读',
  },
  'yue-Hant-HK': {
    startLabel: '語音輸入',
    stopLabel: '停止',
    recordingLabel: '錄音中',
    transcribingLabel: '辨識中...',
    ariaStart: '開始語音輸入（輕按切換，或長按超過600毫秒放手辨識）',
    ariaStop: '停止錄音並轉成文字',
    ariaTranscribing: '正在辨識語音',
    recordingHint:
      '錄音中… 再撳一下或長按後放手，會將文字填入輸入欄（唔會自動發送）。',
    permissionDeniedNotice: '未開啟咪高峰權限，你可以繼續用鍵盤打字輸入。',
    unsupportedNotice: '呢個環境暫時唔支援語音輸入，請直接喺下面打字或者用快捷短句。',
    noSpeechNotice: '聽唔到語音內容，請再試一次或者直接打字。',
    errorNotice: '語音辨識暫時未能使用，請直接打字輸入。',
    replayTranslatedLabel: '朗讀',
  },
  'ko-KR': {
    startLabel: '음성 입력',
    stopLabel: '중지',
    recordingLabel: '녹음 중',
    transcribingLabel: '변환 중...',
    ariaStart: '음성 입력 시작 (탭하여 전환 또는 600ms 이상 길게 눌러 말하기)',
    ariaStop: '녹음을 중지하고 텍스트로 변환',
    ariaTranscribing: '음성을 텍스트로 변환 중',
    recordingHint:
      '녹음 중… 다시 탭하거나 길게 누른 뒤 손을 떼면 입력창에 추가됩니다 (자동 전송되지 않음).',
    permissionDeniedNotice:
      '마이크 권한이 허용되지 않았습니다. 텍스트 입력란으로 계속 입력하실 수 있습니다.',
    unsupportedNotice:
      '이 브라우저에서는 음성 인식을 사용할 수 없습니다. 아래 텍스트 입력란이나 빠른 답변 문구를 이용해 주세요.',
    noSpeechNotice: '음성이 감지되지 않았습니다. 다시 시도하거나 직접 입력해 주세요.',
    errorNotice: '음성 변환에 연결하지 못했습니다. 텍스트 입력을 이용해 주세요.',
    replayTranslatedLabel: '듣기',
  },
  'fr-FR': {
    startLabel: 'Voix',
    stopLabel: 'Arrêter',
    recordingLabel: 'Enregistrement',
    transcribingLabel: 'Transcription...',
    ariaStart: 'Activer la dictée vocale (appuyer pour basculer ou maintenir 600 ms+)',
    ariaStop: 'Arrêter l’enregistrement et transcrire',
    ariaTranscribing: 'Transcription vocale en cours',
    recordingHint:
      'Enregistrement… Appuyez à nouveau ou relâchez pour transcrire dans le champ (aucun envoi automatique).',
    permissionDeniedNotice:
      'L’accès au microphone est désactivé. Vous pouvez continuer à saisir votre texte.',
    unsupportedNotice:
      'La dictée vocale n’est pas disponible dans ce navigateur. Utilisez le champ texte ou les réponses rapides.',
    noSpeechNotice: 'Aucune parole détectée. Réessayez ou saisissez votre message.',
    errorNotice:
      'La transcription vocale a échoué. Vous pouvez continuer au clavier.',
    replayTranslatedLabel: 'Audio',
  },
};

export function getVoiceInputUiCopy(locale: SupportedLocale): VoiceInputUiCopy {
  return VOICE_INPUT_UI_COPY_6[locale] ?? VOICE_INPUT_UI_COPY_6['ja-JP'];
}


export type UsageGuideJumpTarget = 'step0' | 'step1' | 'step3' | 'consult';

export interface UsageGuideStepCopy {
  stepLabel: string;
  title: string;
  description: string;
  jumpTarget: UsageGuideJumpTarget;
  actionBtnLabel: string;
}

export interface UsageGuideModalCopy {
  modalTitle: string;
  modalSubtitle: string;
  closeBtn: string;
  privacyNote: string;
  steps: readonly [UsageGuideStepCopy, UsageGuideStepCopy, UsageGuideStepCopy, UsageGuideStepCopy];
}

export const USAGE_GUIDE_MODAL_COPY_6: Record<SupportedLocale, UsageGuideModalCopy> = {
  'ja-JP': {
    modalTitle: 'EchoBridge Care ご利用ガイド',
    modalSubtitle: '発話・聴覚に障がいのある方や外国語話者のための医療アクセス一気通貫サポート',
    closeBtn: '閉じる',
    privacyNote: 'すべての症状メモ・通話ログ・診察要約は端末内での一時処理・ブラウザ保存のみ（サーバー非保存）です。',
    steps: [
      {
        stepLabel: 'Step 0',
        title: 'AI症状トリアージ（非診断・公的基準準拠）',
        description:
          '気になる症状や患部・お薬手帳の写真（任意）を入力すると、総務省消防庁プロトコルに基づき受診の緊急度と推奨診療科を確認できます。',
        jumpTarget: 'step0',
        actionBtnLabel: 'Step 0 へ進む',
      },
      {
        stepLabel: 'Step 1〜2',
        title: '希望日時・エリア指定＆スマート病院検索',
        description:
          '第1〜第3希望日時やGPS・駅名から周辺クリニックを検索できます。海外の病院を選んだ場合は現地の言語と必要な持ち物（パスポート・海外旅行保険証等）へ自動切替されます。',
        jumpTarget: 'step1',
        actionBtnLabel: 'Step 1〜2 へ進む',
      },
      {
        stepLabel: 'Step 3〜4',
        title: 'AI模擬通話で予約体験＆カレンダー登録',
        description:
          '実在の病院へ電話を発信せず、ブラウザ内でAI受付とテキスト・音声（AI整形／3択候補）で安全に予約練習ができ、予約確定後はGoogle Maps経路・カレンダーへ引き継げます。',
        jumpTarget: 'step3',
        actionBtnLabel: 'Step 3〜4 へ進む',
      },
      {
        stepLabel: 'Step 5・対面診察',
        title: '当日受付カード＆180度上下反転の対面診察',
        description:
          '来院時は高コントラストの窓口提示カード・持ち物チェックリストを活用し、診察室ではスマホを机に平置きして医師側（180度反転）と患者側で双方向に筆談・音声通訳できます。',
        jumpTarget: 'consult',
        actionBtnLabel: '対面診察モードを開く',
      },
    ],
  },
  'en-US': {
    modalTitle: 'EchoBridge Care Usage Guide',
    modalSubtitle: 'End-to-end medical access support for D/deaf, speech-impaired, and multilingual patients',
    closeBtn: 'Close',
    privacyNote: 'Processed locally and saved only in your browser — never persisted on external servers.',
    steps: [
      {
        stepLabel: 'Step 0',
        title: 'AI Symptom Triage (Non-Diagnostic · Official Protocol)',
        description:
          'Enter symptoms and optionally attach a photo to check urgency level and recommended department grounded in official FDMA guidelines.',
        jumpTarget: 'step0',
        actionBtnLabel: 'Go to Step 0',
      },
      {
        stepLabel: 'Step 1–2',
        title: 'Preferred Slots, Area/GPS & Smart Clinic Search',
        description:
          'Add up to 3 preferred time slots and search clinics by station or GPS. When selecting an overseas clinic, the clinic spoken language and required items automatically adapt to that country/region.',
        jumpTarget: 'step1',
        actionBtnLabel: 'Go to Step 1-2',
      },
      {
        stepLabel: 'Step 3–4',
        title: 'Simulated AI Booking Call & Google Calendar',
        description:
          'Practice a realistic booking call in your browser without dialing a real hospital—using 3-choice replies, voice input, or AI Polish—then review directions and save to Google Calendar.',
        jumpTarget: 'step3',
        actionBtnLabel: 'Go to Step 3-4',
      },
      {
        stepLabel: 'Step 5 · Exam Room',
        title: 'Arrival Check-in Card & 180° Face-to-Face Mode',
        description:
          'Show the bilingual high-contrast check-in card and checklist at reception, then place your phone flat on the desk for 180° split-screen communication and a structured visit summary.',
        jumpTarget: 'consult',
        actionBtnLabel: 'Open Consult Mode',
      },
    ],
  },
  'cmn-Hans-CN': {
    modalTitle: 'EchoBridge Care 使用指南',
    modalSubtitle: '面向语言障碍、听障人士及海外就诊者的一站式就医无障碍支持',
    closeBtn: '关闭',
    privacyNote: '所有症状记录、对话与诊疗摘要仅在当前设备临时处理与浏览器保存（不会保存至服务器）。',
    steps: [
      {
        stepLabel: 'Step 0',
        title: 'AI症状分诊（非疾病诊断・依据官方标准）',
        description:
          '输入症状或附患处／药盒照片，系统依据日本总务省消防厅官方分诊协议评估紧急程度与推荐科室。',
        jumpTarget: 'step0',
        actionBtnLabel: '前往 Step 0',
      },
      {
        stepLabel: 'Step 1–2',
        title: '希望时段・区域GPS定位与智能诊所检索',
        description:
          '顺次添加第1〜第3志愿时间并检索附近诊所。若选择海外医院，系统会自动切换为当地接诊语言与对应证件物品清单（护照・海外保险等）。',
        jumpTarget: 'step1',
        actionBtnLabel: '前往 Step 1-2',
      },
      {
        stepLabel: 'Step 3–4',
        title: 'AI模拟电话预约与Google日历登记',
        description:
          '无需拨打真实医院电话，在浏览器内通过AI语音／3选回答／AI润色完成预约通话，并一键查看地图导航与加入日历。',
        jumpTarget: 'step3',
        actionBtnLabel: '前往 Step 3-4',
      },
      {
        stepLabel: 'Step 5 · 面对面诊疗',
        title: '当日窗口出示卡与180°上下翻转问诊模式',
        description:
          '到院后展示双语大字登记卡并核对携带物品；进入诊室后将手机平放桌面，上方180度向医生展示当地医疗表达，下方显示您的母语翻译与摘要。',
        jumpTarget: 'consult',
        actionBtnLabel: '打开面对面诊疗模式',
      },
    ],
  },
  'yue-Hant-HK': {
    modalTitle: 'EchoBridge Care 使用指南',
    modalSubtitle: '專為言語／聽覺有需要人士同跨境求診者設計嘅一站式就醫支援',
    closeBtn: '關閉',
    privacyNote: '所有症狀紀錄、通話內容同診症摘要只會喺呢部機臨時處理同儲存（唔會保存上伺服器）。',
    steps: [
      {
        stepLabel: 'Step 0',
        title: 'AI症狀分流（非診斷・依據官方標準）',
        description:
          '輸入症狀或者附上患處／藥袋相片，即可依照日本總務省消防廳官方指引確認緊急程度同建議求診專科。',
        jumpTarget: 'step0',
        actionBtnLabel: '前往 Step 0',
      },
      {
        stepLabel: 'Step 1–2',
        title: '希望時段・GPS搜尋診所同自動語言判定',
        description:
          '依序加入第1〜第3希望時間並搜尋附近診所。如果揀咗海外診所，系統會自動切換成當地醫護語言同所需證件清單（護照・旅遊保險等）。',
        jumpTarget: 'step1',
        actionBtnLabel: '前往 Step 1-2',
      },
      {
        stepLabel: 'Step 3–4',
        title: 'AI模擬電話預約同日曆登記',
        description:
          '唔使打出真實電話，喺瀏覽器入面用AI語音、3選建議或者AI潤飾安全練習預約通話，完成後即刻睇路線地圖同加入 Google Calendar。',
        jumpTarget: 'step3',
        actionBtnLabel: '前往 Step 3-4',
      },
      {
        stepLabel: 'Step 5 · 面對面診症',
        title: '當日登記處出示卡同180°上下反轉診症室模式',
        description:
          '去到診所時出示雙語大字報到卡同檢查必備物品清單；入到診症室將手機平放枱面，上方180度反轉向醫生顯示當地語言，下方睇返你嘅母語翻譯同摘要。',
        jumpTarget: 'consult',
        actionBtnLabel: '打開面對面診症模式',
      },
    ],
  },
  'ko-KR': {
    modalTitle: 'EchoBridge Care 이용 가이드',
    modalSubtitle: '청각·발화 지원 및 다국어 의료 접근성을 위한 원스톱 진료 가이드',
    closeBtn: '닫기',
    privacyNote: '모든 증상 메모 · 대화 기록 · 요약은 서버에 저장되지 않고 이 기기 브라우저에서만 처리·보관됩니다.',
    steps: [
      {
        stepLabel: 'Step 0',
        title: 'AI 증상 트리아지 (공식 기준 안내 · 비진단)',
        description:
          '증상이나 환부/약 사진을 입력하면 일본 총무성 소방청 공식 기준에 따라 긴급도와 권장 진료과를 확인할 수 있습니다.',
        jumpTarget: 'step0',
        actionBtnLabel: 'Step 0으로 이동',
      },
      {
        stepLabel: 'Step 1–2',
        title: '희망 일시 · GPS 병원 검색 및 현지 언어 자동 감지',
        description:
          '1~3순위 희망 시간대를 추가해 병원을 검색합니다. 해외 병원을 선택한 경우 해당 국가·지역 언어와 해외 준비물(여권·여행자보험 등)로 자동 전환됩니다.',
        jumpTarget: 'step1',
        actionBtnLabel: 'Step 1-2로 이동',
      },
      {
        stepLabel: 'Step 3–4',
        title: 'AI 모의 예약 통화 및 Google 캘린더 등록',
        description:
          '실제 병원 발신 없이 브라우저 내에서 AI 3지선다 · 음성 입력 · AI 다듬기로 안전하게 예약을 시뮬레이션하고 지도 · 캘린더에 등록합니다.',
        jumpTarget: 'step3',
        actionBtnLabel: 'Step 3-4로 이동',
      },
      {
        stepLabel: 'Step 5 · 대면 진료',
        title: '당일 접수 카드 및 180도 상하 반전 대면 진료',
        description:
          '내원 시 2개국어 접수 카드와 준비물 체크리스트를 활용하고, 진료실에서는 스마트폰을 책상에 평평하게 놓아 180도 대면 통역과 요약을 이용할 수 있습니다.',
        jumpTarget: 'consult',
        actionBtnLabel: '대면 진료 모드 열기',
      },
    ],
  },
  'fr-FR': {
    modalTitle: 'Guide d’utilisation EchoBridge Care',
    modalSubtitle: 'Accompagnement médical complet pour l’accessibilité vocale, auditive et multilingue',
    closeBtn: 'Fermer',
    privacyNote: 'Traitement local uniquement — aucune sauvegarde de vos échanges sur des serveurs externes.',
    steps: [
      {
        stepLabel: 'Step 0',
        title: 'Triage IA des symptômes (Non diagnostique · Protocole officiel)',
        description:
          'Saisissez vos symptômes ou joignez une photo pour vérifier le degré d’urgence et la spécialité recommandée selon le protocole FDMA.',
        jumpTarget: 'step0',
        actionBtnLabel: 'Aller à l’étape 0',
      },
      {
        stepLabel: 'Step 1–2',
        title: 'Créneaux souhaités, GPS & Détection linguistique du pays',
        description:
          'Ajoutez jusqu’à 3 créneaux et recherchez une clinique. Pour une clinique à l’étranger, la langue parlée et les documents requis (passeport, assurance voyage) s’adaptent automatiquement.',
        jumpTarget: 'step1',
        actionBtnLabel: 'Aller aux étapes 1-2',
      },
      {
        stepLabel: 'Step 3–4',
        title: 'Appel IA simulé & Enregistrement Google Calendar',
        description:
          'Simulez l’appel de rendez-vous dans votre navigateur sans composer de vrai numéro, puis consultez l’itinéraire Google Maps et ajoutez l’événement au calendrier.',
        jumpTarget: 'step3',
        actionBtnLabel: 'Aller aux étapes 3-4',
      },
      {
        stepLabel: 'Step 5 · Consultation',
        title: 'Carte d’accueil le jour J & Mode face-à-face 180°',
        description:
          'Présentez la carte bilingue et la liste de vérification au guichet, puis posez le téléphone à plat pour dialoguer avec le médecin en écran inversé à 180°.',
        jumpTarget: 'consult',
        actionBtnLabel: 'Ouvrir le mode Consultation',
      },
    ],
  },
};

export function getUsageGuideModalCopy(locale: SupportedLocale): UsageGuideModalCopy {
  return USAGE_GUIDE_MODAL_COPY_6[locale] ?? USAGE_GUIDE_MODAL_COPY_6['ja-JP'];
}
