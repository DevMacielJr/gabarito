# Arquitetura do Gabaritô

Este documento explica como o projeto está organizado e por que algumas decisões foram tomadas.

## Visão geral

O Gabaritô é um **PWA (Progressive Web App)** estático: HTML, CSS e JavaScript puro, sem framework, sem etapa de build e sem servidor próprio. Ele é publicado no GitHub Pages e instalado no iPhone pelo Safari ("Adicionar à Tela de Início").

```
┌──────────────── iPhone ────────────────┐
│                                        │
│  PWA (Safari)  ── localStorage         │
│     │   │                              │
│     │   └── service worker (offline)   │
│     │                                  │
│     ├── scriptable:///run/Gabarito?…  ─┼─▶ Scriptable ─▶ widgets + notificações
│     │                                  │
└─────┼──────────────────────────────────┘
      │ (opcional)
      ▼
  Supabase (Postgres)  ── funções RPC get_progresso / set_progresso
```

## Estrutura de pastas

```
index.html              página única; carrega os scripts em ordem
style.css               estilos (tema claro e escuro por variáveis CSS)
sw.js                   service worker: rede primeiro, cache como reserva
manifest.webmanifest    metadados do app instalável
questoes.csv            banco padrão: IBGE Recenseador (235 questões)
questoes-geral.csv      banco alternativo: concursos em geral (150 questões)

js/
  base.js        constantes, utilidades, armazenamento, datas, estado do jogador
                 (XP, foguinho, protetores, vidas) e registro de cada resposta
  desafios.js    desafios da semana
  questoes.js    leitura de CSV e planilha do Google; montagem da trilha
  capi.js        mascote em SVG (com humores) e ícones de linha
  ui.js          toast, folhas, modais, sons e confete
  telas.js       telas: trilha, treinar, perfil, ajustes e boas-vindas
  licao.js       motor da lição (correção, combo, vidas, resultado)
  simulado.js    simulado cronometrado e prova completa do edital
  widget.js      integração com o widget (Scriptable) e backup em arquivo
  nuvem.js       sincronização com o Supabase e tema claro/escuro
  acoes.js       ações dos botões (delegação de eventos) e eventos da página
  main.js        inicialização

widget/          script do Scriptable e imagens pré-renderizadas do widget
tests/           testes ponta a ponta e de acessibilidade (Playwright + axe-core)
docs/            imagens do README
tools/           geração das imagens do widget, prévias e Lighthouse
```

## Fluxo de dados

1. **Estado único (`S`)** em `base.js`: XP, dias estudados, lições feitas, caderno de erros, estatísticas, desafios e configurações. Ele é salvo no `localStorage` a cada mudança (`save()`), com `updatedAt` para a sincronização.
2. **Questões (`Q`)** vêm do CSV padrão, de um CSV importado ou de uma planilha do Google. `questoes.js` normaliza os cabeçalhos (aceita sinônimos), detecta o separador e gera um id estável por questão (hash do conteúdo), para o progresso não se perder quando o banco muda.
3. **Trilha (`T`)**: cada matéria vira uma unidade, cada assunto vira lições de até 5 questões.
4. **Renderização**: `render()` gera o HTML da tela atual como texto e o coloca no `#app`. Não há DOM virtual: as telas são pequenas, e a renderização completa fica simples e previsível.
5. **Ações**: um único ouvinte de clique lê `data-act` do botão e chama a função correspondente no mapa `A` (`acoes.js`).

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| **JavaScript puro, sem build** | O app precisava ser editável e publicável sem instalar nada, inclusive pelo próprio GitHub. Para ~1.100 linhas, um framework traria mais configuração do que benefício. |
| **Scripts clássicos carregados em ordem** em vez de ES modules | Os arquivos compartilham o estado global (`S`, `Q`, `LS`…) sem empacotador. Migrar para ES modules com um objeto de estado explícito é o próximo passo natural. |
| **Widget via Scriptable** | Widgets nativos exigem Xcode (e um Mac). O Scriptable é gratuito: o PWA abre `scriptable:///run/Gabarito?streak=…`, e o script salva os dados, desenha o widget e agenda as notificações locais. |
| **Imagens do widget pré-renderizadas** | O Scriptable desenha mal SVG. As ilustrações da mascote são geradas como PNG pelo Playwright (`tools/gerar-imagens-widget.js`) e baixadas uma vez pelo script. |
| **Service worker "rede primeiro"** | Atualizações aparecem na hora quando há internet, e o app continua abrindo offline com o cache. |
| **Nuvem opcional com Supabase** | Plano gratuito, sem servidor para manter. A tabela fica fechada (RLS ativo e nenhuma política). O acesso é só por duas funções `security definer`, que exigem um código de sincronização de 16 ou mais caracteres, gerado com `crypto.getRandomValues`. |
| **Última escrita vence** (`updatedAt`) | Uso por uma pessoa em poucos aparelhos. Na primeira conexão, o app pergunta qual progresso manter, em vez de mesclar. |
| **Revisão espaçada (Leitner)** | Cada erro entra na caixa 0 e volta em 1, 3, 7 e 15 dias. Acertar na revisão sobe de caixa; depois da última, a questão sai do caderno. |
| **Ids por hash do conteúdo** | Reimportar a planilha não duplica questões nem apaga o histórico de erros. |
| **Datas no fuso local** (`dkey`) | O foguinho depende do "dia" do usuário, não do UTC. |
| **Paleta com contraste AA** | As cores de destaque foram escurecidas até o texto branco sobre elas ter contraste de pelo menos 4,5:1. No tema escuro, o texto colorido usa tons claros, e as superfícies com texto branco mantêm os tons escuros. O teste de acessibilidade impede regressões. |
| **Boas-vindas antes do banco** | Na primeira visita, a tela de boas-vindas aparece antes de baixar o CSV de questões, que ela não usa. Isso baixou o LCP simulado de 4,2 s para 2,6 s. |

## Regras do jogo (onde estão no código)

- **Foguinho e protetores:** `streakInfo()` e `applyFreezes()` em `base.js`. Um protetor a cada 7 dias seguidos (máximo 2), gasto automaticamente para cobrir dias perdidos.
- **Vidas:** `regenHearts()` e `loseHeart()` em `base.js`. São 20 vidas, com 1 recuperada a cada 30 minutos.
- **Desafios da semana:** `weekChallenges()` em `desafios.js`. Três desafios sorteados de forma determinística pela semana (mesma semana, mesmos desafios em qualquer aparelho).
- **Prova completa:** `PROVA` em `simulado.js`. São 15 + 15 + 30 questões em 4 horas, com a regra de aprovação do edital (mínimo de 18 pontos e 1 por disciplina).

## Testes

`npm test` roda a suíte do Playwright num iPhone simulado (Chromium). Os testes cobrem:

- integridade dos bancos de questões (colunas, gabaritos, alternativas repetidas, duplicatas);
- boas-vindas, lição perfeita, erro com explicação, vidas, foguinho e protetor;
- prova completa com a regra de aprovação, simulado, filtros, pontos fracos e desafios;
- modo escuro, troca de banco, atualização do banco padrão e sincronização entre dois aparelhos com o Supabase simulado;
- acessibilidade: o axe-core verifica as regras WCAG 2.1 A e AA em todas as telas, nos temas claro e escuro.

`npm run lighthouse` (com `npm start` rodando em outro terminal) gera o relatório do Lighthouse em `.lighthouse/`.

O GitHub Actions roda tudo a cada envio (`.github/workflows/testes.yml`).
