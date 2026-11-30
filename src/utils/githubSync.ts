import { GitHubConfig, NengtulSyncPayload } from '../types';

const GIST_FILENAME = 'nengtul-fridge-data.json';
const GIST_DESCRIPTION = '냉털앱 (Nengtul App) 식재료 및 레시피 동기화 데이터';

function githubHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export async function verifyGitHubToken(token: string): Promise<{
  login: string;
  avatarUrl: string;
  name?: string;
}> {
  const res = await fetch('https://api.github.com/user', {
    headers: githubHeaders(token),
  });
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('유효하지 않은 GitHub 토큰입니다. 토큰을 다시 확인해 주세요.');
    }
    throw new Error(`GitHub 인증 오류 (${res.status})`);
  }
  const user = await res.json();
  return {
    login: user.login,
    avatarUrl: user.avatar_url,
    name: user.name || undefined,
  };
}

export async function findExistingNengtulGist(token: string): Promise<string | null> {
  const res = await fetch('https://api.github.com/gists?per_page=30', {
    headers: githubHeaders(token),
  });
  if (!res.ok) return null;
  const gists = (await res.json()) as Array<{ id: string; files: Record<string, unknown> }>;
  const match = gists.find((g) => g.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME));
  return match ? match.id : null;
}

export async function pushToGitHubGist(
  token: string,
  gistId: string,
  payload: NengtulSyncPayload
): Promise<string> {
  const content = JSON.stringify(payload, null, 2);

  if (gistId.trim()) {
    const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId.trim())}`, {
      method: 'PATCH',
      headers: {
        ...githubHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        files: {
          [GIST_FILENAME]: { content },
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`GitHub Gist 업데이트 실패 (${res.status})`);
    }
    const updated = await res.json();
    return updated.id as string;
  }

  // Create a new secret Gist
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      ...githubHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [GIST_FILENAME]: { content },
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`GitHub Gist 생성 실패 (${res.status}). gist 권한을 확인해 주세요.`);
  }
  const created = await res.json();
  return created.id as string;
}

export async function pullFromGitHubGist(
  token: string,
  gistId: string
): Promise<NengtulSyncPayload> {
  const targetId = gistId.trim() || (await findExistingNengtulGist(token));
  if (!targetId) {
    throw new Error('연결된 Gist를 찾을 수 없습니다. 먼저 "GitHub에 저장"을 실행해 주세요.');
  }

  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(targetId)}`, {
    headers: githubHeaders(token),
  });
  if (!res.ok) {
    throw new Error(`GitHub Gist 불러오기 실패 (${res.status})`);
  }
  const gist = await res.json();
  const file = gist?.files?.[GIST_FILENAME];
  if (!file?.content) {
    throw new Error(`Gist 안에 ${GIST_FILENAME} 파일이 없습니다.`);
  }
  return JSON.parse(file.content) as NengtulSyncPayload;
}

export async function pushToGitHubRepo(
  config: GitHubConfig,
  payload: NengtulSyncPayload
): Promise<void> {
  const owner = config.repoOwner.trim();
  const repo = config.repoName.trim();
  const branch = config.repoBranch.trim() || 'main';
  const path = config.repoPath.trim().replace(/^\/+/, '') || 'data/nengtul-data.json';

  if (!owner || !repo) {
    throw new Error('GitHub 저장소 소유자(Owner)와 저장소 이름(Repo)을 입력해 주세요.');
  }

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;

  // Check if file already exists to obtain its SHA
  let existingSha: string | undefined;
  const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers: githubHeaders(config.token),
  });
  if (checkRes.ok) {
    const existingData = await checkRes.json();
    existingSha = existingData.sha;
  }

  const content = utf8ToBase64(JSON.stringify(payload, null, 2));
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...githubHeaders(config.token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: `chore(nengtul): 냉장고 식재료 데이터 동기화 (${new Date().toLocaleDateString('ko-KR')})`,
      content,
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`GitHub 저장소 업로드 실패 (${putRes.status}): ${errText.slice(0, 150)}`);
  }
}

export async function pullFromGitHubRepo(config: GitHubConfig): Promise<NengtulSyncPayload> {
  const owner = config.repoOwner.trim();
  const repo = config.repoName.trim();
  const branch = config.repoBranch.trim() || 'main';
  const path = config.repoPath.trim().replace(/^\/+/, '') || 'data/nengtul-data.json';

  if (!owner || !repo) {
    throw new Error('GitHub 저장소 소유자(Owner)와 저장소 이름(Repo)을 입력해 주세요.');
  }

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path
    .split('/')
    .map(encodeURIComponent)
    .join('/')}?ref=${encodeURIComponent(branch)}`;

  const res = await fetch(apiUrl, {
    headers: githubHeaders(config.token),
  });
  if (!res.ok) {
    throw new Error(`GitHub 저장소에서 데이터를 찾지 못했습니다 (${res.status}).`);
  }
  const data = await res.json();
  if (!data.content) {
    throw new Error('파일 내용이 비어 있습니다.');
  }
  const decoded = base64ToUtf8(data.content);
  return JSON.parse(decoded) as NengtulSyncPayload;
}
