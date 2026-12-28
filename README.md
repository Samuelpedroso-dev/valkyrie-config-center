# Valkyrie

Um curta em 3D conduzido pela rolagem. O Aston Martin Valkyrie sai de um estúdio escuro, atravessa um túnel a 402 km/h e chega ao amanhecer num salar espelhado. Tudo é desenhado ao vivo no navegador.

**[Assistir ao filme](https://samuelpedroso-dev.github.io/valkyrie-config-center/)**

![Aurora](docs/aurora.jpg)

## Versões

| Versão | O que é | Site | Código |
|---|---|---|---|
| v2 | O filme | [Abrir](https://samuelpedroso-dev.github.io/valkyrie-config-center/v2/) | pasta [v2](v2) |
| v1 | O configurador | [Abrir](https://samuelpedroso-dev.github.io/valkyrie-config-center/v1/) | pasta [v1](v1) |

## O filme

São sete atos e um ateliê, com cortes secos entre os planos. Role no seu ritmo ou aperte Assistir e o filme roda sozinho, com trilha.

![Abertura](docs/abertura.jpg)

| Ar | Coração |
|---|---|
| ![Ar](docs/ar.jpg) | ![Coração](docs/coracao.jpg) |

| Dentro | Fuga |
|---|---|
| ![Dentro](docs/dentro.jpg) | ![Fuga](docs/fuga.jpg) |

## Como foi feito

**Letreiros no cenário.** O título de cada ato é um objeto dentro da cena. O carro passa na frente e o chão molhado reflete as letras.

**Lente.** Profundidade de campo, brilho anamórfico, aberração, arrasto de velocidade, granulação e correção de cor, em um processo escrito para placas integradas.

**Luz.** Os painéis do estúdio e as luminárias do túnel são calculados no shader com paralaxe correta, então o reflexo corre pela lataria como numa filmagem.

**Céu.** O amanhecer é gerado uma vez em uma textura panorâmica que serve de fundo, de reflexo e de iluminação.

**Vento.** As linhas de ar seguem o mapa de altura real da carroceria.

**Som.** Trilha, impactos e o V12 são sintetizados com Web Audio. Não existe arquivo de áudio no projeto.

**Modelo.** O arquivo original de 234 MB virou 30 peças animáveis em 8 MB.

Feito com three.js, GSAP e Lenis, em JavaScript puro e sem etapa de build.

## Os doze efeitos

![Salar](docs/salar.jpg)

1. **Ruído procedural.** Uma textura de cinco oitavas, gerada no início e sem emenda, usada em três escalas no sal, no asfalto e no concreto. O mesmo ruído deposita sal fino na lataria.
2. **Mapa de normais.** Relevo do sal em duas escalas e rastro dos pneus com o desenho da banda, sem geometria extra.
3. **Mapa de rugosidade.** Água, vidro, pintura, sal e borracha respondem à luz cada um do seu jeito, com GGX e fresnel de Schlick.
4. **Oclusão de ambiente.** Em espaço de tela e meia resolução, com oito amostras em espiral, e sombra de contato embaixo do carro.
5. **Céu HDRI.** Uma única textura de ponto flutuante serve de fundo, de névoa e de reflexo.
6. **Sombras suaves.** Mapa de 2048 com cinco leituras. A sombra comprida puxa para o azul violeta.
7. **Reflexo planar.** O salar reflete a cena por uma câmera espelhada, com placas de sal que não refletem.
8. **Dispersão de luz.** O sol atravessa os montes de sal, acende a crista e faz os cristais piscarem.
9. **Partículas.** As rodas de trás levantam água no túnel e o ar do salar carrega poeira de sal.
10. **Luz volumétrica.** Fachos nos faróis no túnel e raios de sol que somem quando algo passa na frente.
11. **Desfoque de movimento.** Por pixel, a partir da profundidade, com o carro sempre nítido. A lente abre com a velocidade.
12. **Correção de cor.** Curva ACES, sombras no violeta, altas luzes no âmbar, brilho, vinheta e grão.

## Rodar no computador

```
npx serve
```

## Créditos

Modelo 3D de [chiwei](https://sketchfab.com/3d-models/aston-martin-valkyrie-1ffd7998ae1f4b8ba5a74d8a74b598e2), a partir do original da Casacade Models, sob CC BY 4.0. A lista completa está em [CREDITOS.md](CREDITOS.md).

Projeto conceitual de fã, sem vínculo com a Aston Martin. A velocidade máxima é uma estimativa.

Criado por [Samuel Pedroso](https://linkedin.com/in/samuelpedroso).
