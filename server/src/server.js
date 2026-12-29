const app = require('./app');
const env = require('./config/env');

app.listen(env.port, () => {
  console.log(`AgriConnect server listening on port ${env.port} (${env.nodeEnv})`);
});
