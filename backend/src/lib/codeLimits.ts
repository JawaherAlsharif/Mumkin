import { Response } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db/pool';

/** Wrong tries allowed before a code is cancelled */
export const MAX_TRIES = 5;

/** Codes that can be sent to one account per hour */
export const MAX_CODES = { login: 10, resend: 5, reset: 5 };

type Action = keyof typeof MAX_CODES | 'login_try' | 'reset_try';

/** Adds one to the account's counter and returns the total for the current hour. */
export async function countAction(memberId: number, action: Action): Promise<number> {
  // One statement, so requests sent at the same moment are all counted
  await pool.execute(
    `INSERT INTO auth_code_limit (M_ID, action, total, started_at) VALUES (?, ?, 1, NOW())
     ON DUPLICATE KEY UPDATE
       total = IF(started_at < DATE_SUB(NOW(), INTERVAL 1 HOUR), 1, total + 1),
       started_at = IF(started_at < DATE_SUB(NOW(), INTERVAL 1 HOUR), NOW(), started_at)`,
    [memberId, action]
  );
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT total FROM auth_code_limit WHERE M_ID = ? AND action = ?',
    [memberId, action]
  );
  return rows[0].total;
}

export async function clearAction(memberId: number, action: Action): Promise<void> {
  await pool.execute('DELETE FROM auth_code_limit WHERE M_ID = ? AND action = ?', [memberId, action]);
}

export function tooManyTries(res: Response) {
  return res.status(429).json({
    error: 'too_many_tries',
    message: 'محاولات كثيرة غير صحيحة، تم إلغاء الكود. يلزم طلب كود جديد',
  });
}

export function tooManyCodes(res: Response) {
  return res.status(429).json({
    error: 'too_many_codes',
    message: 'تم طلب أكواد كثيرة لهذا الحساب. يمكن المحاولة مرة أخرى بعد ساعة',
  });
}
