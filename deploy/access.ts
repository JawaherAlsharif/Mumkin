// Who may open an uploaded file. Same rules the backend uses for the pages that list them.
import { pool } from '../backend/src/db/pool';

async function found(sql: string, values: unknown[]): Promise<boolean> {
  const [rows] = await pool.query(`SELECT 1 FROM ${sql} LIMIT 1`, values);
  return (rows as unknown[]).length > 0;
}

// Project files: the team that sent them, the organizer, the projects staff, the assigned judge
const canOpenSubmission = (name: string, me: number) =>
  found(
    `submission_file f
       JOIN submission s ON s.TS_ID = f.TS_ID
       JOIN hackathon h ON h.hackathon_ID = s.hackathon_ID
      WHERE f.SF_StoredName = ?
        AND (h.HAM_ID = ?
          OR s.PM_ID = ?
          OR EXISTS (SELECT 1 FROM applies_hackathon a
                      WHERE a.PM_ID = ? AND a.hackathon_ID = s.hackathon_ID AND a.T_ID = s.T_ID)
          OR EXISTS (SELECT 1 FROM hackathon_co_manager c
                      WHERE c.hackathon_ID = s.hackathon_ID AND c.M_ID = ?
                        AND c.HCM_Section = 'projects' AND c.HCM_InviteStatus = 'accepted')
          OR (s.TS_SubmittedAt IS NOT NULL
              AND EXISTS (SELECT 1 FROM hackathon_judge j
                           WHERE j.HJ_ID = s.assigned_judge_id AND j.M_ID = ?
                             AND j.HJ_InviteStatus = 'accepted')))`,
    [name, me, me, me, me, me],
  );

// Sponsorship files: the sponsor, the organizer, the sponsors staff
const canOpenSponsorship = (condition: string, value: string, me: number) =>
  found(
    `sponsor_application a
       JOIN sponsor_package p ON p.SP_ID = a.SP_ID
       JOIN hackathon h ON h.hackathon_ID = p.hackathon_ID
      WHERE ${condition}
        AND (a.SM_ID = ?
          OR h.HAM_ID = ?
          OR EXISTS (SELECT 1 FROM hackathon_co_manager c
                      WHERE c.hackathon_ID = h.hackathon_ID AND c.M_ID = ?
                        AND c.HCM_Section = 'sponsors' AND c.HCM_InviteStatus = 'accepted'))`,
    [value, me, me, me],
  );

// pathname looks like uploads/<folder>/<name>
export async function canOpen(pathname: string, me: number): Promise<boolean> {
  const [, folder, name, extra] = pathname.split('/');
  if (!name || extra !== undefined) return false;
  switch (folder) {
    case 'avatars':
    case 'banners':
      return true; // profile pictures, any signed-in user
    case 'submissions':
      return canOpenSubmission(name, me);
    case 'chat':
      return canOpenSponsorship(
        'a.SA_ID IN (SELECT SA_ID FROM sponsor_application_message WHERE SAM_FileUrl = ?)',
        `/${pathname}`,
        me,
      );
    case 'receipts':
      return canOpenSponsorship('a.SA_ReceiptFile = ?', name, me);
    default:
      return false;
  }
}
