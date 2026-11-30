import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { AIProvider, AISettings } from '../types';

interface AISettingsModalProps {
  isOpen: boolean;
  settings: AISettings;
  onUpdate: (next: AISettings) => void;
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
  onUpdate,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">AI 레시피 엔진 설정</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
