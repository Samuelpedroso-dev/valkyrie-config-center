# Valkyrie

Um curta em 3D conduzido pela rolagem. O Aston Martin Valkyrie sai de um estúdio escuro, atravessa um túnel a 402 km/h e chega ao amanhecer num salar espelhado. Tudo é desenhado ao vivo no navegador.

**[Assistir ao filme](https://samuelpedroso-dev.github.io/valkyrie-config-center/)**

![Aurora](docs/aurora.jpg)

## Versões

| Versão | O que é | Site | Código |
|---|---|---|---|
| v2 | O filme | [Abrir](https://samuelpedroso-dev.github.io/valkyrie-config-center/) | raiz do repositório |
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

## Rodar no computador

```
npx serve
```

## Créditos

Modelo 3D de [chiwei](https://sketchfab.com/3d-models/aston-martin-valkyrie-1ffd7998ae1f4b8ba5a74d8a74b598e2), a partir do original da Casacade Models, sob CC BY 4.0. A lista completa está em [CREDITOS.md](CREDITOS.md).

Projeto conceitual de fã, sem vínculo com a Aston Martin. A velocidade máxima é uma estimativa.

Criado por [Samuel Pedroso](https://linkedin.com/in/samuelpedroso).
