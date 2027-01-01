# Meu guarda-roupa

Jogo de vestir uma boneca de papel ilustrada com as próprias roupas, dentro de uma janela de programa de pintura cor-de-rosa. Tudo em SVG e módulos JavaScript, sem dependências e sem etapa de build.

- `js/boneca.js`: corpo, rosto, cabelos e poses, calculados a partir das medidas e dos ajustes.
- `js/pecas.js`: tipos de peça, estampas, tecidos e o desenho de cada roupa sobre o corpo; `caixaFoto` e `encaixe` posicionam as fotos recortadas (`enc`: largura do corpo, centro, topo e barra da peça na foto; `um`: um pé só, espelhado em par; `ml`: manga comprida).
- `js/cena.js`: junta boneca e roupas em camadas; miniaturas.
- `js/recorte.js`: tira o fundo da foto no próprio navegador, com varinha, borracha, restaurar e contorno.
- `js/dados.js`: peças de exemplo (somem quando há dez ou mais peças próprias), rostos prontos e gravação (banco do artefato; fora dele, `localStorage`).
- `js/app.js`: interface e sorteio de looks (aba Aleatório: cores que combinam ou sem regras, segurar peças, trocar uma só).

Para abrir: `python3 -m http.server` nesta pasta. Fora do Claude, os dados ficam só no navegador e os recursos que usam o Claude somem.

`antigo-3d/` guarda a primeira versão, com avatar 3D. As licenças em `antigo-3d/vendor` e `antigo-3d/data` valem só para ela.
