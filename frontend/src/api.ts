const B = "/api";
async function j(r: Response) {
  if (!r.ok) { let m = r.statusText; try { m = (await r.json()).detail || m; } catch {} throw new Error(m); }
  return r.json();
}
export const api = {
  analyze: (file: File, mode: string, method: string) => { const f = new FormData(); f.append("file", file); f.append("mode", mode); f.append("method", method);
    return fetch(`${B}/analyze`, { method: "POST", body: f }).then(j); },
  history: () => fetch(`${B}/history`).then(j),
  get: (id: number) => fetch(`${B}/history/${id}`).then(j),
  del: (id: number) => fetch(`${B}/history/${id}`, { method: "DELETE" }).then(j),
  clear: () => fetch(`${B}/history?confirm=true`, { method: "DELETE" }).then(j),
  stats: () => fetch(`${B}/stats`).then(j),
  robust: (eps: number) => fetch(`${B}/robustness?eps=${eps}`, { method: "POST" }).then(j),
  lastRobust: () => fetch(`${B}/robustness/latest`).then(j),
  model: () => fetch(`${B}/model`).then(j),
};
export const imgUrl = (id: number, k: "original" | "purified") => `${B}/images/${id}/${k}`;
