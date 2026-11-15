"use client";

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  IdCard,
  MapPin,
  MessageSquare,
  Square,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { useUserLanguage } from '@/contexts/UserLanguageContext';
import { resolveClinicMapQuery } from '@/lib/appointment';
import { speakCareText } from '@/lib/careSpeech';
import { CONSULT_PATH, SANDBOX_CLINIC } from '@/lib/careTypes';
import type { ClinicCandidate, SavedReservationRecord } from '@/lib/careTypes';
import { requestConsultReset } from '@/lib/homeReset';
import { getLocalePreset, getPhase1Copy } from '@/lib/i18n';
import { HOSPITAL_LOCALE } from '@/lib/userLanguage';
import { actionCueClass, buttonClass, cx } from './ui';

export const CHECKLIST_STORAGE_KEY = 'echobridge.care.checklist.v1';

function loadCheckedItems(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function saveCheckedItems(ids: readonly string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildEmbeddedMapSrc(
  mapQuery: string,
  publicGoogleMapsApiKey?: string,
): string {
  const cleanQuery = mapQuery.trim() || '東京都千代田区丸の内1-9-1';
  const key = (
    publicGoogleMapsApiKey ??
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
    ''
  ).trim();

  if (key) {
    return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
      key,
    )}&q=${encodeURIComponent(cleanQuery)}`;
  }
  return `https://maps.google.com/maps?q=${encodeURIComponent(cleanQuery)}&output=embed`;
}

interface SameDayVisitPanelProps {
  reservation?: SavedReservationRecord | null;
  clinic?: ClinicCandidate | null;
  symptomsMemo?: string;
  departmentLabel?: string;
  appointmentDateTimeLabel?: string;
  /** トップ画面最上部に常駐する際は折りたたみ可能にする。予約完了画面などでは常時展開可能。 */
  alwaysExpanded?: boolean;
  defaultExpanded?: boolean;
  testId?: string;
}

export function SameDayVisitPanel({
  reservation,
  clinic,
  symptomsMemo,
  departmentLabel,
  appointmentDateTimeLabel,
  alwaysExpanded = false,
  defaultExpanded = false,
  testId = 'same-day-visit-panel',
}: SameDayVisitPanelProps) {
  const { userLocale } = useUserLanguage();
  const copy = getPhase1Copy(userLocale);
  const preset = getLocalePreset(userLocale);

  const [isExpanded, setIsExpanded] = useState<boolean>(alwaysExpanded || defaultExpanded);
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadCheckedItems());
  const [activeReplyKey, setActiveReplyKey] = useState<'yes' | 'no' | 'written' | null>(null);

  const effectiveExpanded = alwaysExpanded || isExpanded;

  const resolvedClinicNameJa =
    reservation?.clinicName || clinic?.name || SANDBOX_CLINIC.name;
  const resolvedClinicNameUser =
    userLocale === 'en-US' && (reservation?.clinicNameEn || clinic?.nameEn)
      ? (reservation?.clinicNameEn ?? clinic?.nameEn)!
      : resolvedClinicNameJa;
  const resolvedAddress =
    reservation?.address || clinic?.address || SANDBOX_CLINIC.address;
  const resolvedPhone =
    reservation?.phone || clinic?.phone || SANDBOX_CLINIC.phone || '';
  const resolvedDept =
    departmentLabel ||
    reservation?.departmentLabel ||
    clinic?.departments?.[0] ||
    '総合内科';
  const resolvedDateTime =
    appointmentDateTimeLabel ||
    (reservation?.date || reservation?.startTime
      ? [reservation.date, reservation.startTime].filter(Boolean).join(' ')
      : reservation?.preferredSlots?.[0] || '本日（初診受付）');
  const resolvedSymptoms =
    symptomsMemo?.trim() ||
    reservation?.symptomsMemo?.trim() ||
    '発熱・体調不良のため受診を希望しています。';

  const mapQuery = resolveClinicMapQuery(
    clinic ?? {
      isSandbox: resolvedClinicNameJa.includes('模擬クリニック'),
      address: resolvedAddress,
    },
    resolvedAddress,
  );
  const embedMapSrc = buildEmbeddedMapSrc(mapQuery);

  const toggleCheckItem = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveCheckedItems(next);
      return next;
    });
  };

  const handleQuickCounterReply = (key: 'yes' | 'no' | 'written') => {
    setActiveReplyKey(key);
    const phraseObj =
      key === 'yes'
        ? copy.quickReplyYes
        : key === 'no'
        ? copy.quickReplyNo
        : copy.quickReplyWritten;
    void speakCareText(phraseObj.ja, { lang: HOSPITAL_LOCALE, voice: 'female' });
  };

  const activeReplyObj =
    activeReplyKey === 'yes'
      ? copy.quickReplyYes
      : activeReplyKey === 'no'
      ? copy.quickReplyNo
      : activeReplyKey === 'written'
      ? copy.quickReplyWritten
      : null;

  const patientConfirmationSummaryByLocale = (() => {
    switch (userLocale) {
      case 'ja-JP':
        return `予約先：${resolvedClinicNameJa}（${resolvedDept}）／ 日時：${resolvedDateTime} ／ 症状メモ：${resolvedSymptoms}`;
      case 'en-US':
        return `Clinic: ${resolvedClinicNameUser} (${resolvedDept}) · Slot: ${resolvedDateTime} · Note: ${resolvedSymptoms}`;
      case 'cmn-Hans-CN':
        return `就诊医院：${resolvedClinicNameJa}（${resolvedDept}）· 预约时间：${resolvedDateTime} · 症状备注：${resolvedSymptoms}`;
      case 'yue-Hant-HK':
        return `求診診所：${resolvedClinicNameJa}（${resolvedDept}）· 預約時間：${resolvedDateTime} · 症狀備註：${resolvedSymptoms}`;
      case 'ko-KR':
        return `방문 병원: ${resolvedClinicNameJa} (${resolvedDept}) · 예약 일시: ${resolvedDateTime} · 증상 메모: ${resolvedSymptoms}`;
    }
  })();

  return (
    <section
      data-testid={testId}
      className="rounded-2xl border-2 border-voice/70 bg-surface shadow-sm"
    >
      {/* 常駐ヘッダーバー（トップ画面ではワンタップで展開・折りたたみ可能） */}
      {!alwaysExpanded && (
        <div
          data-testid="step5-dock-header"
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-voice-soft px-2.5 py-0.5 text-[11px] font-bold text-voice-strong">
                <IdCard className="size-3.5 shrink-0" aria-hidden />
                <span>{copy.step5DockBadge}</span>
              </span>
              {reservation && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                  📌 {resolvedDateTime}
                </span>
              )}
            </div>
            <p className="text-[14px] font-bold leading-snug text-ink">
              {copy.step5DockTitle}
            </p>
            <p className="text-[12px] text-ink-2">{copy.step5DockSubtitle}</p>
          </div>

          <button
            type="button"
            data-testid="step5-toggle-button"
            aria-expanded={effectiveExpanded}
            onClick={() => setIsExpanded((prev) => !prev)}
            className={buttonClass(
              effectiveExpanded ? 'secondary' : 'accent',
              'md',
              'min-h-9 shrink-0 px-3 py-1.5 text-[12px] whitespace-nowrap',
            )}
          >
            <span>{effectiveExpanded ? copy.step5CloseBtn : copy.step5OpenBtn}</span>
            {effectiveExpanded ? (
              <ChevronUp className="size-4 shrink-0" aria-hidden />
            ) : (
              <ChevronDown className="size-4 shrink-0" aria-hidden />
            )}
          </button>
        </div>
      )}

      {effectiveExpanded && (
        <div
          data-testid="step5-expanded-body"
          className={cx(
            'space-y-4 px-4 py-4',
            !alwaysExpanded && 'border-t border-line',
          )}
        >
          {/* 1. 大文字・高コントラスト2言語「受付提示カード」（病院側 ja-JP ＋ 患者選択言語） */}
          <div
            data-testid="step5-reception-card"
            className="space-y-3 rounded-2xl border-2 border-neutral-900 bg-white p-4 text-neutral-950 shadow-sm"
          >
            <div className="space-y-0.5">
              <h3 className="text-[16px] font-bold text-neutral-950">
                {copy.receptionCardTitle}
              </h3>
              <p className="text-[12px] text-neutral-700">{copy.receptionCardSubtitle}</p>
            </div>

            {/* 上段：常に病院側言語（ja-JP）を大文字・高コントラストで表示 */}
            <div
              data-testid="reception-card-ja"
              className="space-y-1.5 rounded-xl border-2 border-neutral-900 bg-amber-50 p-3.5"
            >
              <span className="inline-block rounded bg-neutral-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                {copy.hospitalLangBadge}
              </span>
              <p className="text-[19px] font-extrabold leading-snug text-neutral-950">
                受付をお願いします。予約（受診希望）で参りました。
              </p>
              <div className="space-y-1 pt-1 text-[15px] font-bold leading-relaxed text-neutral-900">
                <p>・医療機関：{resolvedClinicNameJa}</p>
                <p>・希望診療科：{resolvedDept} ／ 日時：{resolvedDateTime}</p>
                <p>・症状メモ：{resolvedSymptoms}</p>
                <p className="text-[13px] font-bold text-teal-900">
                  ※聴覚・発話または日本語会話のサポートアプリを使用しています。画面の文字またはゆっくりとしたご案内をお願いいたします。
                </p>
              </div>
            </div>

            {/* 下段：常に患者が選択している言語（5言語いずれか）を併記 */}
            <div
              data-testid="reception-card-user"
              className="space-y-1 rounded-xl border border-neutral-400 bg-neutral-50 p-3"
            >
              <span className="inline-block rounded bg-teal-800 px-2.5 py-0.5 text-[11px] font-bold text-white">
                {preset.flag} {copy.patientLangBadge}
              </span>
              <p className="text-[14px] font-bold leading-relaxed text-neutral-900">
                {patientConfirmationSummaryByLocale}
              </p>
              {resolvedPhone && (
                <p className="text-[12px] text-neutral-700">
                  {copy.phoneLabel}: {resolvedPhone}
                </p>
              )}
            </div>
          </div>

          {/* 2. 窓口での質問に対するワンタップ簡易返答ボタン（はい / いいえ / 筆談希望） */}
          <div
            data-testid="step5-quick-replies"
            className="space-y-2.5 rounded-xl border border-line bg-canvas p-3.5"
          >
            <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
              <MessageSquare className="size-4 shrink-0 text-voice-strong" aria-hidden />
              <span>{copy.quickCounterTitle}</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="step5-reply-yes"
                onClick={() => handleQuickCounterReply('yes')}
                className={cx(
                  'flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-center text-[13px] font-bold transition-colors',
                  activeReplyKey === 'yes'
                    ? 'border-voice bg-voice text-on-voice'
                    : 'border-line-strong bg-surface text-ink hover:border-voice',
                )}
              >
                <span>{copy.quickReplyYes.btn}</span>
              </button>
              <button
                type="button"
                data-testid="step5-reply-no"
                onClick={() => handleQuickCounterReply('no')}
                className={cx(
                  'flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-center text-[13px] font-bold transition-colors',
                  activeReplyKey === 'no'
                    ? 'border-voice bg-voice text-on-voice'
                    : 'border-line-strong bg-surface text-ink hover:border-voice',
                )}
              >
                <span>{copy.quickReplyNo.btn}</span>
              </button>
              <button
                type="button"
                data-testid="step5-reply-written"
                onClick={() => handleQuickCounterReply('written')}
                className={cx(
                  'flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-center text-[13px] font-bold transition-colors',
                  activeReplyKey === 'written'
                    ? 'border-voice bg-voice text-on-voice'
                    : 'border-line-strong bg-surface text-ink hover:border-voice',
                )}
              >
                <span>{copy.quickReplyWritten.btn}</span>
              </button>
            </div>

            {activeReplyObj && (
              <div
                data-testid="step5-active-reply-banner"
                className="space-y-1 rounded-xl border-2 border-neutral-900 bg-white p-3 text-neutral-950"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-teal-800">
                    🇯🇵 窓口提示 ＆ 音声読み上げ
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void speakCareText(activeReplyObj.ja, {
                        lang: HOSPITAL_LOCALE,
                        voice: 'female',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-2 py-0.5 text-[11px] font-bold text-neutral-800 hover:bg-neutral-100"
                  >
                    <Volume2 className="size-3.5" aria-hidden />
                    <span>TTS</span>
                  </button>
                </div>
                <p className="text-[20px] font-extrabold leading-snug text-neutral-950">
                  {activeReplyObj.ja}
                </p>
                {userLocale !== 'ja-JP' && (
                  <p className="text-[13px] font-medium text-neutral-700">
                    {preset.flag} {activeReplyObj.user}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 3. タップでチェックできる「持ち物チェックリスト」 */}
          <div
            data-testid="step5-checklist"
            className="space-y-2 rounded-xl border border-line bg-canvas p-3.5"
          >
            <p className="text-[13px] font-bold text-ink">{copy.checklistTitle}</p>
            <div className="space-y-1.5">
              {copy.checklistItems.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    data-testid={`step5-check-${item.id}`}
                    onClick={() => toggleCheckItem(item.id)}
                    className={cx(
                      'flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors',
                      checked
                        ? 'border-voice bg-voice-soft/70 text-ink'
                        : 'border-line-strong bg-surface text-ink hover:border-voice',
                    )}
                  >
                    {checked ? (
                      <CheckSquare className="mt-0.5 size-4 shrink-0 text-voice-strong" aria-hidden />
                    ) : (
                      <Square className="mt-0.5 size-4 shrink-0 text-ink-2" aria-hidden />
                    )}
                    <span className="space-y-0.5">
                      <span
                        className={cx(
                          'block text-[13px] font-bold',
                          checked && 'line-through opacity-80',
                        )}
                      >
                        {item.user}
                      </span>
                      {userLocale !== 'ja-JP' && (
                        <span className="block text-[11px] text-ink-2">🇯🇵 {item.ja}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. 病院周辺の埋め込みミニマップ（Embedded Map / キー未設定時は output=embed 自動フォールバック） */}
          <div
            data-testid="step5-embedded-map-section"
            className="space-y-2 rounded-xl border border-line bg-canvas p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                <MapPin className="size-4 shrink-0 text-voice-strong" aria-hidden />
                <span>{copy.embeddedMapTitle}</span>
              </p>
              <span className="truncate text-[11px] text-ink-2">{mapQuery}</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-line-strong bg-subtle">
              <iframe
                data-testid="step5-embedded-map"
                title={`Clinic Area Map - ${resolvedClinicNameJa}`}
                src={embedMapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-44 w-full border-0"
              />
            </div>
          </div>

          {/* 5. 診察室へ入ったらこちら（180度反転対面診察 /consult を開く） */}
          <Link
            href={CONSULT_PATH}
            onClick={() => requestConsultReset()}
            data-testid="step5-open-consult-link"
            className={buttonClass(
              'primary',
              'lg',
              cx('w-full py-3.5 text-center leading-snug', actionCueClass(alwaysExpanded)),
            )}
          >
            <Stethoscope className="size-5 shrink-0" aria-hidden />
            <span>{copy.enterExamRoomBtn}</span>
          </Link>
        </div>
      )}
    </section>
  );
}
