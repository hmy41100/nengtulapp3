import React, { useState } from 'react';
import { Database, ShieldCheck, Sparkles, X } from 'lucide-react';
import { getSupabaseConfig, saveSupabaseRuntimeConfig } from '../lib/supabase';
import { AIProvider, AISettings } from '../types';

interface AISettingsModalProps {
  isOpen: boolean;
  settings: AISettings;
  supabaseUserId: string | null;
  supabaseStatus: 'connected' | 'unconfigured' | 'error';
  supabaseError?: string | null;
  onUpdate: (next: AISettings) => void;
  onReconnectSupabase: () => void;
  onClose: () => void;
}

const PROVIDERS: {
  id: AIProvider;
  title: string;
  desc: string;
  defaultModel: string;
}[] = [
  {
    id: 'local',
    title: '⚡ 스마트 로컬 AI (기본 · 무료)',
    desc: 'API 키 없이 유통기한 D-Day 분석, 재료 매칭, 맞춤형 조합 레시피를 즉시 생성합니다.',
    defaultModel: 'local-smart-v1',
  },
  {
    id: 'gemini',
    title: '✨ Google Gemini API',
    desc: '사용자의 보유 재료와 요청사항을 반영해 실시간으로 창의적인 레시피를 생성합니다.',
    defaultModel: 'gemini-2.0-flash',
  },
  {
    id: 'openai',
    title: '🤖 OpenAI API (GPT)',
    desc: 'OpenAI GPT 모델을 이용해 맞춤형 레시피를 실시간 생성합니다.',
    defaultModel: 'gpt-4o-mini',
  },
];

export const AISettingsModal: React.FC<AISettingsModalProps> = ({
  isOpen,
  settings,
  supabaseUserId,
  supabaseStatus,
  supabaseError,
  onUpdate,
  onReconnectSupabase,
  onClose,
}) => {
  const initialSb = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(initialSb.url);
  const [sbAnonKey, setSbAnonKey] = useState(initialSb.anonKey);

  if (!isOpen) return null;

  const isEnvConfigured = Boolean(
    (import.meta.env.VITE_SUPABASE_URL || '').trim() &&
      !(import.meta.env.VITE_SUPABASE_URL || '').includes('your-project-id') &&
      (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
  );

  const handleSaveSupabase = () => {
    saveSupabaseRuntimeConfig(sbUrl, sbAnonKey);
    onReconnectSupabase();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">AI & 클라우드 저장소 설정</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* AI Engine Providers */}
        <div className="space-y-2.5">
          {PROVIDERS.map((p) => {
            const active = settings.provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  onUpdate({
                    ...settings,
                    provider: p.id,
                    model: p.defaultModel,
                  })
                }
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-400'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">{p.title}</div>
                <div className="mt-0.5 text-xs text-slate-500">{p.desc}</div>
              </button>
            );
          })}
        </div>

        {settings.provider !== 'local' && (
          <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {settings.provider === 'gemini' ? 'Gemini API Key' : 'OpenAI API Key'}
              </label>
              <input
                type="password"
                value={settings.apiKey}
                onChange={(e) => onUpdate({ ...settings, apiKey: e.target.value })}
                placeholder={settings.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">모델명</label>
              <input
                type="text"
                value={settings.model}
                onChange={(e) => onUpdate({ ...settings, model: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <p className="text-[11px] leading-relaxed text-slate-500">
              🔒 API 키는 내 브라우저(localStorage)에만 저장되며 GitHub 저장소에는 절대 업로드되지 않습니다.
            </p>
          </div>
        )}

        {/* Supabase Anonymous Auth Status & Optional Runtime Setup */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Database className="h-4 w-4 text-emerald-600" />
              Supabase 익명 인증 & RLS 클라우드 DB
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                supabaseStatus === 'connected'
                  ? 'bg-emerald-100 text-emerald-800'
                  : supabaseStatus === 'error'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-slate-200 text-slate-600'
              }`}
            >
              {supabaseStatus === 'connected'
                ? '익명 세션 연결됨'
                : supabaseStatus === 'error'
                  ? '연결 오류'
                  : '미설정 (로컬 저장 중)'}
            </span>
          </div>

          {supabaseUserId && (
            <div className="mt-2 flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11px] text-slate-600">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="truncate">
                자동 부여 익명 ID: <code className="font-mono">{supabaseUserId}</code>
              </span>
            </div>
          )}

          {supabaseError && (
            <p className="mt-2 text-[11px] text-rose-600">
              ⚠️ {supabaseError} (현재 데이터는 브라우저 로컬에 안전하게 유지됩니다.)
            </p>
          )}

          {!isEnvConfigured && (
            <div className="mt-3 space-y-2">
              <input
                type="text"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                placeholder="Supabase Project URL (https://xxx.supabase.co)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
              />
              <input
                type="password"
                value={sbAnonKey}
                onChange={(e) => setSbAnonKey(e.target.value)}
                placeholder="Supabase Anon Public Key"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveSupabase}
                  className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  Supabase 연결 적용
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            설정 완료
          </button>
        </div>
      </div>
    </div>
  );
};
