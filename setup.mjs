// First-run setup. Claude runs it while following SETUP.md; it can be run again at any time (update / repair).
//   node setup.mjs --check <folder>            what is ready and what is missing (changes nothing)
//   node setup.mjs <folder>                    create the folders, copy the scripts and skills, fill in the paths
//   node setup.mjs <folder> --install          + FFmpeg (~120 MB), the small Python environment and the speech model, only if missing
//   node setup.mjs <folder> --install --voice  + voice isolation (Demucs + PyTorch, several GB)
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url"; import { spawnSync } from "node:child_process";
const REPO = path.dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2), has = (f) => A.includes(f);
const die = (m) => { console.error("ERRO: " + m); process.exit(1); };
const bad = A.find((a) => a.startsWith("--") && !["--check", "--install", "--voice"].includes(a)); if (bad) die("opção desconhecida " + bad);
const arg = A.find((a) => !a.startsWith("--")); if (!arg) die('diga a pasta. Exemplo: node setup.mjs "D:/MidnightStudio"');
if (process.platform !== "win32") die("os scripts foram feitos e testados só no Windows.");
if (+process.versions.node.split(".")[0] < 20) die("instale o Node.js 20 ou mais novo (nodejs.org).");
const ROOT = path.resolve(arg).replace(/\\/g, "/");
if (!/^[A-Za-z]:\/[A-Za-z0-9_\-./]+$/.test(ROOT)) die(`use um caminho sem espaços nem acentos, por exemplo D:/MidnightStudio (recebi ${ROOT})`);
if ((path.resolve(REPO).replace(/\\/g, "/").toLowerCase() + "/").startsWith(ROOT.toLowerCase() + "/") || (ROOT + "/").toLowerCase().startsWith(path.resolve(REPO).replace(/\\/g, "/").toLowerCase() + "/")) die("a pasta do estúdio e a pasta deste repositório não podem ficar uma dentro da outra.");
const D = { in: ROOT + "/VIDEOS PARA EDITAR", out: ROOT + "/VIDEOS EDITADOS", music: ROOT + "/MUSICAS", studio: ROOT + "/estudio", tools: ROOT + "/ferramentas" };
const SKILLS = (process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude")) + "/skills";
const MAP = { "<STUDIO>": D.studio, "<WORK_DIR>": ROOT, "<TOOLS>": D.tools, "<MUSIC_DIR>": D.music, "<CLAUDE_HOME>": D.tools };
const FF = D.tools + "/ffmpeg/bin/", PY = D.tools + "/kokoro-venv/Scripts/python.exe", DPY = D.tools + "/demucs-venv/Scripts/python.exe";
const env = { ...process.env, TEMP: D.tools + "/temp", TMP: D.tools + "/temp", PIP_CACHE_DIR: process.env.PIP_CACHE_DIR || D.tools + "/pip-cache" };
const ok = (c, a) => { const r = spawnSync(c, a, { encoding: "utf8" }); return !r.error && r.status === 0; };
const run = (c, a) => { const r = spawnSync(c, a, { stdio: "inherit", env }); if (r.error || r.status !== 0) die(`falhou: ${c} ${a.join(" ")}`); };
const ffOk = () => ok(FF + "ffmpeg.exe", ["-version"]) && ok(FF + "ffprobe.exe", ["-version"]);
const hf = (a, o) => spawnSync(`npx -y hyperframes@0.9.67 models ${a}`, { encoding: "utf8", shell: true, env, ...o }); // Parakeet hears Spanish, Portuguese, English...; without it the fallback is English only
const asrOk = () => /parakeet[^\n]*\binstalled\b/.test((hf("list").stdout || "").replace(/not installed/g, ""));
const pyOk = () => ok(PY, ["-c", "import numpy, soundfile"]), voiceOk = () => ok(DPY, ["-c", "import demucs, torch"]);

function fill(p) { // replace the placeholders in one copied file
  if (!/\.(md|mjs|js|sh|py|json|css|txt|html)$/i.test(p)) return;
  // inside bash, "D:/x:$PATH" would split at the drive's colon: write /d/x there
  const s = fs.readFileSync(p, "utf8"), n = s.replace(/<TOOLS>(?=\/ffmpeg\/bin:)/g, "/" + D.tools[0].toLowerCase() + D.tools.slice(2)).replace(/<(STUDIO|WORK_DIR|TOOLS|MUSIC_DIR|CLAUDE_HOME)>/g, (m) => MAP[m]); if (n !== s) fs.writeFileSync(p, n);
}
function copy(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = `${from}/${e.name}`, b = `${to}/${e.name}`;
    if (e.isDirectory()) copy(a, b); else { fs.mkdirSync(to, { recursive: true }); fs.copyFileSync(a, b); fill(b); }
  }
}
function files() {
  for (const d of [...Object.values(D), D.studio + "/auraly-min/src", D.tools + "/temp", D.tools + "/hf-frames"]) fs.mkdirSync(d, { recursive: true });
  copy(REPO + "/studio", D.studio); copy(REPO + "/tools", D.tools);
  const mine = SKILLS + "/midnight-studio";
  if (fs.lstatSync(mine, { throwIfNoEntry: false })?.isSymbolicLink()) console.log("AVISO: a skill midnight-studio daqui é um atalho para outra pasta; não mexi nela.");
  else copy(REPO + "/midnight-studio", mine);
  const kept = [];
  for (const s of fs.readdirSync(REPO + "/deps")) { if (fs.existsSync(`${SKILLS}/${s}`)) kept.push(s); else copy(`${REPO}/deps/${s}`, `${SKILLS}/${s}`); }
  if (kept.length) console.log("Skills que já existiam e ficaram como estavam: " + kept.join(", "));
}
async function ffmpeg() {
  if (ffOk()) return; fs.mkdirSync(FF, { recursive: true });
  const w = spawnSync("where", ["ffmpeg"], { encoding: "utf8" }).stdout?.split(/\r?\n/)[0]; // already on this computer?
  if (w) { try { const dir = path.dirname(fs.realpathSync(w)); for (const f of ["ffmpeg.exe", "ffprobe.exe"]) fs.copyFileSync(path.join(dir, f), FF + f); } catch {} if (ffOk()) return; }
  const U = "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip", get = async (u) => { const r = await fetch(u); if (!r.ok) die(`download ${u}: ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
  console.log("Baixando o FFmpeg (~120 MB)...");
  const zip = await get(U), sum = (await get(U + ".sha256")).toString().trim().split(/\s/)[0];
  if (createHash("sha256").update(zip).digest("hex") !== sum) die("o FFmpeg baixado não confere com a assinatura do site. Tente de novo.");
  const tmp = D.tools + "/temp/ffmpeg", z = tmp + ".zip"; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); fs.writeFileSync(z, zip);
  run(process.env.SystemRoot + "/System32/tar.exe", ["-xf", z, "-C", tmp]);
  const dir = `${tmp}/${fs.readdirSync(tmp)[0]}/bin/`; for (const f of ["ffmpeg.exe", "ffprobe.exe"]) fs.copyFileSync(dir + f, FF + f);
  fs.rmSync(tmp, { recursive: true, force: true }); fs.rmSync(z, { force: true }); if (!ffOk()) die("o FFmpeg não abriu.");
}
function venv(dir, exe) {
  if (ok(exe, ["--version"])) return;
  const base = [["py", ["-3"]], ["python", []]].find(([c, a]) => ok(c, [...a, "-c", "import sys; assert sys.version_info >= (3, 10)"])); if (!base) die("instale o Python 3.10 ou mais novo (python.org) e rode de novo.");
  run(base[0], [...base[1], "-m", "venv", dir]);
}
function check() {
  const rows = [["Git Bash", ok("git", ["--version"]), "git-scm.com"], ["FFmpeg", ffOk(), "--install"], ["Python do corte de pausas", pyOk(), "--install"],
    ["Modelo que entende a fala", asrOk(), "--install"], ["Pastas", Object.values(D).every((d) => fs.existsSync(d)), "node setup.mjs <pasta>"], ["Skill instalada", fs.existsSync(SKILLS + "/midnight-studio/SKILL.md"), "node setup.mjs <pasta>"],
    ["Scripts e efeitos sonoros", fs.existsSync(D.studio + "/auraly-lineart/sfx/kit/pop.wav"), "node setup.mjs <pasta>"]];
  for (const [n, y, h] of rows) console.log(`${y ? "OK   " : "FALTA"} ${n}${y ? "" : "  -> " + h}`);
  console.log(`${voiceOk() ? "OK   " : "OPCIONAL"} Isolar a voz (tira música que já veio no vídeo)${voiceOk() ? "" : "  -> --install --voice"}`);
  const m = fs.existsSync(D.music) ? fs.readdirSync(D.music).filter((f) => /\.(mp3|wav|m4a)$/i.test(f)).length : 0; console.log(`${m ? "OK   " : "FALTA"} Músicas: ${m} em ${D.music}`);
  return rows.every((r) => r[1]);
}
if (has("--check")) process.exit(check() ? 0 : 1);
files();
if (has("--install")) {
  await ffmpeg();
  if (!pyOk()) { venv(D.tools + "/kokoro-venv", PY); run(PY, ["-m", "pip", "install", "-q", "numpy", "soundfile"]); }
  if (!asrOk() && hf("install parakeet", { stdio: "inherit" }).status !== 0) die("não consegui baixar o modelo de fala.");
  if (has("--voice") && !voiceOk()) {
    venv(D.tools + "/demucs-venv", DPY); // the default PyTorch on Windows is CPU only; NVIDIA cards get the CUDA build (much faster)
    run(DPY, ["-m", "pip", "install", "-q", "torch", "torchaudio", ...(ok("nvidia-smi", []) ? ["--index-url", "https://download.pytorch.org/whl/cu128"] : [])]);
    run(DPY, ["-m", "pip", "install", "-q", "demucs", "soundfile"]);
  }
}
console.log("\nPasta do estúdio: " + ROOT); check();
