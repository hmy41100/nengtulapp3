import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  Download,
  ExternalLink,
  Github,
  Loader2,
  LogOut,
  Upload,
  X,
} from 'lucide-react';
import { GitHubConfig, NengtulSyncPayload } from '../types';
import { formatDateTimeKorean } from '../utils/date';
import {
  findExistingNengtulGist,
  pullFromGitHubGist,
  pullFromGitHubRepo,
  pushToGitHubGist,
  pushToGitHubRepo,
  verifyGitHubToken,
} from '../utils/githubSync';

interface GitHubSyncModalProps {
  isOpen: boolean;
  config: GitHubConfig;
  currentPayload: NengtulSyncPayload;
  onUpdateConfig: (next: GitHubConfig) => void;
  onApplyImportedData: (payload: NengtulSyncPayload) => void;
  onClose: () => void;
}

export const GitHubSyncModal: React.FC<GitHubSyncModalProps> = ({
  isOpen,
  config,
  currentPayload,
  onUpdateConfig,
  onApplyImportedData,
  onClose,
}) => {
  const [tokenInput, setTokenInput] = useState(config.token);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleConnect = async () => {
    if (!tokenInput.trim()) {
      setStatusMsg({ type: 'err', text: 'GitHub Personal Access Token을 입력해 주세요.' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const user = await verifyGitHubToken(tokenInput);
      let gistId = config.gistId;
      if (!gistId && config.mode === 'gist') {
        const found = await findExistingNengtulGist(tokenInput);
        if (found) gistId = found;
      }
      onUpdateConfig({
        ...config,
        token: tokenInput.trim(),
        gistId,
        repoOwner: config.repoOwner || user.login,
        connectedUser: user,
      });
      setStatusMsg({
        type: 'ok',
        text: `@${user.login} 계정과 성공적으로 연결되었습니다!`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'GitHub 연결 실패',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = () => {
    setTokenInput('');
    onUpdateConfig({
      ...config,
      token: '',
      connectedUser: null,
      autoSync: false,
    });
    setStatusMsg({ type: 'ok', text: 'GitHub 연결을 해제했습니다.' });
  };

  const handlePush = async () => {
    if (!config.token) {
      setStatusMsg({ type: 'err', text: '먼저 GitHub 토큰으로 계정을 연결해 주세요.' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const now = new Date().toISOString();
      if (config.mode === 'gist') {
        const newGistId = await pushToGitHubGist(config.token, config.gistId, currentPayload);
        onUpdateConfig({ ...config, gistId: newGistId, lastSyncedAt: now });
        setStatusMsg({
          type: 'ok',
          text: `GitHub Gist에 식재료 ${currentPayload.ingredients.length}개를 백업했습니다!`,
        });
      } else {
        await pushToGitHubRepo(config, currentPayload);
        onUpdateConfig({ ...config, lastSyncedAt: now });
        setStatusMsg({
          type: 'ok',
          text: `${config.repoOwner}/${config.repoName} 저장소에 커밋·백업했습니다!`,
        });
      }
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'GitHub 저장 실패',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePull = async () => {
    if (!config.token) {
      setStatusMsg({ type: 'err', text: '먼저 GitHub 토큰으로 계정을 연결해 주세요.' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const payload =
        config.mode === 'gist'
          ? await pullFromGitHubGist(config.token, config.gistId)
          : await pullFromGitHubRepo(config);

      onApplyImportedData(payload);
      onUpdateConfig({ ...config, lastSyncedAt: new Date().toISOString() });
      setStatusMsg({
        type: 'ok',
        text: `GitHub에서 식재료 ${payload.ingredients.length}개 데이터를 불러왔습니다!`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'GitHub 불러오기 실패',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(currentPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nengtul-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as NengtulSyncPayload;
        if (!Array.isArray(parsed.ingredients)) {
          throw new Error('올바른 냉털앱 백업 JSON 파일이 아닙니다.');
        }
        onApplyImportedData(parsed);
        setStatusMsg({
          type: 'ok',
          text: `파일에서 식재료 ${parsed.ingredients.length}개를 복원했습니다!`,
        });
      } catch (err) {
        setStatusMsg({
          type: 'err',
          text: err instanceof Error ? err.message : 'JSON 파일 읽기 오류',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <Github className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">GitHub 클라우드 연동 & 백업</h2>
              <p className="text-xs text-slate-500">
                PC·모바일 간 식재료 데이터를 GitHub Gist 또는 Repository와 동기화합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {statusMsg && (
          <div
            className={`mb-4 rounded-2xl border px-4 py-3 text-xs font-medium ${
              statusMsg.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Connected User Card or Token Input */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          {config.connectedUser ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={config.connectedUser.avatarUrl}
                  alt={config.connectedUser.login}
                  className="h-10 w-10 rounded-full border border-slate-200"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <span>@{config.connectedUser.login}</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="text-xs text-slate-500">
                    최근 동기화: {formatDateTimeKorean(config.lastSyncedAt)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-3.5 w-3.5" /> 연결 해제
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  GitHub Personal Access Token (PAT)
                </label>
                <a
                  href="https://github.com/settings/tokens/new?scopes=gist,repo&description=Nengtul%20App%20Sync"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  토큰 발급하기 <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="ghp_... 또는 github_pat_..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : '계정 연결'}
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                * 토큰은 브라우저(localStorage)에만 안전하게 저장되며, <code>gist</code>(비공개 Gist 동기화) 또는{' '}
                <code>repo</code>(저장소 파일 백업) 권한이 필요합니다.
              </p>
            </div>
          )}
        </div>

        {/* Sync Mode Selector */}
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-bold text-slate-700">동기화 방식 선택</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdateConfig({ ...config, mode: 'gist' })}
              className={`rounded-2xl border p-3 text-left transition ${
                config.mode === 'gist'
                  ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-400'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-bold text-slate-900">🔒 비공개 Gist 동기화 (추천)</div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                별도 저장소 설정 없이 내 계정에 자동 저장
              </div>
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ ...config, mode: 'repo' })}
              className={`rounded-2xl border p-3 text-left transition ${
                config.mode === 'repo'
                  ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-400'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-bold text-slate-900">📁 Repository 직접 커밋</div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                지정한 GitHub 저장소 JSON 파일로 백업
              </div>
            </button>
          </div>

          {config.mode === 'gist' ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Gist ID <span className="font-normal text-slate-400">(비워두면 첫 저장 시 자동 생성)</span>
              </label>
              <input
                type="text"
                value={config.gistId}
                onChange={(e) => onUpdateConfig({ ...config, gistId: e.target.value })}
                placeholder="자동 생성됨 또는 기존 Gist ID 붙여넣기"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">소유자 (Owner)</label>
                <input
                  type="text"
                  value={config.repoOwner}
                  onChange={(e) => onUpdateConfig({ ...config, repoOwner: e.target.value })}
                  placeholder="예: your-github-id"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">저장소 (Repo)</label>
                <input
                  type="text"
                  value={config.repoName}
                  onChange={(e) => onUpdateConfig({ ...config, repoName: e.target.value })}
                  placeholder="예: nengtul-app"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">브랜치 (Branch)</label>
                <input
                  type="text"
                  value={config.repoBranch}
                  onChange={(e) => onUpdateConfig({ ...config, repoBranch: e.target.value })}
                  placeholder="main"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">파일 경로 (Path)</label>
                <input
                  type="text"
                  value={config.repoPath}
                  onChange={(e) => onUpdateConfig({ ...config, repoPath: e.target.value })}
                  placeholder="data/nengtul-data.json"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          {/* Auto sync + Push/Pull buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={config.autoSync}
                disabled={!config.connectedUser}
                onChange={(e) => onUpdateConfig({ ...config, autoSync: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              재료 변경 시 자동 백업 (디바운스)
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handlePull}
                disabled={busy || !config.connectedUser}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <CloudDownload className="h-4 w-4 text-sky-600" />
                불러오기 (Pull)
              </button>
              <button
                type="button"
                onClick={handlePush}
                disabled={busy || !config.connectedUser}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CloudUpload className="h-4 w-4" />
                )}
                GitHub에 저장 (Push)
              </button>
            </div>
          </div>
        </div>

        {/* Local JSON Backup & GitHub Pages note */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">오프라인 파일 백업 / 복원</span>
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJSON}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" /> JSON 가져오기
              </button>
              <button
                type="button"
                onClick={handleExportJSON}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> JSON 내보내기
              </button>
            </div>
          </div>
          <p className="mt-3 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
            💡 <strong>GitHub Pages 배포 지원:</strong> 빌드 결과물이 <code>docs/</code> 폴더에
            생성되므로 GitHub 저장소의 <strong>Settings → Pages → Deploy from a branch</strong>에서{' '}
            <code>main</code> 브랜치와 <code>/docs</code> 폴더를 선택해 바로 배포할 수 있습니다.
          </p>
        </div>
      </div>
    </div>
  );
};
