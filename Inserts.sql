/* NHHMS SAMPLE DATA, organised by module
   Run order: 1) your schema script  2) this file (whole file)  3) the queries file
   Hospital names are real. All people, licences, records and figures are fictional.
   Dates are relative to the day you run it. */
USE NHHMS_DB;
GO
IF COL_LENGTH('STAFF', 'SupervisorID') IS NULL
    ALTER TABLE STAFF ADD SupervisorID INT NULL
        CONSTRAINT FK_Staff_Supervisor REFERENCES STAFF(StaffID);
GO
IF OBJECT_ID('CK_Staff_NotOwnSupervisor') IS NULL
    ALTER TABLE STAFF ADD CONSTRAINT CK_Staff_NotOwnSupervisor CHECK (SupervisorID <> StaffID);
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM FACILITY) OR EXISTS (SELECT 1 FROM PATIENT)
BEGIN
    RAISERROR('NHHMS_DB already has data. Run your schema script first.', 16, 1);
    RETURN;
END;
DECLARE @d DATE = CAST(GETDATE() AS DATE);
DECLARE @t DATETIME2 = CAST(@d AS DATETIME2);
BEGIN TRANSACTION;

/* ==================== 1. HOSPITALS AND INFRASTRUCTURE ==================== */

-- FACILITY (IDs 1 to 9)
INSERT INTO FACILITY (Name, Category, Ownership, Address, District, Tehsil, Capacity, IsTeaching, Has1122, IsAccessible, HasPharmacy, HasLaboratory, HasRadiology, HasParking) VALUES
('Mayo Hospital', 'Teaching Hospital', 'Public', 'Nila Gumbad, Anarkali', 'Lahore', 'Lahore City', 2400, 1, 1, 1, 1, 1, 1, 1),
('DHQ Hospital Kasur', 'DHQ', 'Public', 'Kasur City', 'Kasur', 'Kasur', 300, 0, 1, 1, 1, 1, 1, 1),
('THQ Hospital Raiwind', 'THQ', 'Public', 'Raiwind', 'Lahore', 'Raiwind', 100, 0, 1, 1, 1, 1, 1, 0),
('Services Hospital', 'Teaching Hospital', 'Public', 'Jail Road', 'Lahore', 'Lahore City', 1200, 1, 1, 1, 1, 1, 1, 1),
('Model Town Family Clinic', 'Clinic', 'Private', 'Model Town', 'Lahore', 'Model Town', 10, 0, 0, 1, 1, 0, 0, 1),
('PIMS Hospital', 'Teaching Hospital', 'Public', 'G-8/3', 'Islamabad', 'Islamabad', 1100, 1, 0, 1, 1, 1, 1, 1),
('Federal Government Polyclinic', 'Hospital', 'Public', 'G-6/2', 'Islamabad', 'Islamabad', 500, 0, 0, 1, 1, 1, 1, 1),
('Holy Family Hospital', 'Teaching Hospital', 'Public', 'Satellite Town', 'Rawalpindi', 'Rawalpindi', 900, 1, 1, 1, 1, 1, 1, 1),
('Benazir Bhutto Hospital', 'Teaching Hospital', 'Public', 'Murree Road', 'Rawalpindi', 'Rawalpindi', 750, 1, 1, 1, 1, 1, 1, 1);

-- TEACHING_HOSPITAL
INSERT INTO TEACHING_HOSPITAL (FacilityID, Affiliation, TeachingPrograms) VALUES
(1, 'King Edward Medical University', 'MBBS, FCPS, MS, MD'),
(4, 'Services Institute of Medical Sciences', 'MBBS, FCPS, MD'),
(6, 'Shaheed Zulfiqar Ali Bhutto Medical University', 'MBBS, FCPS'),
(8, 'Rawalpindi Medical University', 'MBBS, FCPS'),
(9, 'Rawalpindi Medical University', 'MBBS, FCPS');

-- CLINIC
INSERT INTO CLINIC (FacilityID, ServicesOffered) VALUES
(5, 'General OPD, vaccination, antenatal check-ups');

-- DEPARTMENT (IDs 1 to 16)
INSERT INTO DEPARTMENT (Name, FacilityID) VALUES
('Medicine', 1),
('General Surgery', 1),
('Cardiology', 1),
('Emergency', 2),
('Medicine', 2),
('Paediatrics', 3),
('Gynaecology and Obstetrics', 3),
('Orthopaedics', 4),
('Nephrology', 4),
('Radiology', 1),
('Neurosurgery', 6),
('Medicine', 7),
('Paediatrics', 8),
('Emergency', 9),
('Cardiology', 6),
('Gynaecology and Obstetrics', 8);

-- WARD (IDs 1 to 13)
INSERT INTO WARD (Name, FacilityID) VALUES
('Medical Unit I', 1),
('Medical ICU', 1),
('Male Medical Ward', 2),
('Female Medical Ward', 3),
('Surgical Unit I', 1),
('Paediatric Ward', 3),
('Dengue Isolation Ward', 2),
('Orthopaedic Ward', 4),
('Nephrology Ward', 4),
('Cardiac Care Unit', 6),
('General Medical Ward', 7),
('Maternity Ward', 8),
('Trauma Ward', 9);

-- BED
INSERT INTO BED (WardID, BedNo, BedType, Status) VALUES
(1, 'M1', 'General', 'Occupied'),
(1, 'M2', 'General', 'Occupied'),
(1, 'M3', 'General', 'Available'),
(1, 'M4', 'General', 'Occupied'),
(2, 'I1', 'ICU', 'Occupied'),
(2, 'I2', 'ICU', 'Occupied'),
(3, 'G1', 'General', 'Occupied'),
(3, 'G2', 'General', 'Available'),
(3, 'G3', 'General', 'Maintenance'),
(4, 'R1', 'General', 'Available'),
(4, 'R2', 'General', 'Occupied'),
(5, 'S1', 'General', 'Occupied'),
(5, 'S2', 'General', 'Available'),
(5, 'S3', 'General', 'Occupied'),
(5, 'S4', 'General', 'Available'),
(5, 'S5', 'General', 'Maintenance'),
(5, 'S6', 'General', 'Occupied'),
(6, 'P1', 'General', 'Occupied'),
(6, 'P2', 'General', 'Available'),
(6, 'P3', 'General', 'Available'),
(6, 'P4', 'General', 'Occupied'),
(8, 'OR1', 'General', 'Occupied'),
(8, 'OR2', 'General', 'Available'),
(9, 'N1', 'Dialysis', 'Occupied'),
(9, 'N2', 'Dialysis', 'Available'),
(10, 'CC1', 'ICU', 'Occupied'),
(10, 'CC2', 'ICU', 'Occupied'),
(10, 'CC3', 'ICU', 'Available'),
(11, 'GM1', 'General', 'Occupied'),
(11, 'GM2', 'General', 'Available'),
(12, 'MT1', 'General', 'Occupied'),
(12, 'MT2', 'General', 'Occupied'),
(12, 'MT3', 'General', 'Available'),
(13, 'TR1', 'General', 'Occupied'),
(13, 'TR2', 'General', 'Occupied');

-- OPERATION_THEATRE (IDs 1 to 8)
INSERT INTO OPERATION_THEATRE (Name, FacilityID) VALUES
('Main OT 1', 1),
('Emergency OT', 1),
('OT 1', 2),
('OT 1', 4),
('Main OT', 6),
('Main OT', 7),
('Main OT', 8),
('Main OT', 9);

/* ==================== 2. STAFF ==================== */

-- STAFF (IDs 1 to 17)
INSERT INTO STAFF (Name, Role, FacilityID) VALUES
('Dr. Ayesha Khan', 'Doctor', 1),
('Dr. Bilal Ahmed', 'Doctor', 1),
('Dr. Sana Tariq', 'Doctor', 2),
('Dr. Usman Raza', 'Doctor', 3),
('Imran Ali', 'Admin', 1),
('Nadia Noor', 'Nurse', 2),
('Dr. Hassan Mirza', 'Doctor', 1),
('Dr. Mahnoor Zaidi', 'Doctor', 2),
('Rubina Akhtar', 'Nurse', 1),
('Sajid Hussain', 'Nurse', 3),
('Kamran Shafiq', 'Technician', 1),
('Farah Naz', 'Pharmacist', 1),
('Zeeshan Ali', 'Technician', 2),
('Dr. Omar Farooqi', 'Doctor', 6),
('Dr. Hina Rauf', 'Doctor', 7),
('Dr. Asad Mahmood', 'Doctor', 8),
('Dr. Maria Kiani', 'Doctor', 9);

-- DOCTOR
INSERT INTO DOCTOR (StaffID, Specialization, ConsultantGrade, PMDC_LicenseNo, LicenseExpiry, LicenseStatus) VALUES
(1, 'Medicine', 'Consultant', 'DEMO-001', DATEADD(DAY,400,@d), 'Active'),
(2, 'Surgery', 'Senior Registrar', 'DEMO-002', DATEADD(DAY,20,@d), 'Active'),
(3, 'Emergency', 'Registrar', 'DEMO-003', DATEADD(DAY,-15,@d), 'Expired'),
(4, 'Paediatrics', 'Consultant', 'DEMO-004', DATEADD(DAY,300,@d), 'Active'),
(7, 'Cardiology', 'Consultant', 'DEMO-005', DATEADD(DAY,500,@d), 'Active'),
(8, 'Medicine', 'Registrar', 'DEMO-006', DATEADD(DAY,250,@d), 'Active'),
(14, 'Cardiology', 'Consultant', 'DEMO-101', DATEADD(DAY,400,@d), 'Active'),
(15, 'Medicine', 'Consultant', 'DEMO-102', DATEADD(DAY,400,@d), 'Active'),
(16, 'Gynaecology', 'Consultant', 'DEMO-103', DATEADD(DAY,400,@d), 'Active'),
(17, 'Emergency', 'Consultant', 'DEMO-104', DATEADD(DAY,400,@d), 'Active');

-- NURSE
INSERT INTO NURSE (StaffID, NursingCouncil_LicenseNo, LicenseStatus) VALUES
(6, 'DEMO-N6', 'Active'),
(9, 'DEMO-N9', 'Active'),
(10, 'DEMO-N10', 'Active');

-- TECHNICIAN
INSERT INTO TECHNICIAN (StaffID, SkillArea, Certification) VALUES
(11, 'Pathology laboratory', 'Diploma in Medical Laboratory Technology'),
(13, 'Radiography', 'Diploma in Radiography');

-- PHARMACIST
INSERT INTO PHARMACIST (StaffID, PCP_RegistrationNo, LicenseExpiry, LicenseStatus) VALUES
(12, 'PCP-SAMPLE-001', DATEADD(DAY,365,@d), 'Active');

-- ADMIN_STAFF
INSERT INTO ADMIN_STAFF (StaffID, Designation) VALUES
(5, 'Records Officer');

-- DOCTOR_DEPARTMENT
INSERT INTO DOCTOR_DEPARTMENT (DoctorID, DeptID, IsPrimary, StartDate) VALUES
(1, 1, 1, '2019-03-01'),
(2, 1, 0, '2023-01-10'),
(2, 2, 1, '2021-07-15'),
(3, 4, 1, '2022-05-01'),
(4, 6, 1, '2018-09-20'),
(7, 3, 1, '2017-02-01');

-- STAFF_SHIFT (IDs 1 to 3)
INSERT INTO STAFF_SHIFT (StaffID, WardID, ShiftDate, ShiftType) VALUES
(6, 3, @d, 'Morning'),
(9, 1, @d, 'Morning'),
(10, 4, @d, 'Evening');

-- Supervisors (recursive relationship)
UPDATE STAFF SET SupervisorID = 1 WHERE StaffID = 2;
UPDATE STAFF SET SupervisorID = 1 WHERE StaffID = 3;
UPDATE STAFF SET SupervisorID = 1 WHERE StaffID = 7;
UPDATE STAFF SET SupervisorID = 2 WHERE StaffID = 8;

/* ==================== 3. PATIENTS AND CLINICAL CARE ==================== */

-- PATIENT (IDs 1 to 38)
INSERT INTO PATIENT (Name, DOB, Gender, BloodGroup) VALUES
('Ahmed Hassan', '1985-03-12', 'Male', 'B+'),
('Fatima Bibi', '1992-07-01', 'Female', 'O+'),
('Ali Raza', '2015-11-20', 'Male', 'A+'),
('Zainab Malik', '1970-01-05', 'Female', 'AB+'),
('Hamza Sheikh', '2000-09-18', 'Male', 'O-'),
('Maryam Iqbal', '1998-04-25', 'Female', 'B-'),
('Tariq Mehmood', '1958-12-30', 'Male', 'A-'),
('Hira Javed', '1989-06-14', 'Female', 'O+'),
('Usman Ghani', '1955-01-01', 'Male', 'A+'),
('Ayesha Siddiqui', '1962-02-06', 'Female', 'B+'),
('Kashif Mehmood', '1969-03-11', 'Male', 'O+'),
('Rabia Anwar', '1976-04-16', 'Female', 'AB+'),
('Saad Qureshi', '1983-05-21', 'Male', 'O-'),
('Nimra Shah', '1990-06-26', 'Female', 'A-'),
('Faisal Iqbal', '1997-07-03', 'Male', 'A+'),
('Sadia Parveen', '2004-08-08', 'Female', 'B+'),
('Waqar Younas', '2011-09-13', 'Male', 'O+'),
('Mehwish Aslam', '1956-10-18', 'Female', 'AB+'),
('Danish Akram', '1963-11-23', 'Male', 'O-'),
('Iqra Nadeem', '1970-12-28', 'Female', 'A-'),
('Shahid Latif', '1977-01-05', 'Male', 'A+'),
('Komal Riaz', '1984-02-10', 'Female', 'B+'),
('Adnan Bashir', '1991-03-15', 'Male', 'O+'),
('Sehrish Gul', '1998-04-20', 'Female', 'AB+'),
('Naveed Anjum', '2005-05-25', 'Male', 'O-'),
('Amna Farooq', '2012-06-02', 'Female', 'A-'),
('Rizwan Haider', '1957-07-07', 'Male', 'A+'),
('Bushra Kanwal', '1964-08-12', 'Female', 'B+'),
('Junaid Sattar', '1971-09-17', 'Male', 'O+'),
('Laiba Noor', '1978-10-22', 'Female', 'AB+'),
('Haroon Abbasi', '1966-02-11', 'Male', 'B+'),
('Saima Kayani', '1994-08-23', 'Female', 'O+'),
('Taimoor Satti', '1988-05-02', 'Male', 'A+'),
('Noreen Akhtar', '1975-10-19', 'Female', 'AB+'),
('Zubair Minhas', '2012-03-30', 'Male', 'O+'),
('Mahira Chaudhry', '1999-12-07', 'Female', 'B-'),
('Arshad Janjua', '1959-07-16', 'Male', 'O-'),
('Sobia Raja', '1983-01-27', 'Female', 'A-');

-- PATIENT_REGISTRATION
INSERT INTO PATIENT_REGISTRATION (PatientID, FacilityID, MRN, RegistrationDate) VALUES
(1, 2, 'MRN-2-1001', DATEADD(DAY,-90,@d)),
(2, 3, 'MRN-3-1002', DATEADD(DAY,-90,@d)),
(3, 1, 'MRN-1-1003', DATEADD(DAY,-90,@d)),
(4, 2, 'MRN-2-1004', DATEADD(DAY,-90,@d)),
(5, 3, 'MRN-3-1005', DATEADD(DAY,-90,@d)),
(6, 1, 'MRN-1-1006', DATEADD(DAY,-90,@d)),
(7, 2, 'MRN-2-1007', DATEADD(DAY,-90,@d)),
(8, 3, 'MRN-3-1008', DATEADD(DAY,-90,@d)),
(9, 1, 'MRN-1-1009', DATEADD(DAY,-90,@d)),
(10, 2, 'MRN-2-1010', DATEADD(DAY,-90,@d)),
(11, 3, 'MRN-3-1011', DATEADD(DAY,-90,@d)),
(12, 1, 'MRN-1-1012', DATEADD(DAY,-90,@d)),
(13, 2, 'MRN-2-1013', DATEADD(DAY,-90,@d)),
(14, 3, 'MRN-3-1014', DATEADD(DAY,-90,@d)),
(15, 1, 'MRN-1-1015', DATEADD(DAY,-90,@d)),
(16, 2, 'MRN-2-1016', DATEADD(DAY,-90,@d)),
(17, 3, 'MRN-3-1017', DATEADD(DAY,-90,@d)),
(18, 1, 'MRN-1-1018', DATEADD(DAY,-90,@d)),
(19, 2, 'MRN-2-1019', DATEADD(DAY,-90,@d)),
(20, 3, 'MRN-3-1020', DATEADD(DAY,-90,@d)),
(21, 1, 'MRN-1-1021', DATEADD(DAY,-90,@d)),
(22, 2, 'MRN-2-1022', DATEADD(DAY,-90,@d)),
(23, 3, 'MRN-3-1023', DATEADD(DAY,-90,@d)),
(24, 1, 'MRN-1-1024', DATEADD(DAY,-90,@d)),
(25, 2, 'MRN-2-1025', DATEADD(DAY,-90,@d)),
(26, 3, 'MRN-3-1026', DATEADD(DAY,-90,@d)),
(27, 1, 'MRN-1-1027', DATEADD(DAY,-90,@d)),
(28, 2, 'MRN-2-1028', DATEADD(DAY,-90,@d)),
(29, 3, 'MRN-3-1029', DATEADD(DAY,-90,@d)),
(30, 1, 'MRN-1-1030', DATEADD(DAY,-90,@d));

-- APPOINTMENT (IDs 1 to 32)
INSERT INTO APPOINTMENT (PatientID, DoctorID, FacilityID, ApptDateTime, Status, Amount) VALUES
(1, 3, 2, DATEADD(DAY,2,@t), 'Booked', 800.00),
(2, 3, 2, DATEADD(DAY,3,@t), 'Booked', 800.00),
(4, 2, 1, DATEADD(DAY,30,@t), 'Booked', 1500.00),
(7, 1, 1, DATEADD(DAY,4,@t), 'Booked', 2000.00),
(8, 1, 1, DATEADD(DAY,-2,@t), 'Completed', 2000.00),
(9, 1, 1, DATEADD(HOUR,-63,@t), 'Completed', 1000.00),
(10, 4, 3, DATEADD(HOUR,82,@t), 'Booked', 1500.00),
(11, 7, 1, DATEADD(HOUR,-229,@t), 'Completed', 2000.00),
(12, 8, 2, DATEADD(HOUR,-84,@t), 'Cancelled', 800.00),
(13, 1, 1, DATEADD(HOUR,-203,@t), 'NoShow', 1000.00),
(14, 4, 3, DATEADD(HOUR,-178,@t), 'Completed', 1500.00),
(15, 7, 1, DATEADD(HOUR,207,@t), 'Booked', 2000.00),
(16, 8, 2, DATEADD(HOUR,-351,@t), 'Completed', 800.00),
(17, 1, 1, DATEADD(HOUR,-206,@t), 'Cancelled', 1000.00),
(18, 4, 3, DATEADD(HOUR,-325,@t), 'NoShow', 1500.00),
(19, 7, 1, DATEADD(HOUR,-300,@t), 'Completed', 2000.00),
(20, 8, 2, DATEADD(HOUR,109,@t), 'Booked', 800.00),
(21, 1, 1, DATEADD(HOUR,-466,@t), 'Completed', 1000.00),
(22, 4, 3, DATEADD(HOUR,-321,@t), 'Cancelled', 1500.00),
(23, 7, 1, DATEADD(HOUR,-447,@t), 'NoShow', 2000.00),
(24, 8, 2, DATEADD(HOUR,-422,@t), 'Completed', 800.00),
(25, 1, 1, DATEADD(HOUR,227,@t), 'Booked', 1000.00),
(26, 4, 3, DATEADD(HOUR,-588,@t), 'Completed', 1500.00),
(27, 7, 1, DATEADD(HOUR,-443,@t), 'Cancelled', 2000.00),
(28, 8, 2, DATEADD(HOUR,-562,@t), 'NoShow', 800.00),
(31, 14, 6, DATEADD(DAY,5,@t), 'Booked', 2000.00),
(32, 16, 8, DATEADD(DAY,7,@t), 'Booked', 1500.00),
(33, 15, 7, DATEADD(DAY,3,@t), 'Booked', 1000.00),
(34, 14, 6, DATEADD(DAY,-4,@t), 'Completed', 2000.00),
(36, 16, 8, DATEADD(DAY,-2,@t), 'Completed', 1500.00),
(37, 17, 9, DATEADD(DAY,-1,@t), 'Completed', 800.00),
(38, 15, 7, DATEADD(DAY,-6,@t), 'Completed', 1000.00);

-- OPD_VISIT (IDs 1 to 9)
INSERT INTO OPD_VISIT (PatientID, DoctorID, ApptID, VisitDate, ConsultationFee, Status) VALUES
(8, 1, 5, DATEADD(DAY,-2,@d), 2000.00, 'Completed'),
(9, 1, 6, DATEADD(DAY,-3,@d), 1000.00, 'Completed'),
(11, 7, 8, DATEADD(DAY,-10,@d), 2000.00, 'Completed'),
(14, 4, 11, DATEADD(DAY,-8,@d), 1500.00, 'Completed'),
(16, 8, 13, DATEADD(DAY,-15,@d), 800.00, 'Completed'),
(19, 7, 16, DATEADD(DAY,-13,@d), 2000.00, 'Completed'),
(21, 1, 18, DATEADD(DAY,-20,@d), 1000.00, 'Completed'),
(24, 8, 21, DATEADD(DAY,-18,@d), 800.00, 'Completed'),
(26, 4, 23, DATEADD(DAY,-25,@d), 1500.00, 'Completed');

-- ADMISSION (IDs 1 to 21)
INSERT INTO ADMISSION (PatientID, FacilityID, WardID, BedNo, AdmitDate, Status) VALUES
(1, 1, 1, 'M1', DATEADD(DAY,-1,@d), 'Active'),
(2, 1, 1, 'M2', DATEADD(DAY,-2,@d), 'Active'),
(3, 1, 1, 'M4', DATEADD(DAY,-3,@d), 'Active'),
(4, 1, 2, 'I1', DATEADD(DAY,-4,@d), 'Active'),
(5, 1, 2, 'I2', DATEADD(DAY,-5,@d), 'Active'),
(6, 2, 3, 'G1', @d, 'Active'),
(7, 3, 4, 'R2', DATEADD(DAY,-1,@d), 'Active'),
(8, 1, 5, 'S1', DATEADD(DAY,-2,@d), 'Active'),
(9, 1, 5, 'S3', DATEADD(DAY,-3,@d), 'Active'),
(10, 1, 5, 'S6', DATEADD(DAY,-4,@d), 'Active'),
(11, 3, 6, 'P1', DATEADD(DAY,-5,@d), 'Active'),
(12, 3, 6, 'P4', @d, 'Active'),
(13, 4, 8, 'OR1', DATEADD(DAY,-1,@d), 'Active'),
(14, 4, 9, 'N1', DATEADD(DAY,-2,@d), 'Active'),
(31, 6, 10, 'CC1', DATEADD(DAY,-2,@d), 'Active'),
(32, 8, 12, 'MT1', DATEADD(DAY,-2,@d), 'Active'),
(33, 9, 13, 'TR2', DATEADD(DAY,-2,@d), 'Active'),
(34, 6, 10, 'CC2', DATEADD(DAY,-2,@d), 'Active'),
(36, 8, 12, 'MT2', DATEADD(DAY,-2,@d), 'Active'),
(37, 9, 13, 'TR1', DATEADD(DAY,-2,@d), 'Active'),
(38, 7, 11, 'GM1', DATEADD(DAY,-2,@d), 'Active');

-- SURGERY (IDs 1 to 3)
INSERT INTO SURGERY (PatientID, DoctorID, OTID, ProcedureName, SurgeryDate, StartTime, EndTime, Status) VALUES
(19, 2, 1, 'Laparoscopic cholecystectomy', DATEADD(DAY,-6,@d), '09:00', '11:00', 'Completed'),
(21, 2, 2, 'Appendectomy', DATEADD(DAY,-2,@d), '14:00', '15:30', 'Completed'),
(25, 2, 1, 'Inguinal hernia repair', DATEADD(DAY,3,@d), '10:00', '11:30', 'Scheduled');

-- DIAGNOSIS (IDs 1 to 30)
INSERT INTO DIAGNOSIS (PatientID, DoctorID, DiagnosisDate, ICD10Code, Description) VALUES
(1, 3, DATEADD(DAY,-20,@d), 'A90', 'Dengue fever'),
(2, 3, DATEADD(DAY,-12,@d), 'A90', 'Dengue fever'),
(3, 3, DATEADD(DAY,-10,@d), 'A90', 'Dengue fever'),
(4, 3, DATEADD(DAY,-5,@d), 'A90', 'Dengue fever'),
(5, 3, DATEADD(DAY,-3,@d), 'A90', 'Dengue fever'),
(6, 3, DATEADD(DAY,-1,@d), 'A90', 'Dengue fever'),
(7, 1, DATEADD(DAY,-6,@d), 'I10', 'Hypertension'),
(8, 1, DATEADD(DAY,-2,@d), 'E11.9', 'Type 2 diabetes'),
(9, 1, DATEADD(DAY,-25,@d), 'A90', 'Dengue fever'),
(10, 1, DATEADD(DAY,-18,@d), 'A90', 'Dengue fever'),
(11, 1, DATEADD(DAY,-9,@d), 'A90', 'Dengue fever'),
(12, 1, DATEADD(DAY,-4,@d), 'A90', 'Dengue fever'),
(13, 1, DATEADD(DAY,-2,@d), 'J18.9', 'Pneumonia'),
(14, 4, DATEADD(DAY,-5,@d), 'I10', 'Hypertension'),
(15, 7, DATEADD(DAY,-8,@d), 'E11.9', 'Type 2 diabetes'),
(16, 8, DATEADD(DAY,-11,@d), 'J45.9', 'Asthma'),
(17, 1, DATEADD(DAY,-14,@d), 'K29.7', 'Gastritis'),
(18, 4, DATEADD(DAY,-17,@d), 'J18.9', 'Pneumonia'),
(19, 7, DATEADD(DAY,-20,@d), 'I10', 'Hypertension'),
(20, 8, DATEADD(DAY,-23,@d), 'E11.9', 'Type 2 diabetes'),
(21, 1, DATEADD(DAY,-26,@d), 'J45.9', 'Asthma'),
(22, 4, DATEADD(DAY,-29,@d), 'K29.7', 'Gastritis'),
(23, 7, DATEADD(DAY,-32,@d), 'J18.9', 'Pneumonia'),
(24, 8, DATEADD(DAY,-35,@d), 'I10', 'Hypertension'),
(31, 14, DATEADD(DAY,-9,@d), 'I21.9', 'Acute myocardial infarction'),
(32, 16, DATEADD(DAY,-3,@d), 'A90', 'Dengue fever'),
(33, 15, DATEADD(DAY,-11,@d), 'J45.9', 'Asthma'),
(35, 17, DATEADD(DAY,-22,@d), 'A90', 'Dengue fever'),
(36, 16, DATEADD(DAY,-7,@d), 'A90', 'Dengue fever'),
(37, 17, DATEADD(DAY,-17,@d), 'A90', 'Dengue fever');

-- LABTEST (IDs 1 to 24)
INSERT INTO LABTEST (PatientID, DoctorID, TestName, TestDate, Result) VALUES
(1, 3, 'Complete Blood Count with platelets', DATEADD(DAY,-20,@d), 'Low platelet count'),
(2, 3, 'Complete Blood Count with platelets', DATEADD(DAY,-12,@d), 'Low platelet count'),
(3, 3, 'Complete Blood Count with platelets', DATEADD(DAY,-10,@d), 'Low platelet count'),
(4, 3, 'Complete Blood Count with platelets', DATEADD(DAY,-5,@d), 'Low platelet count'),
(5, 3, 'Complete Blood Count with platelets', DATEADD(DAY,-3,@d), 'Low platelet count'),
(6, 3, 'Complete Blood Count with platelets', DATEADD(DAY,-1,@d), 'Low platelet count'),
(7, 1, 'Renal Function Tests', DATEADD(DAY,-6,@d), 'Within normal limits'),
(8, 1, 'HbA1c', DATEADD(DAY,-2,@d), 'HbA1c 8.2%'),
(9, 1, 'Complete Blood Count with platelets', DATEADD(DAY,-25,@d), 'Low platelet count'),
(10, 1, 'Complete Blood Count with platelets', DATEADD(DAY,-18,@d), 'Low platelet count'),
(11, 1, 'Complete Blood Count with platelets', DATEADD(DAY,-9,@d), 'Low platelet count'),
(12, 1, 'Complete Blood Count with platelets', DATEADD(DAY,-4,@d), 'Low platelet count'),
(13, 1, 'Chest X-ray', DATEADD(DAY,-2,@d), 'Right lower zone consolidation'),
(14, 4, 'Renal Function Tests', DATEADD(DAY,-5,@d), 'Within normal limits'),
(15, 7, 'HbA1c', DATEADD(DAY,-8,@d), 'HbA1c 8.2%'),
(16, 8, 'Spirometry', DATEADD(DAY,-11,@d), 'Obstructive pattern'),
(17, 1, 'H. pylori antigen', DATEADD(DAY,-14,@d), 'Positive'),
(18, 4, 'Chest X-ray', DATEADD(DAY,-17,@d), 'Right lower zone consolidation'),
(19, 7, 'Renal Function Tests', DATEADD(DAY,-20,@d), 'Within normal limits'),
(20, 8, 'HbA1c', DATEADD(DAY,-23,@d), 'HbA1c 8.2%'),
(21, 1, 'Spirometry', DATEADD(DAY,-26,@d), 'Obstructive pattern'),
(22, 4, 'H. pylori antigen', DATEADD(DAY,-29,@d), 'Positive'),
(23, 7, 'Chest X-ray', DATEADD(DAY,-32,@d), 'Right lower zone consolidation'),
(24, 8, 'Renal Function Tests', DATEADD(DAY,-35,@d), 'Within normal limits');

-- REFERRAL (IDs 1 to 10)
INSERT INTO REFERRAL (PatientID, FromFacilityID, ToFacilityID, ReferringDoctorID, ReferralDate, Reason, Urgency, Status) VALUES
(1, 2, 1, 3, DATEADD(DAY,-19,@d), 'Low platelets', 'Emergency', 'Completed'),
(4, 2, 1, 3, DATEADD(DAY,-4,@d), 'Needs ICU', 'Emergency', 'Accepted'),
(5, 2, 1, 3, DATEADD(DAY,-2,@d), 'Needs ICU', 'Urgent', 'Pending'),
(3, 3, 1, 4, DATEADD(DAY,-8,@d), 'Specialist opinion', 'Routine', 'Rejected'),
(7, 3, 2, 4, DATEADD(DAY,-6,@d), 'Cardiac tests', 'Urgent', 'Accepted'),
(13, 2, 1, 8, DATEADD(DAY,-12,@d), 'CT scan needed', 'Routine', 'Completed'),
(14, 3, 1, 4, DATEADD(DAY,-7,@d), 'Breathing difficulty', 'Emergency', 'Accepted'),
(15, 2, 1, 8, DATEADD(DAY,-3,@d), 'Cardiac review', 'Urgent', 'Pending'),
(16, 3, 2, 4, DATEADD(DAY,-15,@d), 'X-ray needed', 'Routine', 'Completed'),
(37, 9, 6, 17, DATEADD(DAY,-1,@d), 'Neurosurgery opinion', 'Emergency', 'Pending');

/* ==================== 4. PHARMACY ==================== */

-- MEDICINE (IDs 1 to 6)
INSERT INTO MEDICINE (Name, Manufacturer, Form, Strength, UnitPrice) VALUES
('Paracetamol', 'GSK Pakistan', 'Tablet', '500mg', 3.00),
('Ceftriaxone', 'GSK Pakistan', 'Injection', '1g', 250.00),
('Insulin', 'Getz Pharma', 'Vial', '100IU', 900.00),
('Amoxicillin', 'GSK Pakistan', 'Capsule', '500mg', 15.00),
('ORS', 'Getz Pharma', 'Sachet', '20g', 25.00),
('Omeprazole', 'Getz Pharma', 'Capsule', '20mg', 12.00);

-- MEDICINE_BATCH (IDs 1 to 41)
INSERT INTO MEDICINE_BATCH (MedicineID, FacilityID, BatchNo, ManufactureDate, ExpiryDate, QuantityInStock) VALUES
(1, 1, 'P-01', DATEADD(DAY,-700,@d), DATEADD(DAY,25,@d), 5000),
(2, 2, 'C-01', DATEADD(DAY,-800,@d), DATEADD(DAY,-10,@d), 120),
(3, 1, 'I-01', DATEADD(DAY,-300,@d), DATEADD(DAY,60,@d), 200),
(1, 3, 'P-02', DATEADD(DAY,-100,@d), DATEADD(DAY,600,@d), 3000),
(4, 1, 'A-01', DATEADD(DAY,-200,@d), DATEADD(DAY,400,@d), 2500),
(4, 2, 'A-02', DATEADD(DAY,-600,@d), DATEADD(DAY,18,@d), 900),
(5, 1, 'O-01', DATEADD(DAY,-100,@d), DATEADD(DAY,500,@d), 4000),
(5, 2, 'O-02', DATEADD(DAY,-500,@d), DATEADD(DAY,75,@d), 1500),
(6, 3, 'M-01', DATEADD(DAY,-700,@d), DATEADD(DAY,-4,@d), 300),
(2, 1, 'C-02', DATEADD(DAY,-90,@d), DATEADD(DAY,300,@d), 450),
(3, 3, 'I-02', DATEADD(DAY,-200,@d), DATEADD(DAY,120,@d), 60),
(1, 4, 'SH-1', DATEADD(DAY,-120,@d), DATEADD(DAY,500,@d), 800),
(2, 4, 'SH-2', DATEADD(DAY,-120,@d), DATEADD(DAY,500,@d), 800),
(3, 4, 'SH-3', DATEADD(DAY,-120,@d), DATEADD(DAY,500,@d), 800),
(4, 4, 'SH-4', DATEADD(DAY,-120,@d), DATEADD(DAY,500,@d), 800),
(5, 4, 'SH-5', DATEADD(DAY,-120,@d), DATEADD(DAY,500,@d), 800),
(6, 4, 'SH-6', DATEADD(DAY,-120,@d), DATEADD(DAY,500,@d), 800),
(1, 6, 'F6-1', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(2, 6, 'F6-2', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(3, 6, 'F6-3', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(4, 6, 'F6-4', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(5, 6, 'F6-5', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(6, 6, 'F6-6', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(1, 7, 'F7-1', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(2, 7, 'F7-2', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(3, 7, 'F7-3', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(4, 7, 'F7-4', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(5, 7, 'F7-5', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(6, 7, 'F7-6', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(1, 8, 'F8-1', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(2, 8, 'F8-2', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(3, 8, 'F8-3', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(4, 8, 'F8-4', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(5, 8, 'F8-5', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(6, 8, 'F8-6', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(1, 9, 'F9-1', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(2, 9, 'F9-2', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(3, 9, 'F9-3', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(4, 9, 'F9-4', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(5, 9, 'F9-5', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600),
(6, 9, 'F9-6', DATEADD(DAY,-100,@d), DATEADD(DAY,450,@d), 600);

-- PRESCRIPTION
INSERT INTO PRESCRIPTION (DiagnosisID, PrescNo, MedicineID, Dosage, Duration) VALUES
(1, 1, 1, 'As directed by doctor', '5 days'),
(2, 1, 1, 'As directed by doctor', '5 days'),
(3, 1, 1, 'As directed by doctor', '5 days'),
(4, 1, 1, 'As directed by doctor', '5 days'),
(5, 1, 1, 'As directed by doctor', '5 days'),
(6, 1, 1, 'As directed by doctor', '5 days'),
(8, 1, 3, 'As directed by doctor', '5 days'),
(9, 1, 1, 'As directed by doctor', '5 days'),
(10, 1, 1, 'As directed by doctor', '5 days'),
(11, 1, 1, 'As directed by doctor', '5 days'),
(12, 1, 1, 'As directed by doctor', '5 days'),
(13, 1, 2, 'As directed by doctor', '5 days'),
(15, 1, 3, 'As directed by doctor', '5 days'),
(17, 1, 6, 'As directed by doctor', '5 days'),
(18, 1, 2, 'As directed by doctor', '5 days'),
(20, 1, 3, 'As directed by doctor', '5 days'),
(22, 1, 6, 'As directed by doctor', '5 days'),
(23, 1, 2, 'As directed by doctor', '5 days');

/* ==================== 5. BILLING AND INSURANCE ==================== */

-- INSURANCE_SCHEME (IDs 1 to 1)
INSERT INTO INSURANCE_SCHEME (Name, Provider, SchemeType, CoverageLimit, CoveragePercent) VALUES
('Sehat Card Plus', 'State Life Insurance Corporation', 'Government', 1000000.00, 100.00);

-- PATIENT_INSURANCE
INSERT INTO PATIENT_INSURANCE (PatientID, SchemeID, PolicyNo, ValidFrom, ValidTo) VALUES
(1, 1, 'SC-SAMPLE-1', '2026-01-01', '2027-12-31'),
(9, 1, 'SC-SAMPLE-9', '2026-01-01', '2027-12-31'),
(12, 1, 'SC-SAMPLE-12', '2026-01-01', '2027-12-31'),
(18, 1, 'SC-SAMPLE-18', '2026-01-01', '2027-12-31'),
(21, 1, 'SC-SAMPLE-21', '2026-01-01', '2027-12-31'),
(24, 1, 'SC-SAMPLE-24', '2026-01-01', '2027-12-31');

-- BILL (IDs 1 to 27)
INSERT INTO BILL (PatientID, FacilityID, BillDate, TotalAmount, Status) VALUES
(1, 1, DATEADD(DAY,-61,@d), 45000.00, 'Paid'),
(4, 1, DATEADD(DAY,-30,@d), 90000.00, 'Partially Paid'),
(7, 2, DATEADD(DAY,-40,@d), 15000.00, 'Unpaid'),
(8, 1, DATEADD(DAY,-2,@d), 6000.00, 'Paid'),
(2, 2, DATEADD(DAY,-12,@d), 8000.00, 'Paid'),
(9, 1, DATEADD(DAY,-3,@d), 5000.00, 'Paid'),
(10, 2, DATEADD(DAY,-8,@d), 12000.00, 'Paid'),
(11, 3, DATEADD(DAY,-4,@d), 25000.00, 'Unpaid'),
(12, 1, DATEADD(DAY,-18,@d), 8000.00, 'Partially Paid'),
(13, 2, DATEADD(DAY,-23,@d), 40000.00, 'Paid'),
(14, 3, DATEADD(DAY,-28,@d), 3500.00, 'Paid'),
(15, 1, DATEADD(DAY,-8,@d), 5000.00, 'Unpaid'),
(16, 2, DATEADD(DAY,-38,@d), 12000.00, 'Partially Paid'),
(17, 3, DATEADD(DAY,-43,@d), 25000.00, 'Paid'),
(18, 1, DATEADD(DAY,-48,@d), 8000.00, 'Paid'),
(19, 2, DATEADD(DAY,-12,@d), 40000.00, 'Unpaid'),
(20, 3, DATEADD(DAY,-58,@d), 3500.00, 'Partially Paid'),
(21, 1, DATEADD(DAY,-63,@d), 5000.00, 'Paid'),
(22, 2, DATEADD(DAY,-68,@d), 12000.00, 'Paid'),
(23, 3, DATEADD(DAY,-16,@d), 25000.00, 'Unpaid'),
(24, 1, DATEADD(DAY,-78,@d), 8000.00, 'Partially Paid'),
(25, 2, DATEADD(DAY,-83,@d), 40000.00, 'Paid'),
(26, 3, DATEADD(DAY,-88,@d), 3500.00, 'Paid'),
(31, 6, DATEADD(DAY,-5,@d), 85000.00, 'Unpaid'),
(32, 8, DATEADD(DAY,-5,@d), 18000.00, 'Paid'),
(34, 6, DATEADD(DAY,-5,@d), 22000.00, 'Paid'),
(38, 7, DATEADD(DAY,-5,@d), 7000.00, 'Paid');

-- BILL_ITEM
INSERT INTO BILL_ITEM (BillID, BillItemNo, ItemType, Description, Quantity, UnitPrice, Amount) VALUES
(1, 1, 'Service', 'Hospital charges', 1, 45000.00, 45000.00),
(2, 1, 'Service', 'Hospital charges', 1, 90000.00, 90000.00),
(3, 1, 'Service', 'Hospital charges', 1, 15000.00, 15000.00),
(4, 1, 'Service', 'Hospital charges', 1, 6000.00, 6000.00),
(5, 1, 'Service', 'Hospital charges', 1, 8000.00, 8000.00),
(6, 1, 'Service', 'Hospital charges', 1, 5000.00, 5000.00),
(7, 1, 'Service', 'Hospital charges', 1, 12000.00, 12000.00),
(8, 1, 'Service', 'Hospital charges', 1, 25000.00, 25000.00),
(9, 1, 'Service', 'Hospital charges', 1, 8000.00, 8000.00),
(10, 1, 'Service', 'Hospital charges', 1, 40000.00, 40000.00),
(11, 1, 'Service', 'Hospital charges', 1, 3500.00, 3500.00),
(12, 1, 'Service', 'Hospital charges', 1, 5000.00, 5000.00),
(13, 1, 'Service', 'Hospital charges', 1, 12000.00, 12000.00),
(14, 1, 'Service', 'Hospital charges', 1, 25000.00, 25000.00),
(15, 1, 'Service', 'Hospital charges', 1, 8000.00, 8000.00),
(16, 1, 'Service', 'Hospital charges', 1, 40000.00, 40000.00),
(17, 1, 'Service', 'Hospital charges', 1, 3500.00, 3500.00),
(18, 1, 'Service', 'Hospital charges', 1, 5000.00, 5000.00),
(19, 1, 'Service', 'Hospital charges', 1, 12000.00, 12000.00),
(20, 1, 'Service', 'Hospital charges', 1, 25000.00, 25000.00),
(21, 1, 'Service', 'Hospital charges', 1, 8000.00, 8000.00),
(22, 1, 'Service', 'Hospital charges', 1, 40000.00, 40000.00),
(23, 1, 'Service', 'Hospital charges', 1, 3500.00, 3500.00),
(24, 1, 'Service', 'Hospital charges', 1, 85000.00, 85000.00),
(25, 1, 'Service', 'Hospital charges', 1, 18000.00, 18000.00),
(26, 1, 'Service', 'Hospital charges', 1, 22000.00, 22000.00),
(27, 1, 'Service', 'Hospital charges', 1, 7000.00, 7000.00);

-- PAYMENT (IDs 1 to 21)
INSERT INTO PAYMENT (BillID, PaymentDate, Amount, Method, SchemeID) VALUES
(1, DATEADD(DAY,-61,@d), 45000.00, 'Insurance', 1),
(2, DATEADD(DAY,-30,@d), 30000.00, 'Cash', NULL),
(4, DATEADD(DAY,-2,@d), 6000.00, 'Card', NULL),
(5, DATEADD(DAY,-12,@d), 8000.00, 'Online', NULL),
(6, DATEADD(DAY,-3,@d), 5000.00, 'Insurance', 1),
(7, DATEADD(DAY,-8,@d), 12000.00, 'Card', NULL),
(9, DATEADD(DAY,-18,@d), 4000.00, 'Insurance', 1),
(10, DATEADD(DAY,-23,@d), 40000.00, 'Cash', NULL),
(11, DATEADD(DAY,-28,@d), 3500.00, 'Card', NULL),
(13, DATEADD(DAY,-38,@d), 6000.00, 'Online', NULL),
(14, DATEADD(DAY,-43,@d), 25000.00, 'Cash', NULL),
(15, DATEADD(DAY,-48,@d), 8000.00, 'Insurance', 1),
(17, DATEADD(DAY,-58,@d), 1750.00, 'Online', NULL),
(18, DATEADD(DAY,-63,@d), 5000.00, 'Insurance', 1),
(19, DATEADD(DAY,-68,@d), 12000.00, 'Card', NULL),
(21, DATEADD(DAY,-78,@d), 4000.00, 'Insurance', 1),
(22, DATEADD(DAY,-83,@d), 40000.00, 'Cash', NULL),
(23, DATEADD(DAY,-88,@d), 3500.00, 'Card', NULL),
(25, DATEADD(DAY,-4,@d), 18000.00, 'Cash', NULL),
(26, DATEADD(DAY,-4,@d), 22000.00, 'Cash', NULL),
(27, DATEADD(DAY,-4,@d), 7000.00, 'Cash', NULL);

/* ==================== 6. EMERGENCY SERVICES ==================== */

-- EMERGENCY_CASE (IDs 1 to 8)
INSERT INTO EMERGENCY_CASE (PatientID, FacilityID, ArrivalTime, TriageLevel, Outcome) VALUES
(5, 2, DATEADD(HOUR,-70,@t), 1, 'Admitted'),
(3, 3, DATEADD(HOUR,-45,@t), 3, 'Discharged'),
(7, 1, DATEADD(HOUR,-20,@t), 2, 'Admitted'),
(17, 2, DATEADD(HOUR,-100,@t), 2, 'Admitted'),
(18, 2, DATEADD(HOUR,-52,@t), 4, 'Discharged'),
(19, 1, DATEADD(HOUR,-30,@t), 1, 'Admitted'),
(20, 3, DATEADD(HOUR,-8,@t), 3, 'Discharged'),
(37, 9, DATEADD(HOUR,-26,@t), 1, 'Admitted');

-- MLC (IDs 1 to 1)
INSERT INTO MLC (EmergencyID, MLCNo, CaseType, PoliceStation, ReportedToPoliceAt, ExaminingDoctorID, InjuryDescription) VALUES
(1, 'MLC-SAMPLE-001', 'Road Accident', 'City Police Station Kasur', DATEADD(HOUR,-69,@t), 3, 'Head injury after motorcycle collision');

-- AMBULANCE_1122 (IDs 1 to 8)
INSERT INTO AMBULANCE_1122 (FacilityID, EmergencyID, VehicleNo, DispatchTime, ResponseTime, Status) VALUES
(2, 1, 'DEMO-101', DATEADD(MINUTE,-4240,@t), DATEADD(MINUTE,-4218,@t), 'Available'),
(3, 2, 'DEMO-102', DATEADD(MINUTE,-2730,@t), DATEADD(MINUTE,-2721,@t), 'Available'),
(1, 3, 'DEMO-103', DATEADD(MINUTE,-1225,@t), DATEADD(MINUTE,-1214,@t), 'Available'),
(2, 4, 'DEMO-104', DATEADD(HOUR,-100,@t), DATEADD(MINUTE,-5981,@t), 'Available'),
(2, 5, 'DEMO-105', DATEADD(HOUR,-52,@t), DATEADD(MINUTE,-3106,@t), 'Available'),
(1, 6, 'DEMO-106', DATEADD(HOUR,-30,@t), DATEADD(MINUTE,-1792,@t), 'Available'),
(3, 7, 'DEMO-107', DATEADD(HOUR,-8,@t), DATEADD(MINUTE,-468,@t), 'Available'),
(9, 8, 'DEMO-201', DATEADD(MINUTE,-1584,@t), DATEADD(MINUTE,-1566,@t), 'Available');

/* ==================== 7. INVENTORY AND EXPENSES ==================== */

-- INVENTORY_ITEM (IDs 1 to 4)
INSERT INTO INVENTORY_ITEM (FacilityID, Name, Category, Unit, ReorderLevel) VALUES
(1, 'Surgical gloves', 'Consumable', 'Box', 100),
(1, 'IV cannula 20G', 'Consumable', 'Piece', 500),
(2, 'Dengue NS1 test kit', 'Diagnostics', 'Kit', 200),
(4, 'Dialyser', 'Renal', 'Piece', 50);

-- STOCK_MOVEMENT (IDs 1 to 6)
INSERT INTO STOCK_MOVEMENT (ItemID, MovementType, Quantity, MovementDate, Reference) VALUES
(1, 'Receipt', 400, DATEADD(DAY,-20,@d), 'GRN-101'),
(1, 'Issue', 320, DATEADD(DAY,-3,@d), 'Surgical Unit I'),
(2, 'Receipt', 2000, DATEADD(DAY,-15,@d), 'GRN-102'),
(3, 'Receipt', 300, DATEADD(DAY,-14,@d), 'GRN-103'),
(3, 'Issue', 180, DATEADD(DAY,-2,@d), 'Emergency'),
(4, 'Receipt', 60, DATEADD(DAY,-10,@d), 'GRN-104');

-- EXPENSE (IDs 1 to 9)
INSERT INTO EXPENSE (FacilityID, Category, Amount, ExpenseDate) VALUES
(1, 'Utilities', 20000.00, DATEADD(DAY,-61,@d)),
(1, 'Supplies', 42000.00, DATEADD(DAY,-30,@d)),
(1, 'Utilities', 5000.00, @d),
(2, 'Supplies', 12000.00, DATEADD(DAY,-30,@d)),
(1, 'Salaries', 30000.00, DATEADD(DAY,-35,@d)),
(2, 'Utilities', 7000.00, DATEADD(DAY,-8,@d)),
(3, 'Supplies', 9000.00, DATEADD(DAY,-50,@d)),
(3, 'Utilities', 4000.00, DATEADD(DAY,-20,@d)),
(2, 'Maintenance', 6000.00, DATEADD(DAY,-65,@d));

/* ==================== 8. SECURITY AND DATA SHARING ==================== */

-- USER_ACCOUNT (IDs 1 to 2)
INSERT INTO USER_ACCOUNT (StaffID, FacilityID, Username, PasswordHash, AssignedRole) VALUES
(1, 1, 'ayesha', 'demo-hash', 'Doctor'),
(5, 1, 'imran', 'demo-hash', 'Admin');

-- ACCESS_AUDIT_LOG (IDs 1 to 17)
INSERT INTO ACCESS_AUDIT_LOG (UserID, PatientID, Action, TableName, AccessTime) VALUES
(1, 7, 'VIEW', 'PATIENT', DATEADD(HOUR,10,@t)),
(1, 8, 'VIEW', 'DIAGNOSIS', DATEADD(HOUR,11,@t)),
(2, 1, 'VIEW', 'PATIENT', DATEADD(HOUR,-22,@t)),
(2, 2, 'VIEW', 'PATIENT', DATEADD(MINUTE,-1315,@t)),
(2, 3, 'EXPORT', 'PATIENT', DATEADD(MINUTE,-1310,@t)),
(2, 4, 'EXPORT', 'DIAGNOSIS', DATEADD(MINUTE,-1305,@t)),
(2, 5, 'VIEW', 'PATIENT', DATEADD(MINUTE,-1300,@t)),
(1, 9, 'VIEW', 'PATIENT', DATEADD(HOUR,-14,@t)),
(1, 10, 'VIEW', 'PATIENT', DATEADD(HOUR,-13,@t)),
(1, 11, 'VIEW', 'PATIENT', DATEADD(HOUR,-38,@t)),
(1, 12, 'VIEW', 'PATIENT', DATEADD(HOUR,-37,@t)),
(1, 13, 'VIEW', 'PATIENT', DATEADD(HOUR,-62,@t)),
(1, 14, 'VIEW', 'PATIENT', DATEADD(HOUR,-61,@t)),
(1, 15, 'VIEW', 'PATIENT', DATEADD(HOUR,-86,@t)),
(1, 16, 'VIEW', 'PATIENT', DATEADD(HOUR,-85,@t)),
(1, 17, 'VIEW', 'PATIENT', DATEADD(HOUR,-110,@t)),
(1, 18, 'VIEW', 'PATIENT', DATEADD(HOUR,-109,@t));

-- DATA_SHARING_RULE (IDs 1 to 3)
INSERT INTO DATA_SHARING_RULE (SourceFacilityID, TargetFacilityID, DataScope, ConsentRequired) VALUES
(2, 1, 'Referral summary and lab results', 1),
(3, 1, 'Referral summary', 1),
(1, 4, 'Imaging reports', 1);

COMMIT;
PRINT 'Sample data inserted.';
GO

/* ==================== VIEWS ==================== */
CREATE OR ALTER VIEW ReceptionView AS
SELECT PatientID, Name, Gender, BloodGroup FROM PATIENT;
GO
CREATE OR ALTER VIEW DoctorWorkload AS
SELECT s.Name AS Doctor, COUNT(a.ApptID) AS Appointments,
       COALESCE(SUM(a.Amount), 0) AS Fees
FROM STAFF s
LEFT JOIN APPOINTMENT a ON a.DoctorID = s.StaffID
WHERE s.Role = 'Doctor'
GROUP BY s.Name;
GO
GO