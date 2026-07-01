const { scrapeProfile } = require('./src/services/instagramService');
const logger = require('./src/utils/logger');

const username = process.argv[2] || process.env.PROFILE_USERNAME;

if (!username) {
  logger.error(
    'Informe um perfil público para acessar. Exemplo: node index.js nome_do_perfil'
  );
  process.exit(1);
}

// HEADLESS=false permite ver o navegador abrindo, útil em debug local.
const headless = process.env.HEADLESS !== 'false';

(async () => {
  logger.info(`=== radar-instagram-crawler: iniciando coleta de @${username} ===`);

  const posts = await scrapeProfile(username, { headless });

  if (posts.length === 0) {
    logger.warn('Nenhum post foi coletado nesta execução.');
  } else {
    console.log('\n=== POSTS COLETADOS ===\n');
    console.log(JSON.stringify(posts, null, 2));
  }

  logger.info('=== Coleta finalizada ===');
})().catch((err) => {
  logger.error(`Erro fatal: ${err.message}`);
  process.exit(1);
});
