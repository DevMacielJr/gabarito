# Gabaritô: como instalar no iPhone (100% grátis, sem Mac)

O projeto tem três partes:

| Parte | O que é | Custo |
|---|---|---|
| **App Gabaritô** (arquivos na raiz deste repositório) | O app de questões: trilha, foguinho, vidas, XP e caderno de erros | Grátis (hospedado no GitHub Pages) |
| **Widget + lembretes** (pasta `widget/`) | Script para o app **Scriptable**: widget do foguinho, widget da prova e notificações | Grátis |
| **Suas questões** | Uma planilha do Google ou um arquivo .csv | Grátis |

> Seus dados (foguinho, XP, erros) ficam salvos **só no seu iPhone**. Faça backup de vez em quando em **Ajustes → Exportar progresso**.

---

## Passo 1: colocar o app na internet (GitHub Pages, uma vez só)

É mais fácil fazer pelo computador (Windows serve), mas também dá pelo Safari do iPhone.

1. Crie uma conta grátis em **github.com**.
2. Toque em **+ → New repository**.
   - Nome: `gabarito`
   - Marque **Public**
   - Toque em **Create repository**
3. Na página do repositório, toque em **uploading an existing file** (ou **Add file → Upload files**).
4. Envie **todos os arquivos de dentro da pasta `app/`**: `index.html`, `app.js`, `style.css`, `sw.js`, `manifest.webmanifest`, `icon-180.png`, `icon-512.png` e `questoes.csv`.
   - Envie os arquivos soltos, não a pasta inteira.
   - Depois toque em **Commit changes**.
5. Vá em **Settings → Pages**. Em *Branch*, escolha **main** e **/(root)** e toque em **Save**.
6. Espere 1 a 2 minutos. Seu app vai estar em:
   **`https://SEU-USUARIO.github.io/gabarito/`**

## Passo 2: instalar na tela de início

1. Abra esse link no **Safari** do iPhone. Tem que ser o Safari.
2. Toque em **Compartilhar** (o quadrado com a seta ⬆️).
3. Escolha **Adicionar à Tela de Início → Adicionar**.
4. Abra o Gabaritô **pelo ícone da capivara**. É por ele que você vai usar o app daqui em diante.

> ⚠️ Os dados do app aberto pelo ícone são separados dos dados do Safari. Use sempre pelo ícone.

## Passo 3: widget do foguinho 🔥

1. Instale o app grátis **Scriptable** na App Store.
2. Abra o Scriptable e toque no **+** (canto superior direito).
3. Apague o que estiver escrito e **cole todo o conteúdo do arquivo `widget/Gabarito.js`**.
4. Toque no título do script, lá em cima, e renomeie para **`Gabarito`**. Escreva exatamente assim, sem acento.
5. Toque em **Done**.
6. Vá à tela de início e **segure o dedo** num espaço vazio. Toque em **Editar → Adicionar widget** e procure **Scriptable**.
7. Escolha o tamanho **pequeno** ou **médio** (o médio mostra a semana) e toque em **Adicionar widget**.
8. Toque no widget enquanto ainda está tremendo e configure:
   - **Script:** `Gabarito`
   - **Parameter:** deixe **vazio**
9. Abra o **Gabaritô → Ajustes → "Atualizar widget agora"**.
   - O iPhone vai perguntar se pode abrir o Scriptable. Toque em **Abrir**.
   - Na primeira vez, o Scriptable pede permissão para notificações. Toque em **Permitir**.
   - Para voltar, toque em **◀ Gabaritô** no canto superior esquerdo.

Com a opção **"Já instalei o widget"** ligada, o app oferece atualizar o widget sozinho toda vez que você bate a meta do dia.

**Como o widget do foguinho funciona:** a cor e o humor da Capi mudam ao longo do dia, enquanto a meta não é feita.

![Prévia dos widgets](widget/previa.png)

| Situação | Cor | Capi | Frase |
|---|---|---|---|
| Manhã (até 12h) | Verde-água | Com café ☕ | Bora praticar? |
| Tarde (12h às 17h) | Azul | Lendo 📖 | Hora de estudar! |
| Fim de tarde (17h às 20h) | Roxo | Olhinhos pidões | Tem 5 minutinhos? |
| Noite (20h às 22h) | Rosa | Preocupada 💧 | Salve seu foguinho! |
| Última hora (22h às 24h) | Vermelho | Em pânico 🔥 | Última chance! |
| Meta feita | Laranja | Feliz, com confete | Meta de hoje feita! |
| Foguinho apagado | Azul-noite | Dormindo 💤 | Hora de recomeçar |

> As imagens da Capi são baixadas do seu site no GitHub Pages **uma única vez** e ficam guardadas no iPhone. Por isso, o Pages precisa estar ligado. Sem internet, o widget mostra só a cor.

### Widgets na tela de bloqueio 🔒

1. Segure o dedo na tela bloqueada e toque em **Personalizar → Tela Bloqueada**.
2. Toque na área de widgets (abaixo do relógio) e escolha **Scriptable**.
3. Escolha o formato:
   - **Redondo:** anel que enche conforme você resolve as questões do dia, com o 🔥 e o número de dias.
   - **Retangular:** Capi + "12 dias" + "Faltam 4 questões" + barrinha.
   - **Em linha** (acima do relógio): "🔥 12 dias · faltam 4".
4. Toque no widget e escolha o script **Gabarito**. Deixe o parâmetro vazio para o foguinho ou escreva `prova` para a contagem regressiva.

## Passo 4: widget da contagem da prova 📅

1. Adicione **outro** widget do Scriptable, do mesmo jeito.
2. Em **Script**, escolha `Gabarito`. Em **Parameter**, escreva: `prova`
3. A data vem do app (**Ajustes → Data da prova**).
   - Se quiser fixar uma data direto no widget, use: `prova|2027-03-14|INSS`

## Passo 5: lembretes (iguais aos do Duolingo) 🔔

Os lembretes já ficam agendados quando você toca em **Atualizar widget**:
- No **horário escolhido** em Ajustes (padrão 20:00): *"🔥 Seu foguinho de 7 dias está esperando! Faltam 6 questões..."*
- Às **22:30**: *"⏰ Última chamada! Seu foguinho apaga à meia-noite..."*
- Se você **já bateu a meta**, os avisos de hoje são cancelados e só começam amanhã.
- Ficam agendados avisos para os próximos 7 dias. Cada vez que você atualiza o widget, eles são refeitos.

**Para testar:** abra o Scriptable, toque no script **Gabarito** e escolha **"Testar notificação"**.


---

## Como cadastrar suas questões

### Opção A: Google Planilhas (recomendada)

As questões novas aparecem sozinhas no app.

1. Abra o arquivo `questoes.csv` no **Google Planilhas** (Arquivo → Importar). Ele serve de modelo.
2. Mantenha a primeira linha com as colunas:
   `materia | assunto | banca | ano | enunciado | A | B | C | D | E | gabarito | comentario`
   - **Múltipla escolha:** preencha as colunas A a E e coloque a **letra** certa em `gabarito`.
   - **Certo/Errado:** deixe A a E **vazias** e escreva **C** (certo) ou **E** (errado) em `gabarito`.
   - `comentario` é a explicação que aparece depois que você responde.
3. Toque em **Compartilhar → Acesso geral → Qualquer pessoa com o link (Leitor)** e copie o link.
4. No Gabaritô, abra **Ajustes → cole o link → Importar da planilha**.
5. Pronto. O app confere a planilha **uma vez por dia** e traz as questões novas.

### Opção B: arquivo .csv

Salve a planilha como CSV no app Arquivos e use **Ajustes → Importar arquivo .CSV**.

### Como a trilha é montada

- Cada **matéria** vira uma **unidade**, com uma cor própria.
- Cada **assunto** vira uma ou mais **lições de 5 questões**.
- Uma lição concluída fica dourada ✔ e libera a próxima.
- O seu progresso não se perde quando você acrescenta questões novas no fim de um assunto.

> O app vem com dois bancos de **exemplos autorais** (não são questões oficiais de provas), que você troca em **Ajustes → Minhas questões**:
> - **IBGE Recenseador** (padrão, 235 questões): Língua Portuguesa, Matemática e Conhecimentos Técnicos, no formato da Cesgranrio (5 alternativas), seguindo o conteúdo do edital nº 03/2026. Os Conhecimentos Técnicos (147 questões) foram escritos a partir da apostila oficial "Conhecimentos básicos para o 12º Censo Agro", já com a retificação de 04/12/2026, e do edital.
> - **Geral** (150 questões): Português, Direito Constitucional, Direito Administrativo, Raciocínio Lógico e Informática.

---

## Regras do jogo

| Elemento | Como funciona |
|---|---|
| 🔥 Foguinho | Bater a **meta diária** (5 a 50 questões) acende o dia. Dias seguidos aumentam a sequência. Questões de simulado e de treino também contam. |
| 🧊 Protetor | A cada 7 dias seguidos você ganha 1 (máximo 2). Se faltar um dia, ele salva o foguinho sozinho. |
| ⭐ XP | 10 por acerto, 5 por acerto numa repetição e +10 por lição perfeita. |
| ❤️ Vidas | 20 vidas. Cada erro em lição custa 1, e você recupera 1 a cada 30 minutos. Simulado, treino e revisão não gastam vidas. Dá para desligar em Ajustes. |
| 🏅 Desafios da semana | Três desafios novos toda segunda-feira (ex.: "faça 3 lições perfeitas"). Cada um vale +50 XP, e completar os três dá um protetor de foguinho. |
| 🔁 Caderno de erros | Toda questão errada volta em 1, 3, 7 e 15 dias. Revisar não gasta vidas e devolve vidas. |
| 📊 Perfil | Calendário do foguinho, acertos por matéria, **assuntos para reforçar** (onde você mais erra) e conquistas. |

## Aba Treinar

- **Prova completa IBGE**: 15 de Português, 15 de Matemática e 30 de Conhecimentos Técnicos, em 4 horas, como no dia da prova. No final, o app diz se você passaria pela regra do edital (mínimo de 18 pontos e 1 ponto em cada disciplina).
- **Simulado**: 30, 60 ou 120 questões misturadas, com 3 minutos por questão. Você pode pular, voltar e ver o mapa das questões. A correção só aparece quando você entrega, com nota por matéria e a nota no estilo Cebraspe (cada erro anula um acerto) para os itens de certo ou errado.
- **Treino personalizado**: filtre por matéria, assunto, banca, ano e tipo (múltipla escolha ou certo/errado).
- **Caderno de erros** e **prática rápida**.

## Modo escuro

Em **Ajustes → Aparência**: Automático (segue o iPhone), Claro ou Escuro.

## Nuvem: usar em vários aparelhos (grátis, com Supabase)

Opcional. Sem isso, o progresso fica só no aparelho (use o backup em Ajustes).

1. Crie uma conta grátis em **supabase.com** e clique em **New project**. Escolha qualquer nome e senha e a região **São Paulo**.
2. No projeto, abra **SQL Editor**, cole o código abaixo e clique em **Run**:

```sql
create table if not exists progresso (
  codigo text primary key,
  dados jsonb not null,
  atualizado timestamptz not null default now()
);
-- ninguém acessa a tabela diretamente; só pelas duas funções abaixo
alter table progresso enable row level security;

create or replace function get_progresso(p_code text) returns jsonb
language sql security definer set search_path = public as $$
  select dados from progresso where codigo = p_code and length(p_code) >= 16
$$;

create or replace function set_progresso(p_code text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if length(p_code) < 16 then raise exception 'codigo muito curto'; end if;
  insert into progresso (codigo, dados, atualizado) values (p_code, p_data, now())
  on conflict (codigo) do update set dados = excluded.dados, atualizado = now();
end $$;

revoke all on function get_progresso(text), set_progresso(text, jsonb) from public;
grant execute on function get_progresso(text), set_progresso(text, jsonb) to anon;
```

3. Vá em **Project Settings → API** (ou **API Keys**) e copie a **Project URL** e a chave pública (**anon public** ou **publishable**). Nunca use a chave `service_role` ou `secret`.
4. No Gabaritô, vá em **Ajustes → Nuvem**. Cole a URL e a chave, toque em **GERAR** e depois em **CONECTAR**.
5. No outro aparelho, cole a mesma URL, a mesma chave e **o mesmo código** (use **COPIAR CÓDIGO** no primeiro). O app pergunta qual progresso manter.

Depois disso, o app sincroniza sozinho ao abrir, alguns segundos depois de cada lição e quando você sai dele. Vale sempre a versão mais recente.

> O **código de sincronização é a sua senha**: quem tiver a URL, a chave e o código consegue ver seu progresso. Não o publique.
> O plano grátis do Supabase pausa projetos sem uso por 7 dias. Se isso acontecer, entre no site e clique em **Restore**.

## Limitações (por ser grátis)

- **Tocar no widget abre o Scriptable**, não o Gabaritô. Abra o app pelo ícone da capivara. O iPhone não permite que um widget abra um app web.
- O widget mostra o que foi enviado na última atualização. Se você estudou mas **não bateu a meta**, ele só muda quando você toca em "Atualizar widget".
- O iOS pode levar alguns minutos para redesenhar o widget depois da atualização.
- As questões que vêm com o app são **exemplos escritos para treino**, no estilo de concursos, e não questões oficiais de provas. Para treinar com questões reais, cadastre as suas pela planilha.

## Próximas versões possíveis

- Converter **PDF de prova** em planilha automaticamente.
- Trilha e banco de questões montados para um **concurso específico**.
