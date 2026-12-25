# Primeiros passos

Show this guide right after the install, and whenever the person asks "como começo?", "como funciona?" or "onde coloco os vídeos?".

## As pastas
```
<WORK_DIR>/
  VIDEOS PARA EDITAR/   você coloca aqui os vídeos brutos
  VIDEOS EDITADOS/      os prontos aparecem aqui
  MUSICAS/              suas músicas (.mp3), quanto mais variadas melhor
  estudio/              scripts e projetos (não precisa abrir)
  ferramentas/          FFmpeg e programas (não precisa abrir)
```
The originals are never changed, moved or deleted.

## Como mandar os vídeos
- Vertical (9:16), a pessoa olhando para a câmera, voz clara.
- Nome: `Personagem - Vídeo 1.mp4`, `Personagem - Vídeo 2.mp4`.
- Se o vídeo tem uma abertura gravada separada (hook): `Personagem - Hook 01.mp4` entra antes de `Personagem - Vídeo 1.mp4`.
- Músicas: use só as que você tem direito de usar.

## O que dizer ao Claude
- "Edita os vídeos que coloquei na pasta."
- "Só os vídeos 1 e 2 têm hook."
- "A palavra que a pessoa tem que comentar é RECIBO."
- "Refaz o vídeo 2 com a headline assim: ..."

## O que é feito em cada vídeo
1. Junta o hook, corta pausas, respirações e repetições.
2. Headline no topo nos primeiros segundos, em 2 linhas, alternando 3 estilos: escrita à mão, contorno amarelo e caixa branca.
3. Legenda apagada que acende palavra por palavra.
4. Zoom suave e um único cartão no meio do vídeo chamando para os stories.
5. Uma música diferente em cada vídeo, em fila, sempre baixa, embaixo da voz.

## Padrão de entrega
- `VIDEOS EDITADOS/Personagem.mp4`, `Personagem 2.mp4`, `Personagem 3.mp4` (na ordem dos vídeos). Nunca substitui um arquivo que já existe.
- Se a fala cita uma data: `Personagem 2 (data 25-12).mp4`; vários dias: `Personagem 2 (data 17 a 19-12).mp4`.
- 1080x1920, 30 quadros por segundo, volume em torno de -16 LUFS.
- Antes de entregar, o Claude confere pausas, palavras, volume e as imagens do vídeo.
- `references/meu-padrao.md`, when it exists, has this person's own rules and wins over the ones above.

## Bom saber
- Comece com 1 vídeo curto. O tempo de cada vídeo depende do computador; feche jogos e programas pesados.
- O texto falado nunca é reescrito, só cortado.
- Para mudar o estilo, é só dizer o que gostou e o que não gostou.
