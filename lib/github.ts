const EXTENSIONS = /\.(cho|chopro|pro|crd)$/i;
export function parseGitHubRepo(url: string) { const m = url.match(/github\.com\/([^/]+)\/([^/#?]+)/i); return m ? { owner:m[1], repo:m[2].replace(/\.git$/,"") } : null; }
export async function importFromUrl(url: string): Promise<{content:string; sourceUrl:string}[]> {
  const repo = parseGitHubRepo(url);
  if (!repo) { const response = await fetch(url); if (!response.ok) throw new Error(`Download non riuscito (${response.status})`); return [{ content:await response.text(), sourceUrl:url }]; }
  const info = await fetch(`https://api.github.com/repos/${repo.owner}/${repo.repo}`); if (!info.ok) throw new Error("Repository GitHub non accessibile");
  const { default_branch } = await info.json();
  const treeResponse = await fetch(`https://api.github.com/repos/${repo.owner}/${repo.repo}/git/trees/${default_branch}?recursive=1`); if (!treeResponse.ok) throw new Error("Impossibile leggere i file del repository");
  const tree = await treeResponse.json(); const files = tree.tree.filter((x:{type:string,path:string}) => x.type === "blob" && EXTENSIONS.test(x.path)).slice(0,500);
  const items = await Promise.all(files.map(async (file:{path:string}) => { const raw = `https://raw.githubusercontent.com/${repo.owner}/${repo.repo}/${default_branch}/${file.path}`; const r=await fetch(raw); return {content:await r.text(),sourceUrl:`https://github.com/${repo.owner}/${repo.repo}/blob/${default_branch}/${file.path}`}; }));
  return items;
}
