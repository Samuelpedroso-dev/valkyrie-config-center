# Valkyrie Config Center

Configurador 3D do Aston Martin Valkyrie que roda no navegador. A rolagem conduz o carro por seis cenas, do estúdio branco até 402 km/h.

**[Abrir o site](https://samuelpedroso-dev.github.io/valkyrie-config-center/)**

![Cena inicial do configurador](docs/inicio.jpg)

## O que dá para fazer

1. Girar o carro e explorar cinco pontos de vista com rótulos presos ao modelo
2. Ver o ar contornar a lataria, com linhas calculadas a partir da altura real da carroceria
3. Desmontar o carro no ar e acelerar o V12, com som sintetizado no próprio navegador
4. Abrir as portas e entrar no cockpit
5. Acompanhar a corrida até a velocidade máxima estimada
6. Montar a sua versão com pintura, acabamento, detalhes, pinças, faróis e modo noite

| Engenharia | Cockpit |
|---|---|
| ![Vista explodida](docs/engenharia.jpg) | ![Cockpit](docs/cockpit.jpg) |

![Cena de velocidade](docs/velocidade.jpg)

## Como foi feito

O modelo original tinha 234 MB. Ele foi refeito em 30 peças animáveis, na escala real, e comprimido para 8 MB.

A pintura, a fibra de carbono e os painéis de luz são shaders escritos para este projeto. Os reflexos têm paralaxe correta e deslizam pela lataria como num estúdio de verdade, sem depender de pós processamento.

O site mede a placa de vídeo em tempo real e ajusta a resolução. Num notebook com Intel UHD ele rodou entre 43 e 51 quadros por segundo, e o quadro parado sempre sai em resolução cheia.

Feito com three.js, GSAP e Lenis, em JavaScript puro e sem etapa de build.

## Rodar no computador

```
npx serve
```

## Créditos

Modelo 3D de [chiwei](https://sketchfab.com/3d-models/aston-martin-valkyrie-1ffd7998ae1f4b8ba5a74d8a74b598e2), a partir do original da Casacade Models, sob CC BY 4.0. A lista completa está em [CREDITOS.md](CREDITOS.md).

Projeto conceitual de fã, sem vínculo com a Aston Martin.

Criado por [Samuel Pedroso](https://linkedin.com/in/samuelpedroso).
