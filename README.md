# radar-instagram-crawler

Protótipo (v1) que usa **Playwright** para acessar perfis **públicos** do Instagram
e extrair as publicações mais recentes, provando que o robô consegue navegar e
coletar dados básicos — **sem IA e sem API oficial**, como definido para esta primeira versão.

Este projeto é um módulo satélite do **Radar Esportivo**, pensado para futuramente
alimentar a tabela `source_accounts` (`platform = 'instagram'`) daquela arquitetura.

## ⚠️ Avisos importantes

- O Instagram **proíbe scraping automatizado** em seus Termos de Uso. Este projeto
  não tenta contornar proteções (login wall, CAPTCHA, rate limiting) — se o
  Instagram exigir login para mostrar o conteúdo, o robô apenas registra o aviso
  e não insiste.
- O HTML do Instagram muda com frequência. Os seletores usados aqui (`a[href*="/p/"]`,
  `meta[property="og:description"]`, `time[datetime]`) podem parar de funcionar
  sem aviso — isso é esperado em scraping via navegador.
- Use com moderação. Muitas requisições em pouco tempo tendem a resultar em
  bloqueio temporário do IP pelo Instagram.
- Para uso em produção/escala, o caminho recomendado é migrar para a **API
  oficial do Instagram/Meta (Graph API)**, que exige que a conta monitorada seja
  uma conta profissional/comercial vinculada a uma Página do Facebook. Esse é o
  plano de evolução deste módulo (ver seção "Próximos passos").

## Requisitos

- Node.js 18 ou superior
- NPM

## Instalação

```bash
# 1. Instalar dependências do projeto
npm install

# 2. Instalar o navegador Chromium usado pelo Playwright
npm run install:browsers
```

## Execução local

```bash
node index.js nome_do_perfil
```

Exemplo:

```bash
node index.js gabrielimendesfotos
```

Também é possível definir o perfil por variável de ambiente:

```bash
PROFILE_USERNAME=nome_do_perfil node index.js
```

### Variáveis de ambiente úteis

| Variável           | Padrão   | Descrição                                              |
|--------------------|----------|---------------------------------------------------------|
| `PROFILE_USERNAME`  | —        | Perfil a acessar, caso não seja passado por argumento.  |
| `HEADLESS`          | `true`   | Defina `HEADLESS=false` para ver o navegador abrindo.   |

## Estrutura do projeto

```
radar-instagram-crawler/
├── index.js                       # ponto de entrada (CLI)
├── package.json
├── .gitignore
├── README.md
└── src/
    ├── services/
    │   └── instagramService.js    # lógica Playwright: abrir, navegar, extrair, fechar
    └── utils/
        ├── logger.js              # logs padronizados com timestamp
        └── formatDate.js          # normalização de datas extraídas
```

## Fluxo implementado

1. Abre o navegador Chromium via Playwright.
2. Acessa `https://www.instagram.com/<perfil>/`.
3. Espera a página carregar (`domcontentloaded` + tentativa de `networkidle`).
4. Verifica se foi redirecionado para a tela de login — se sim, encerra sem
   extrair nada.
5. Captura os links dos 5 posts/reels mais recentes visíveis na grade.
6. Para cada post, abre a página individual e extrai:
   - URL do post
   - Legenda (via meta tag `og:description`, quando disponível)
   - Data de publicação (via atributo `datetime` do elemento `<time>`)
7. Imprime tudo no console em formato JSON.
8. Fecha o navegador.

## Deploy no Railway (referência para o futuro)

O Playwright precisa dos binários do navegador instalados no ambiente de build.
No Railway, isso normalmente é feito adicionando ao **Build Command**:

```bash
npm install && npx playwright install --with-deps chromium
```

Alternativamente, usar uma imagem base com Playwright pré-instalado
(`mcr.microsoft.com/playwright:v1.45.0-jammy`) via Dockerfile é mais estável
para produção, pois já traz todas as dependências de sistema do Chromium.

## Próximos passos (fora do escopo desta v1)

- Extração de eventos com IA a partir das legendas coletadas.
- Persistência dos posts coletados no Supabase (tabela `raw_pages` /
  `source_accounts`, conforme a arquitetura do Radar Esportivo).
- Agendamento periódico (fila/worker) em vez de execução manual via CLI.
- Migração para a API oficial do Instagram/Meta Graph API para contas
  profissionais, reduzindo o risco de bloqueio e a fragilidade do scraping via HTML.
- Rotação de user-agents e controle de frequência por perfil, caso o scraping
  via Playwright continue sendo necessário para perfis fora da API oficial.
