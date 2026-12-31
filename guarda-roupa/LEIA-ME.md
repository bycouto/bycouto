# Meu guarda-roupa

Provador 3D: um avatar com o seu corpo, rosto e cabelo veste as suas roupas. Abra `index.html` por um servidor local (`python3 -m http.server`).

- `js/corpo.js`, `avatar.js`, `cachos.js`: corpo, medidas em cm, pele, cabelo e poses
- `js/roupas.js`: cortes, estampas e tecidos, gerados por código
- `js/dados.js`: peças de exemplo e gravação; `js/app.js`: telas
- `tools/bake.py`: gera a pasta `data/` a partir dos arquivos do MakeHuman

## Origem dos materiais

- Corpo, formatos e esqueleto: MakeHuman / MPFB2, CC0, via pacote `anny` (PyPI).
- Cabelos prontos, sobrancelhas, cílios, olhos e dois calçados: itens de sistema do MakeHuman, via pacote npm `makehuman-data` 0.0.2. A comunidade MakeHuman os publica como CC0, mas o texto desse pacote antigo cita AGPL. Confirme antes de uso comercial.
- three.js 0.167.1: MIT (`vendor/three-LICENSE.txt`).
