/* NHHMS DEMO QUERIES
   Run NHHMS_1_Data.sql first. Then highlight one block and press F5.

   A. PATIENT SAFETY AND CARE
       1. Unlicensed doctor alert
       2. One patient, the whole story
       3. Lost follow-up
       4. Wards with patients but no nurse on duty
   B. EMERGENCY AND PUBLIC HEALTH
       5. Outbreak alert
       6. Dengue curve: daily and running total
       7. Disease map by city
       8. Illness by age group
       9. Late ambulances for critical patients
      10. Medico-legal (police) cases
      11. Blood donor finder for a B+ patient
      12. Dengue follow-up list (subquery)
   C. HOSPITAL OPERATIONS
      13. Hospital scorecard
      14. Bed occupancy
      15. Where is a bed free right now?
      16. Referrals still waiting
      17. Operation theatre schedule
      18. Doctor leaderboard
      19. Doctor workload report (view)
      20. Who supervises whom (self join)
   D. PHARMACY AND SUPPLIES
      21. Expired and expiring medicine
      22. Missing medicines (cross join)
      23. Supplies below reorder level
   E. MONEY
      24. Admitted but never billed
      25. Insurance share of income
   F. SECURITY
      26. Privacy watch
   G. TRANSACTIONS
      27. Failed payment is rolled back
      28. Successful payment is committed
*/
USE NHHMS_DB;
GO

/* ==================== A. PATIENT SAFETY AND CARE ==================== */

/* 1. Unlicensed doctor alert
   Expect: 3 appointments with doctors who will not be licensed */
SELECT s.Name AS Doctor, d.LicenseStatus, d.LicenseExpiry,
       p.Name AS Patient, a.ApptDateTime
FROM APPOINTMENT a
JOIN DOCTOR d  ON d.StaffID = a.DoctorID
JOIN STAFF s   ON s.StaffID = d.StaffID
JOIN PATIENT p ON p.PatientID = a.PatientID
WHERE a.Status = 'Booked'
  AND a.ApptDateTime >= CAST(GETDATE() AS DATE)
  AND (d.LicenseStatus <> 'Active' OR d.LicenseExpiry < CAST(a.ApptDateTime AS DATE))
ORDER BY a.ApptDateTime;
GO

/* 2. One patient, the whole story
   Expect: Hamza Sheikh: emergency, lab test, diagnosis, referral */
SELECT EventDate, Event, Details
FROM (
    SELECT CAST(e.ArrivalTime AS DATE) AS EventDate, 'Emergency' AS Event,
           CONCAT('Triage level ', e.TriageLevel, ' at ', f.Name) AS Details, e.PatientID
    FROM EMERGENCY_CASE e JOIN FACILITY f ON f.FacilityID = e.FacilityID
    UNION ALL
    SELECT DiagnosisDate, 'Diagnosis', CONCAT(ICD10Code, ' ', Description), PatientID FROM DIAGNOSIS
    UNION ALL
    SELECT TestDate, 'Lab test', CONCAT(TestName, ': ', Result), PatientID FROM LABTEST
    UNION ALL
    SELECT r.ReferralDate, 'Referral', CONCAT('To ', f.Name, ' - ', r.Reason), r.PatientID
    FROM REFERRAL r JOIN FACILITY f ON f.FacilityID = r.ToFacilityID
) x
WHERE PatientID = (SELECT PatientID FROM PATIENT WHERE Name = 'Hamza Sheikh')
ORDER BY EventDate;
GO

/* 3. Lost follow-up
   Expect: 4 diabetes or blood pressure patients */
SELECT p.Name AS Patient, g.Description AS Illness, g.DiagnosisDate
FROM PATIENT p
JOIN DIAGNOSIS g ON g.PatientID = p.PatientID
WHERE g.ICD10Code IN ('E11.9', 'I10')
  AND NOT EXISTS (SELECT 1 FROM APPOINTMENT a
                  WHERE a.PatientID = p.PatientID AND a.Status = 'Booked'
                    AND a.ApptDateTime >= GETDATE())
ORDER BY g.DiagnosisDate;
GO

/* 4. Wards with patients but no nurse on duty
   Expect: 9 wards with no nurse rostered today */
SELECT f.Name AS Hospital, w.Name AS Ward, COUNT(*) AS PatientsInBeds
FROM WARD w
JOIN FACILITY f ON f.FacilityID = w.FacilityID
JOIN BED b      ON b.WardID = w.WardID AND b.Status = 'Occupied'
WHERE NOT EXISTS (SELECT 1 FROM STAFF_SHIFT s
                  JOIN STAFF n ON n.StaffID = s.StaffID
                  WHERE s.WardID = w.WardID AND n.Role = 'Nurse'
                    AND s.ShiftDate = CAST(GETDATE() AS DATE))
GROUP BY f.Name, w.Name
ORDER BY PatientsInBeds DESC;
GO

/* ==================== B. EMERGENCY AND PUBLIC HEALTH ==================== */

/* 5. Outbreak alert
   Expect: Kasur shows OUTBREAK ALERT; Lahore and Rawalpindi Normal */
WITH Cases AS (
    SELECT f.District,
           SUM(CASE WHEN g.DiagnosisDate >  DATEADD(DAY, -14, CAST(GETDATE() AS DATE)) THEN 1 ELSE 0 END) AS Last14Days,
           SUM(CASE WHEN g.DiagnosisDate <= DATEADD(DAY, -14, CAST(GETDATE() AS DATE)) THEN 1 ELSE 0 END) AS Previous14Days
    FROM DIAGNOSIS g
    JOIN STAFF s    ON s.StaffID = g.DoctorID
    JOIN FACILITY f ON f.FacilityID = s.FacilityID
    WHERE g.ICD10Code = 'A90'
      AND g.DiagnosisDate > DATEADD(DAY, -28, CAST(GETDATE() AS DATE))
    GROUP BY f.District
)
SELECT District, Previous14Days, Last14Days,
       CASE WHEN Last14Days >= 3 AND Last14Days >= 2 * Previous14Days
            THEN 'OUTBREAK ALERT' ELSE 'Normal' END AS Signal
FROM Cases;
GO

/* 6. Dengue curve: daily and running total
   Expect: 13 dates, rising to the total number of dengue cases */
SELECT DiagnosisDate, COUNT(*) AS NewCases,
       SUM(COUNT(*)) OVER (ORDER BY DiagnosisDate) AS TotalSoFar
FROM DIAGNOSIS
WHERE ICD10Code = 'A90'
GROUP BY DiagnosisDate
ORDER BY DiagnosisDate;
GO

/* 7. Disease map by city
   Expect: 4 cities; Kasur has the most dengue */
SELECT f.District,
       SUM(CASE WHEN g.ICD10Code = 'A90' THEN 1 ELSE 0 END)   AS Dengue,
       SUM(CASE WHEN g.ICD10Code = 'E11.9' THEN 1 ELSE 0 END) AS Diabetes,
       SUM(CASE WHEN g.ICD10Code = 'I10' THEN 1 ELSE 0 END)   AS Hypertension,
       SUM(CASE WHEN g.ICD10Code = 'J18.9' THEN 1 ELSE 0 END) AS Pneumonia,
       SUM(CASE WHEN g.ICD10Code = 'J45.9' THEN 1 ELSE 0 END) AS Asthma,
       COUNT(*) AS AllDiagnoses
FROM DIAGNOSIS g
JOIN STAFF s    ON s.StaffID = g.DoctorID
JOIN FACILITY f ON f.FacilityID = s.FacilityID
GROUP BY f.District
ORDER BY AllDiagnoses DESC;
GO

/* 8. Illness by age group
   Expect: Cases grouped into child, adult and 50 and over */
SELECT AgeGroup, Description, COUNT(*) AS Cases
FROM (
    SELECT g.Description,
           CASE WHEN DATEDIFF(YEAR, p.DOB, GETDATE()) < 18 THEN '1. Child'
                WHEN DATEDIFF(YEAR, p.DOB, GETDATE()) < 50 THEN '2. Adult'
                ELSE '3. 50 and over' END AS AgeGroup
    FROM DIAGNOSIS g
    JOIN PATIENT p ON p.PatientID = g.PatientID
) x
GROUP BY AgeGroup, Description
ORDER BY AgeGroup, Cases DESC;
GO

/* 9. Late ambulances for critical patients
   Expect: 3 critical patients waited over 15 minutes */
SELECT p.Name AS Patient, e.TriageLevel, f.Name AS Facility, a.VehicleNo,
       DATEDIFF(MINUTE, a.DispatchTime, a.ResponseTime) AS ResponseMinutes
FROM EMERGENCY_CASE e
JOIN AMBULANCE_1122 a ON a.EmergencyID = e.EmergencyID
JOIN PATIENT p        ON p.PatientID = e.PatientID
JOIN FACILITY f       ON f.FacilityID = e.FacilityID
WHERE e.TriageLevel <= 2
  AND DATEDIFF(MINUTE, a.DispatchTime, a.ResponseTime) > 15
ORDER BY ResponseMinutes DESC;
GO

/* 10. Medico-legal (police) cases
   Expect: 1 road accident case, FIR not yet filed */
SELECT m.MLCNo, m.CaseType, p.Name AS Patient, f.Name AS Hospital,
       s.Name AS ExaminingDoctor, m.PoliceStation,
       DATEDIFF(MINUTE, e.ArrivalTime, m.ReportedToPoliceAt) AS MinutesToReport,
       COALESCE(m.FIRNo, 'FIR not yet filed') AS FIR
FROM MLC m
JOIN EMERGENCY_CASE e ON e.EmergencyID = m.EmergencyID
JOIN PATIENT p        ON p.PatientID = e.PatientID
JOIN FACILITY f       ON f.FacilityID = e.FacilityID
JOIN STAFF s          ON s.StaffID = m.ExaminingDoctorID;
GO

/* 11. Blood donor finder for a B+ patient
   Expect: 15 possible donors (they still need screening) */
SELECT Name, BloodGroup, DATEDIFF(YEAR, DOB, GETDATE()) AS ApproxAge
FROM PATIENT
WHERE BloodGroup IN ('B+', 'B-', 'O+', 'O-')
  AND DATEDIFF(YEAR, DOB, GETDATE()) BETWEEN 18 AND 60
ORDER BY CASE WHEN BloodGroup = 'B+' THEN 1 ELSE 2 END, Name;
GO

/* 12. Dengue follow-up list (subquery)
   Expect: 14 patients */
SELECT Name FROM PATIENT
WHERE PatientID IN (SELECT PatientID FROM DIAGNOSIS WHERE ICD10Code = 'A90');
GO

/* ==================== C. HOSPITAL OPERATIONS ==================== */

/* 13. Hospital scorecard
   Expect: One row for each of the 9 facilities */
SELECT f.Name AS Facility,
  (SELECT COUNT(*) FROM BED b JOIN WARD w ON w.WardID = b.WardID
    WHERE w.FacilityID = f.FacilityID AND b.Status = 'Available') AS FreeBeds,
  (SELECT COUNT(*) FROM APPOINTMENT a
    WHERE a.FacilityID = f.FacilityID AND a.Status = 'Booked') AS UpcomingAppointments,
  (SELECT COUNT(*) FROM REFERRAL r WHERE r.ToFacilityID = f.FacilityID) AS ReferralsReceived,
  (SELECT COUNT(*) FROM MEDICINE_BATCH m
    WHERE m.FacilityID = f.FacilityID AND m.ExpiryDate <= CAST(GETDATE() AS DATE)) AS ExpiredBatches,
  (SELECT COALESCE(SUM(TotalAmount), 0) FROM BILL
    WHERE FacilityID = f.FacilityID AND Status = 'Unpaid') AS UnpaidAmount
FROM FACILITY f;
GO

/* 14. Bed occupancy
   Expect: Medical ICU and Trauma Ward are 100% full */
SELECT f.Name AS Facility, w.Name AS Ward,
       COUNT(*) AS TotalBeds,
       SUM(CASE WHEN b.Status = 'Available' THEN 1 ELSE 0 END) AS FreeBeds,
       CAST(100.0 * SUM(CASE WHEN b.Status = 'Occupied' THEN 1 ELSE 0 END) / COUNT(*) AS DECIMAL(5,1)) AS OccupancyPercent
FROM BED b
JOIN WARD w     ON w.WardID = b.WardID
JOIN FACILITY f ON f.FacilityID = w.FacilityID
GROUP BY f.Name, w.WardID, w.Name
ORDER BY OccupancyPercent DESC;
GO

/* 15. Where is a bed free right now?
   Expect: Free beds, ICU first */
SELECT f.District, f.Name AS Hospital, w.Name AS Ward, b.BedType,
       COUNT(*) AS FreeBeds
FROM BED b
JOIN WARD w     ON w.WardID = b.WardID
JOIN FACILITY f ON f.FacilityID = w.FacilityID
WHERE b.Status = 'Available'
GROUP BY f.District, f.Name, w.Name, b.BedType
ORDER BY CASE WHEN b.BedType = 'ICU' THEN 1 ELSE 2 END, f.District;
GO

/* 16. Referrals still waiting
   Expect: 3 referrals pending, including 1 emergency */
SELECT p.Name AS Patient, src.Name AS FromFacility, dst.Name AS ToFacility,
       r.Urgency, r.Reason,
       DATEDIFF(DAY, r.ReferralDate, GETDATE()) AS DaysWaiting
FROM REFERRAL r
JOIN PATIENT p    ON p.PatientID = r.PatientID
JOIN FACILITY src ON src.FacilityID = r.FromFacilityID
JOIN FACILITY dst ON dst.FacilityID = r.ToFacilityID
WHERE r.Status = 'Pending'
ORDER BY DaysWaiting DESC;
GO

/* 17. Operation theatre schedule
   Expect: 3 operations */
SELECT FORMAT(s.SurgeryDate, 'dddd, dd MMM') AS Day, o.Name AS Theatre,
       s.ProcedureName, p.Name AS Patient, d.Name AS Surgeon,
       DATEDIFF(MINUTE, s.StartTime, s.EndTime) AS Minutes, s.Status
FROM SURGERY s
JOIN OPERATION_THEATRE o ON o.OTID = s.OTID
JOIN PATIENT p           ON p.PatientID = s.PatientID
JOIN STAFF d             ON d.StaffID = s.DoctorID
ORDER BY s.SurgeryDate, s.StartTime;
GO

/* 18. Doctor leaderboard
   Expect: Doctors ranked inside each hospital */
SELECT f.Name AS Facility, s.Name AS Doctor,
       COUNT(DISTINCT a.PatientID) AS Patients,
       RANK() OVER (PARTITION BY f.Name
                    ORDER BY COUNT(DISTINCT a.PatientID) DESC) AS RankInFacility
FROM APPOINTMENT a
JOIN STAFF s    ON s.StaffID = a.DoctorID
JOIN FACILITY f ON f.FacilityID = a.FacilityID
WHERE a.Status IN ('Booked', 'Completed')
GROUP BY f.Name, s.Name
ORDER BY Facility, RankInFacility;
GO

/* 19. Doctor workload report (view)
   Expect: 10 doctors */
SELECT UPPER(Doctor) AS Doctor, Appointments, CONCAT('Rs. ', Fees) AS Fees
FROM DoctorWorkload
ORDER BY Appointments DESC;
GO

/* 20. Who supervises whom (self join)
   Expect: 4 doctors with their supervisors */
SELECT e.Name AS Doctor, m.Name AS Supervisor
FROM STAFF e INNER JOIN STAFF m ON m.StaffID = e.SupervisorID;
GO

/* ==================== D. PHARMACY AND SUPPLIES ==================== */

/* 21. Expired and expiring medicine
   Expect: 2 expired batches, 2 to use first, 2 to watch */
SELECT f.Name AS Facility, m.Name AS Medicine, b.BatchNo, b.QuantityInStock,
       DATEDIFF(DAY, CAST(GETDATE() AS DATE), b.ExpiryDate) AS DaysLeft,
       b.QuantityInStock * m.UnitPrice AS ValueAtRisk,
       CASE WHEN b.ExpiryDate <= CAST(GETDATE() AS DATE) THEN 'REMOVE NOW'
            WHEN b.ExpiryDate <= DATEADD(DAY, 30, CAST(GETDATE() AS DATE)) THEN 'Use first'
            ELSE 'Watch' END AS ActionNeeded
FROM MEDICINE_BATCH b
JOIN MEDICINE m ON m.MedicineID = b.MedicineID
JOIN FACILITY f ON f.FacilityID = b.FacilityID
WHERE b.QuantityInStock > 0
  AND b.ExpiryDate <= DATEADD(DAY, 90, CAST(GETDATE() AS DATE))
ORDER BY DaysLeft;
GO

/* 22. Missing medicines (cross join)
   Expect: 13 gaps */
SELECT f.Name AS Facility, m.Name AS Medicine
FROM FACILITY f
CROSS JOIN MEDICINE m
LEFT JOIN MEDICINE_BATCH b ON b.FacilityID = f.FacilityID AND b.MedicineID = m.MedicineID
WHERE b.BatchID IS NULL;
GO

/* 23. Supplies below reorder level
   Expect: 2 items: surgical gloves and dengue test kits */
SELECT f.Name AS Hospital, i.Name AS Item, i.ReorderLevel,
       SUM(CASE WHEN m.MovementType = 'Issue' THEN -m.Quantity ELSE m.Quantity END) AS InStock
FROM INVENTORY_ITEM i
JOIN FACILITY f       ON f.FacilityID = i.FacilityID
JOIN STOCK_MOVEMENT m ON m.ItemID = i.ItemID
GROUP BY f.Name, i.Name, i.ReorderLevel
HAVING SUM(CASE WHEN m.MovementType = 'Issue' THEN -m.Quantity ELSE m.Quantity END) < i.ReorderLevel;
GO

/* ==================== E. MONEY ==================== */

/* 24. Admitted but never billed
   Expect: 12 admitted patients with no bill yet */
SELECT p.Name AS Patient, f.Name AS Hospital, a.AdmitDate,
       DATEDIFF(DAY, a.AdmitDate, GETDATE()) AS DaysAdmitted
FROM ADMISSION a
JOIN PATIENT p   ON p.PatientID = a.PatientID
JOIN FACILITY f  ON f.FacilityID = a.FacilityID
LEFT JOIN BILL b ON b.PatientID = a.PatientID AND b.FacilityID = a.FacilityID
WHERE a.Status = 'Active' AND b.BillID IS NULL
ORDER BY DaysAdmitted DESC;
GO

/* 25. Insurance share of income
   Expect: Insurance share for each hospital that received payments */
SELECT f.Name AS Facility,
       SUM(y.Amount) AS TotalReceived,
       SUM(CASE WHEN y.Method = 'Insurance' THEN y.Amount ELSE 0 END) AS PaidByInsurance,
       CAST(100.0 * SUM(CASE WHEN y.Method = 'Insurance' THEN y.Amount ELSE 0 END)
            / SUM(y.Amount) AS DECIMAL(5,1)) AS InsurancePercent
FROM PAYMENT y
JOIN BILL b     ON b.BillID = y.BillID
JOIN FACILITY f ON f.FacilityID = b.FacilityID
GROUP BY f.Name;
GO

/* ==================== F. SECURITY ==================== */

/* 26. Privacy watch
   Expect: imran: 5 patients, 2 exports */
SELECT u.Username, u.AssignedRole, CAST(l.AccessTime AS DATE) AS AccessDay,
       COUNT(DISTINCT l.PatientID) AS PatientsAccessed,
       SUM(CASE WHEN l.Action = 'EXPORT' THEN 1 ELSE 0 END) AS Exports
FROM ACCESS_AUDIT_LOG l
JOIN USER_ACCOUNT u ON u.UserID = l.UserID
GROUP BY u.Username, u.AssignedRole, CAST(l.AccessTime AS DATE)
HAVING COUNT(DISTINCT l.PatientID) >= 4
    OR SUM(CASE WHEN l.Action = 'EXPORT' THEN 1 ELSE 0 END) > 0;
GO

/* ==================== G. TRANSACTIONS ==================== */

/* 27. Failed payment is rolled back
   Expect: The bill stays Unpaid */
DECLARE @Bill INT = (SELECT TOP 1 BillID FROM BILL WHERE Status = 'Unpaid' ORDER BY BillDate);
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE BILL SET Status = 'Paid' WHERE BillID = @Bill;
    INSERT INTO PAYMENT (BillID, PaymentDate, Amount, Method)
    SELECT BillID, GETDATE(), TotalAmount, 'Insurance' FROM BILL WHERE BillID = @Bill;
    COMMIT;
    PRINT 'Payment saved';
END TRY
BEGIN CATCH
    ROLLBACK;
    PRINT 'Payment failed, bill unchanged';
END CATCH;
SELECT BillID, Status FROM BILL WHERE BillID = @Bill;
GO

/* 28. Successful payment is committed
   Expect: The same bill becomes Paid */
DECLARE @Bill INT = (SELECT TOP 1 BillID FROM BILL WHERE Status = 'Unpaid' ORDER BY BillDate);
BEGIN TRY
    BEGIN TRANSACTION;
    INSERT INTO PAYMENT (BillID, PaymentDate, Amount, Method)
    SELECT BillID, GETDATE(), TotalAmount, 'Cash' FROM BILL WHERE BillID = @Bill;
    UPDATE BILL SET Status = 'Paid' WHERE BillID = @Bill;
    COMMIT;
    PRINT 'Payment saved';
END TRY
BEGIN CATCH
    ROLLBACK;
    PRINT 'Payment failed';
END CATCH;
SELECT BillID, Status FROM BILL WHERE BillID = @Bill;
GO

/* RESET after a rehearsal, so the two transactions work again */
DELETE y FROM PAYMENT y
JOIN BILL b ON b.BillID = y.BillID
JOIN PATIENT p ON p.PatientID = b.PatientID
WHERE p.Name = 'Tariq Mehmood';
UPDATE BILL SET Status = 'Unpaid'
WHERE PatientID IN (SELECT PatientID FROM PATIENT WHERE Name = 'Tariq Mehmood');
GO