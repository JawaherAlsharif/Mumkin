-- Put back the original dates of the demo hackathon after testing.
UPDATE hackathon
   SET H_Registration_EndDate = '2027-01-20 23:59:00',
       H_Announcement_Date    = '2027-01-24 18:00:00',
       H_Hackathon_StartDate  = '2027-01-28 09:00:00',
       H_Submission_StartDate = '2027-01-28 10:00:00',
       H_Submission_Deadline  = '2027-01-30 23:59:00'
 WHERE H_slug = 'smart-cities-2027';
