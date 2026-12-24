# Primeira instalação (instruções para o Claude)

Someone asked you to install this skill, probably on a computer that has nothing yet. Do the setup **with** them, in their language, in plain words, one step at a time. Do not just copy files and stop: the job is done when they know where to drop a video and have seen the check pass.

1. **Welcome (2-3 lines).** Say what this does: they drop raw talking-head videos in a folder, say "edita os vídeos que coloquei na pasta", and get finished vertical Reels in another folder. Then show the list of what is needed:

   | Precisa | Para quê | Quem instala |
   |---|---|---|
   | Windows 10/11 | os scripts só foram testados nele | - |
   | [Node.js 20+](https://nodejs.org), [Git](https://git-scm.com), [Python 3.10+](https://python.org) | motor de vídeo, comandos, corte de pausas | a pessoa |
   | FFmpeg (~120 MB) | cortar e juntar vídeo | o instalador |
   | Modelo que entende a fala (~650 MB, fica no disco do Windows) | legenda e cortes | o instalador |
   | Navegador de render (~550 MB, fica no disco do Windows) | gerar o vídeo | baixa sozinho no primeiro uso |
   | Isolar a voz (~4 GB com placa NVIDIA, **opcional**) | só se os vídeos já vierem com música ou barulho de fundo | o instalador |
   | Músicas próprias | o repositório não inclui nenhuma | a pessoa |
   | Placa de vídeo NVIDIA (**opcional**) | mais velocidade | - |

2. **Check** `node --version`, `git --version`, `py -3 --version` (or `python --version`). For anything missing, give the official link and wait.
3. **Ask two things only:** which folder to use (suggest a drive with 20 GB or more free, no spaces or accents in the path, e.g. `D:/MidnightStudio`; not this repository's folder; the Windows drive also needs about 2 GB free) and whether their videos already come with music in them (yes → `--voice`).
4. **Say what will be downloaded and its size, and get a yes.** Then, from a clone of this repository:
   ```bash
   node setup.mjs "D:/MidnightStudio" --install            # add --voice if they said yes in step 3
   ```
   It creates the folders, copies the scripts and skills, fills in the paths and prints a check. Existing skills with the same name are kept. It can be run again to repair or update. `node setup.mjs --check "D:/MidnightStudio"` changes nothing.
5. **Fix every `FALTA` line** except the music, which only the person can add. Say plainly if something could not be fixed.
6. **Give the tutorial.** Read `midnight-studio/references/primeiros-passos.md` and present it in short parts: the folders, how to name the videos, what to say, what comes back. Ask about their own standard: character names, the language of the videos, the keyword people comment, and how the finished files should be named. Write the answers in `~/.claude/skills/midnight-studio/references/meu-padrao.md` (create it; an update never overwrites it).
7. **Tell them to open a new Claude Code session**, so the skill loads, put **one** short video in `VIDEOS PARA EDITAR` and say "edita o vídeo que coloquei na pasta". The first run is slower: it downloads the render browser.
