// トランザクションの開始・終了を一か所で扱う。
// 作業（work）の中では、渡された client だけを使うこと。pool を直接使うと、トランザクションの外で実行される。

/**
 * @template T
 * @param {import('pg').Pool} pool
 * @param {(client: import('pg').PoolClient) => Promise<T>} work
 * @returns {Promise<T>}
 */
export async function withTransaction(pool, work) {
  const client = await pool.connect();
  let connectionBroken = false;

  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ROLLBACK に失敗した接続は、プールに戻さず破棄する
      connectionBroken = true;
    }
    throw error;
  } finally {
    client.release(connectionBroken);
  }
}