const { chromium } = require('playwright');
const logger = require('../utils/logger');
const { formatPublishedDate } = require('../utils/formatDate');

const DEFAULT_TIMEOUT = 30000;
const MAX_POSTS = 5;

/**
 * Acessa um perfil público do Instagram e extrai as publicações mais recentes.
 *
 * Importante:
 *  - Não faz login.
 *  - Não usa nenhuma API oficial do Instagram/Meta.
 *  - Não tenta burlar tela de login, CAPTCHA ou qualquer proteção anti-bot.
 *  - Se o Instagram exigir login para exibir o conteúdo, a função apenas
 *    registra o aviso e retorna uma lista vazia.
 *
 * @param {string} username - nome de usuário do perfil (sem @)
 * @param {object} [options]
 * @param {boolean} [options.headless=true] - roda o Chromium sem interface gráfica
 * @param {number} [options.slowMo=0] - atraso (ms) entre ações, útil para debug visual
 * @returns {Promise<Array<{url: string, caption: string|null, publishedAt: string|null}>>}
 */
async function scrapeProfile(username, options = {}) {
  const headless = options.headless !== undefined ? options.headless : true;
  const profileUrl = `https://www.instagram.com/${username}/`;

  logger.info(`Iniciando navegador (headless=${headless})...`);
  const browser = await chromium.launch({
    headless,
    slowMo: options.slowMo || 0,
  });

  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
      '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 900 },
    locale: 'pt-BR',
  });

  const page = await context.newPage();
  page.setDefaultTimeout(DEFAULT_TIMEOUT);

  const results = [];

  try {
    logger.info(`Acessando perfil: ${profileUrl}`);
    await page.goto(profileUrl, { waitUntil: 'domcontentloaded' });

    await page.waitForLoadState('networkidle').catch(() => {
      logger.warn('Timeout esperando a rede ficar ociosa — seguindo com o que já carregou.');
    });

    if (isLoginWall(page.url())) {
      logger.warn(
        'O Instagram redirecionou para a tela de login ao acessar este perfil. ' +
          'Isso é comum e esperado — não há tentativa de contornar essa proteção. ' +
          'Nenhum dado será extraído nesta execução.'
      );
      return results;
    }

    const postLinks = await collectRecentPostLinks(page, MAX_POSTS);
    logger.info(`${postLinks.length} link(s) de post encontrados no perfil.`);

    for (const link of postLinks) {
      try {
        const postData = await extractPostData(context, link);
        results.push(postData);
        logger.info(`Post coletado com sucesso: ${link}`);
      } catch (err) {
        logger.warn(`Falha ao extrair dados do post ${link}: ${err.message}`);
      }
    }
  } finally {
    await browser.close();
    logger.info('Navegador encerrado.');
  }

  return results;
}

/**
 * Verifica se a navegação terminou na tela de login do Instagram.
 * @param {string} url
 * @returns {boolean}
 */
function isLoginWall(url) {
  return url.includes('/accounts/login');
}

/**
 * Coleta os links dos posts/reels mais recentes visíveis na grade do perfil.
 * @param {import('playwright').Page} page
 * @param {number} max
 * @returns {Promise<string[]>}
 */
async function collectRecentPostLinks(page, max) {
  await page
    .waitForSelector('a[href*="/p/"], a[href*="/reel/"]', { timeout: DEFAULT_TIMEOUT })
    .catch(() => {
      logger.warn('Nenhum link de post apareceu na grade dentro do tempo esperado.');
    });

  const hrefs = await page.$$eval('a[href*="/p/"], a[href*="/reel/"]', (anchors) =>
    anchors.map((a) => a.getAttribute('href'))
  );

  const uniqueUrls = [...new Set(hrefs)]
    .filter(Boolean)
    .map((href) => new URL(href, 'https://www.instagram.com').toString());

  return uniqueUrls.slice(0, max);
}

/**
 * Abre a página de um post específico e extrai legenda + data de publicação
 * a partir das meta tags públicas da página (sem login).
 * @param {import('playwright').BrowserContext} context
 * @param {string} postUrl
 * @returns {Promise<{url: string, caption: string|null, publishedAt: string|null}>}
 */
async function extractPostData(context, postUrl) {
  const postPage = await context.newPage();
  postPage.setDefaultTimeout(DEFAULT_TIMEOUT);

  try {
    await postPage.goto(postUrl, { waitUntil: 'domcontentloaded' });
    await postPage.waitForLoadState('networkidle').catch(() => {});

    const caption = await postPage
      .locator('meta[property="og:description"]')
      .first()
      .getAttribute('content')
      .catch(() => null);

    const datetimeAttr = await postPage
      .locator('time')
      .first()
      .getAttribute('datetime')
      .catch(() => null);

    return {
      url: postUrl,
      caption: caption ? caption.trim() : null,
      publishedAt: formatPublishedDate(datetimeAttr),
    };
  } finally {
    await postPage.close();
  }
}

module.exports = { scrapeProfile };
