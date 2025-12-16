import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST as string,
  port: Number(process.env.REDIS_PORT as string),
  username: process.env.REDIS_USER as string,
  password: process.env.REDIS_PASSWORD as string
})

export async function setCacheData(key: string, value: string) {
  await redis.set(key, value);
}

export async function getCacheData(key: string) {
  const cachedData = await redis.get(key);

  redis.del(key)

  return cachedData
}