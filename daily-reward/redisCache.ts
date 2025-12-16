import Redis from 'ioredis';

export async function cacheData(key, fetchData) {
  const cachedData = await Redis.get(key);

  if (cachedData) {
    return JSON.parse(cachedData);
  } else {
    const freshData = await fetchData();
    await Redis.set(key, JSON.stringify(freshData), 'EX', 60 * 5); // Cache for 5 minutes
    return freshData;
  }
}