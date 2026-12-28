# 765LT, o filme

Um curta de 30 segundos com o McLaren 765LT. Cada quadro foi calculado raio a raio, corrigido como filme e montado com gravações reais de motor, portão e pista.

**[Assistir ao filme](https://samuelpedroso-dev.github.io/valkyrie-config-center/)**

![765LT](docs/v3/capa.jpg)

## Versões

| Versão | O que é | Site | Código |
|---|---|---|---|
| v3 | O filme 765LT | [Abrir](https://samuelpedroso-dev.github.io/valkyrie-config-center/v3/) | pasta [v3](v3) |
| v2 | Valkyrie, o filme de rolagem | [Abrir](https://samuelpedroso-dev.github.io/valkyrie-config-center/v2/) | pasta [v2](v2) |
| v1 | Valkyrie, o configurador | [Abrir](https://samuelpedroso-dev.github.io/valkyrie-config-center/v1/) | pasta [v1](v1) |

## O site

**Sala.** O filme abre em tela cheia, com som.

**Ilha de edição.** A linha do tempo real do corte, com os 19 planos e a onda do som. Passe por cima para ver qualquer quadro e clique para assistir a partir dali.

**Passeio.** 144 quadros de estúdio conduzidos pela rolagem, do farol ao escape.

**Giro.** 72 fotos por cor, em quatro cores, para girar o carro com o dedo ou o mouse.

**Antes e depois.** O quadro cru do render ao lado do quadro final.

| Tinta | Portão |
|---|---|
| ![Tinta](docs/v3/tinta.jpg) | ![Portão](docs/v3/portao.jpg) |

| Fuga | Fim |
|---|---|
| ![Fuga](docs/v3/fuga.jpg) | ![Fim](docs/v3/fim.jpg) |

## Como a v3 foi feita

**Tinta.** Três camadas físicas. Base metálica, flocos com normal própria e verniz com uma leve casca de laranja.

**Luz.** Render por traçado de caminhos no Blender Cycles, com céu real em alta faixa dinâmica e um sol posicionado para cada plano.

**Lente.** Profundidade de campo e arrasto de movimento físicos. Brilho, halação, risco anamórfico, aberração e grão entram na correção de cor.

**Corte.** 672 quadros de imagem a 24 por segundo, com os cortes no compasso de 120 batidas por minuto.

**Som.** 48 gravações em domínio público, com efeito Doppler nas passagens e reverberação própria. Nada é sintetizado.

**Cena aberta.** Os roteiros de materiais, cenários, planos, som e cor estão em [v3/bastidores](v3/bastidores).

## A v2, Valkyrie

Um curta em 3D conduzido pela rolagem, desenhado ao vivo no navegador. São sete atos e um ateliê, com cortes secos entre os planos. Role no seu ritmo ou aperte Assistir e o filme roda sozinho, com trilha.

![Abertura](docs/abertura.jpg)

| Ar | Coração |
|---|---|
| ![Ar](docs/ar.jpg) | ![Coração](docs/coracao.jpg) |

| Dentro | Fuga |
|---|---|
| ![Dentro](docs/dentro.jpg) | ![Fuga](docs/fuga.jpg) |

### Como a v2 foi feita

**Letreiros no cenário.** O título de cada ato é um objeto dentro da cena. O carro passa na frente e o chão molhado reflete as letras.

**Lente.** Profundidade de campo, brilho anamórfico, aberração, arrasto de velocidade, granulação e correção de cor, em um processo escrito para placas integradas.

**Luz.** Os painéis do estúdio e as luminárias do túnel são calculados no shader com paralaxe correta, então o reflexo corre pela lataria como numa filmagem.

**Céu.** O amanhecer é gerado uma vez em uma textura panorâmica que serve de fundo, de reflexo e de iluminação.

**Vento.** As linhas de ar seguem o mapa de altura real da carroceria.

**Som.** Trilha, impactos e o V12 são sintetizados com Web Audio. Não existe arquivo de áudio no projeto.

**Modelo.** O arquivo original de 234 MB virou 30 peças animáveis em 8 MB.

Feito com three.js, GSAP e Lenis, em JavaScript puro e sem etapa de build.

## Rodar no computador

```
npx serve
```

## Créditos

McLaren 765LT modelado por [Zain Jafar](https://sketchfab.com/3d-models/mclaren-765lt-3ec7192e747a4cad9e82c1681aef6112), sob CC BY 4.0. Aston Martin Valkyrie de [chiwei](https://sketchfab.com/3d-models/aston-martin-valkyrie-1ffd7998ae1f4b8ba5a74d8a74b598e2), a partir do original da Casacade Models, sob CC BY 4.0. Lista completa em [CREDITOS.md](CREDITOS.md).

Projeto de fã, sem vínculo com a McLaren ou a Aston Martin.

Criado por [Samuel Pedroso](https://linkedin.com/in/samuelpedroso).
