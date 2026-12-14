# Gabaritô

[![Testes](https://github.com/DevMacielJr/gabarito/actions/workflows/testes.yml/badge.svg)](https://github.com/DevMacielJr/gabarito/actions/workflows/testes.yml)
![Lighthouse: desempenho 97, acessibilidade 100, boas práticas 100, SEO 100](https://img.shields.io/badge/Lighthouse-97%20%C2%B7%20100%20%C2%B7%20100%20%C2%B7%20100-brightgreen)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)

**Estudar para concurso exige constância, mas os bancos de questões são feitos para sessões longas no computador, não para 15 minutos por dia no celular.**
O Gabaritô transforma o edital numa trilha diária de questões curtas, com foguinho, metas, simulados cronometrados e widget na tela do iPhone. É gratuito, funciona offline e não precisa de Mac nem de App Store.

**[Testar no navegador →](https://devmacieljr.github.io/gabarito/)** (funciona no computador; no celular, dá para instalar na tela de início)

![Telas do Gabaritô: trilha, correção de uma questão, resultado da prova completa e tema escuro](docs/capa.png)

## O que ele faz

- **Trilha por assunto:** cada matéria vira uma unidade, e cada assunto vira lições de até 5 questões. Errou? A Capi (a capivara mascote) mostra a resposta certa e o comentário.
- **Foguinho, metas e protetores:** meta diária de questões, sequência de dias, protetor ganho a cada 7 dias seguidos e calendário de estudo.
- **Caderno de erros com revisão espaçada:** cada erro volta em 1, 3, 7 e 15 dias (sistema de Leitner).
- **Simulados:** prova cronometrada com correção só no final, mapa das questões e a **prova completa do IBGE (Recenseador)**, com a distribuição e a regra de aprovação do edital.
- **Treino personalizado e pontos fracos:** filtros por matéria, assunto, banca, ano e tipo, e o perfil mostra os assuntos em que você mais erra.
- **Desafios da semana**, **modo escuro** e **sincronização opcional** entre aparelhos (Supabase).
- **Widget e lembretes no iPhone** pelo app gratuito Scriptable, incluindo widgets da tela bloqueada.
- **Suas próprias questões:** importe um CSV ou ligue uma planilha do Google.

<p>
  <img src="docs/treinar.png" width="32%" alt="Tela Treinar com a prova completa e o treino personalizado">
  <img src="docs/perfil.png" width="32%" alt="Perfil com foguinho, recorde, XP e calendário">
  <img src="docs/licao-erro.png" width="32%" alt="Questão respondida errado, com a resposta certa e o comentário">
</p>

<p><img src="widget/previa.png" width="60%" alt="Prévia dos widgets da tela de início e da tela bloqueada do iPhone"></p>

## Tecnologias

| Parte | Como foi feita |
|---|---|
| App | HTML, CSS e **JavaScript puro**, sem framework e sem etapa de build. É um PWA instalável, com service worker para funcionar offline. |
| Dados | `localStorage` no aparelho; questões em CSV ou numa planilha do Google publicada. |
| Nuvem (opcional) | **Supabase** (Postgres): tabela fechada com RLS e acesso só por duas funções `security definer`. |
| Widget | Script para o **Scriptable** (iOS), com imagens da mascote pré-renderizadas pelo Playwright. |
| Qualidade | **Playwright** (testes ponta a ponta), **axe-core** (acessibilidade WCAG 2.1 AA), **Lighthouse** e **GitHub Actions**. |

## Decisões técnicas

- **Sem framework e sem build.** O app precisava ser publicado e editado só pelo GitHub, até pelo celular. O código fica em 12 arquivos pequenos em `js/`, cada um com uma responsabilidade.
- **Widget sem Xcode.** Widgets nativos exigem um Mac. O PWA abre um link `scriptable:///run/...` com os dados, e o Scriptable desenha o widget e agenda as notificações.
- **Nuvem sem servidor e sem login.** Um código de sincronização aleatório (16 ou mais caracteres) identifica o progresso. A tabela não aceita acesso direto, só pelas funções do banco. Conflitos usam "última escrita vence", e o app pergunta qual progresso manter na primeira conexão.
- **Ids por hash do conteúdo.** Reimportar a planilha não duplica questões nem apaga o histórico de erros.
- **Acessibilidade medida, não presumida.** A paleta foi ajustada para contraste AA nos dois temas, e um teste com axe-core roda em todas as telas a cada envio.

Os detalhes, o fluxo de dados e onde fica cada regra estão em **[ARQUITETURA.md](ARQUITETURA.md)**.

## Qualidade

| Lighthouse (celular) | Nota |
|---|---|
| Desempenho | 97 |
| Acessibilidade | 100 |
| Boas práticas | 100 |
| SEO | 100 |

Medido com o Lighthouse 12 em modo celular (4G simulado), no servidor local sem compressão. O GitHub Pages serve os arquivos comprimidos.

Os 25 testes cobrem a integridade dos bancos de questões, a lição, as vidas, o foguinho, a prova completa com a regra do edital, os simulados, os filtros, os desafios, o modo escuro, a troca e a atualização do banco, a sincronização entre dois aparelhos (com o Supabase simulado) e a acessibilidade de todas as telas.

## Rodar localmente

Precisa de Node.js 20 ou mais novo e Python 3 (só para o servidor local).

```bash
npm install
npx playwright install chromium   # só na primeira vez
npm start                         # abre em http://localhost:8765
npm test                          # roda os testes
npm run lighthouse                # com o npm start rodando em outro terminal
```

## Usar no iPhone

O passo a passo para publicar, instalar na tela de início, montar o widget, cadastrar suas questões e ligar a nuvem está em **[INSTALACAO.md](INSTALACAO.md)**.

## Sobre as questões

As questões que vêm com o app são **exemplos escritos para treino**, no estilo das bancas, e não questões oficiais de provas. As de Conhecimentos Técnicos do IBGE foram escritas a partir do material de estudo público do concurso.

## Próximos passos

- Migrar os scripts para ES modules, com um objeto de estado explícito.
- Converter PDF de prova em planilha de questões automaticamente.

## Licença

[MIT](LICENSE)
