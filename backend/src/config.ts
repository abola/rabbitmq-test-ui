export const config = {
  server: {
    port: Number(process.env.PORT) || 3001,
    host: process.env.HOST || '0.0.0.0',
  },
  rabbitmq: {
    managementUrl: process.env.RABBITMQ_API_URL || 'http://172.30.123.179:31672',
    username: process.env.RABBITMQ_USERNAME || 'admin',
    password: process.env.RABBITMQ_PASSWORD || 'admin123',
    amqpUrl: process.env.RABBITMQ_AMQP_URL || 'amqp://admin:admin123@172.30.123.179:30672',
  },
  kubectl: {
    namespace: process.env.K8S_NAMESPACE || 'rabbitmq',
    podLabel: process.env.K8S_POD_LABEL || 'app=rabbitmq',
    container: process.env.K8S_CONTAINER || 'rabbitmq',
  },
};
