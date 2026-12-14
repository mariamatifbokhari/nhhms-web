
-- 1. CREATE DATABASE
USE master;
GO

IF EXISTS (SELECT * FROM sys.databases WHERE name = 'NHHMS_DB')
BEGIN
    ALTER DATABASE NHHMS_DB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE NHHMS_DB;
END
GO

CREATE DATABASE NHHMS_DB;
GO

USE NHHMS_DB;
GO
-- ---------- 2.1 FACILITY & INFRASTRUCTURE ----------
CREATE TABLE FACILITY (
    FacilityID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(100) NOT NULL,
    Category NVARCHAR(50) NOT NULL,
    Ownership NVARCHAR(20) CHECK (Ownership IN ('Public', 'Private')),
    Address NVARCHAR(200),
    District NVARCHAR(50),
    Tehsil NVARCHAR(50),
    Capacity INT,
    IsTeaching BIT DEFAULT 0,
    Has1122 BIT DEFAULT 0,
    IsAccessible BIT DEFAULT 1,
    HasPharmacy BIT DEFAULT 0,
    HasLaboratory BIT DEFAULT 0,
    HasRadiology BIT DEFAULT 0,
    HasParking BIT DEFAULT 0,
    Latitude DECIMAL(9,6),
    Longitude DECIMAL(9,6)
);
GO

CREATE TABLE TEACHING_HOSPITAL (
    FacilityID INT PRIMARY KEY,
    Affiliation NVARCHAR(100),
    PMDCCollegeCode NVARCHAR(20),
    TeachingPrograms NVARCHAR(255),
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID) ON DELETE CASCADE
);
GO

CREATE TABLE CLINIC (
    FacilityID INT PRIMARY KEY,
    ServicesOffered NVARCHAR(255),
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID) ON DELETE CASCADE
);
GO

CREATE TABLE DEPARTMENT (
    DeptID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(100) NOT NULL,
    FacilityID INT,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID) ON DELETE CASCADE
);
GO

CREATE TABLE WARD (
    WardID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(50) NOT NULL,
    FacilityID INT,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID) ON DELETE CASCADE
);
GO

CREATE TABLE BED (
    WardID INT,
    BedNo NVARCHAR(10),
    BedType NVARCHAR(50),
    Status NVARCHAR(20) CHECK (Status IN ('Available', 'Occupied', 'Maintenance')),
    PRIMARY KEY (WardID, BedNo),
    FOREIGN KEY (WardID) REFERENCES WARD(WardID) ON DELETE CASCADE
);
GO

CREATE TABLE OPERATION_THEATRE (
    OTID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(50) NOT NULL,
    FacilityID INT,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID) ON DELETE CASCADE
);
GO

-- ---------- 2.2 STAFF & HR (EER hierarchy) ----------
CREATE TABLE STAFF (
    StaffID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(100) NOT NULL,
    Role NVARCHAR(50) NOT NULL CHECK (Role IN ('Doctor', 'Nurse', 'Technician', 'Pharmacist', 'Admin')),
    Phone NVARCHAR(20),
    Email NVARCHAR(100),
    FacilityID INT,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID) ON DELETE SET NULL
);
GO

CREATE TABLE DOCTOR (
    StaffID INT PRIMARY KEY,
    Specialization NVARCHAR(100),
    ConsultantGrade NVARCHAR(50) CHECK (ConsultantGrade IN ('House Officer', 'Registrar', 'Senior Registrar', 'Consultant')),
    PMDC_LicenseNo NVARCHAR(50) UNIQUE NOT NULL,
    LicenseExpiry DATE,
    LicenseStatus NVARCHAR(20) CHECK (LicenseStatus IN ('Active', 'Expired', 'Suspended')),
    FOREIGN KEY (StaffID) REFERENCES STAFF(StaffID) ON DELETE CASCADE
);
GO

CREATE TABLE NURSE (
    StaffID INT PRIMARY KEY,
    NursingCouncil_LicenseNo NVARCHAR(50) UNIQUE NOT NULL,
    LicenseExpiry DATE,
    LicenseStatus NVARCHAR(20) CHECK (LicenseStatus IN ('Active', 'Expired', 'Suspended')),
    Grade NVARCHAR(20),
    FOREIGN KEY (StaffID) REFERENCES STAFF(StaffID) ON DELETE CASCADE
);
GO

CREATE TABLE TECHNICIAN (
    StaffID INT PRIMARY KEY,
    SkillArea NVARCHAR(100),
    Certification NVARCHAR(100),
    FOREIGN KEY (StaffID) REFERENCES STAFF(StaffID) ON DELETE CASCADE
);
GO

CREATE TABLE PHARMACIST (
    StaffID INT PRIMARY KEY,
    PCP_RegistrationNo NVARCHAR(50) UNIQUE NOT NULL,
    LicenseExpiry DATE NOT NULL,
    LicenseStatus NVARCHAR(20) CHECK (LicenseStatus IN ('Active', 'Expired', 'Suspended')),
    FOREIGN KEY (StaffID) REFERENCES STAFF(StaffID) ON DELETE CASCADE
);
GO

CREATE TABLE ADMIN_STAFF (
    StaffID INT PRIMARY KEY,
    Designation NVARCHAR(100) NOT NULL,
    Department NVARCHAR(100),
    FOREIGN KEY (StaffID) REFERENCES STAFF(StaffID) ON DELETE CASCADE
);
GO

--a doctor can work in several departments
CREATE TABLE DOCTOR_DEPARTMENT (
    DoctorID INT,
    DeptID INT,
    IsPrimary BIT NOT NULL DEFAULT 0,
    StartDate DATE NOT NULL,
    PRIMARY KEY (DoctorID, DeptID),
    FOREIGN KEY (DoctorID) REFERENCES DOCTOR(StaffID) ON DELETE CASCADE,
    FOREIGN KEY (DeptID) REFERENCES DEPARTMENT(DeptID)
);
GO

-- Each doctor can have at most one primary department
CREATE UNIQUE INDEX UX_DoctorDept_Primary
    ON DOCTOR_DEPARTMENT(DoctorID) WHERE IsPrimary = 1;
GO

CREATE TABLE STAFF_SHIFT (
    ShiftID INT PRIMARY KEY IDENTITY(1,1),
    StaffID INT,
    WardID INT,
    ShiftDate DATE NOT NULL,
    ShiftType NVARCHAR(20) CHECK (ShiftType IN ('Morning', 'Evening', 'Night')),
    CheckInTime DATETIME2 NULL,
    CheckOutTime DATETIME2 NULL,
    CONSTRAINT chk_shift_times CHECK (CheckOutTime IS NULL OR CheckOutTime > CheckInTime),
    FOREIGN KEY (StaffID) REFERENCES STAFF(StaffID) ON DELETE CASCADE,
    FOREIGN KEY (WardID) REFERENCES WARD(WardID)
);
GO

-- ---------- 2.3 PATIENT & CLINICAL ----------
CREATE TABLE PATIENT (
    PatientID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(100) NOT NULL,
    DOB DATE NOT NULL,
    Gender NVARCHAR(10) CHECK (Gender IN ('Male', 'Female', 'Other')),
    CNIC_Encrypted NVARCHAR(255) NULL,
    Phone_Encrypted NVARCHAR(255),
    Address NVARCHAR(200),
    BloodGroup NVARCHAR(5)
);
GO

-- Unique only when a CNIC exists (children have no CNIC)
CREATE UNIQUE INDEX UX_Patient_CNIC
    ON PATIENT(CNIC_Encrypted) WHERE CNIC_Encrypted IS NOT NULL;
GO

-- a patient gets an MRN at each facility
CREATE TABLE PATIENT_REGISTRATION (
    PatientID INT,
    FacilityID INT,
    MRN NVARCHAR(20) NOT NULL,
    RegistrationDate DATE NOT NULL,
    PRIMARY KEY (PatientID, FacilityID),
    CONSTRAINT UQ_Facility_MRN UNIQUE (FacilityID, MRN),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

CREATE TABLE APPOINTMENT (
    ApptID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    DoctorID INT,
    FacilityID INT,
    ApptDateTime DATETIME2 NOT NULL,
    Status NVARCHAR(20) CHECK (Status IN ('Booked', 'Completed', 'Cancelled', 'NoShow')),
    Amount DECIMAL(10,2) CHECK (Amount >= 0),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (DoctorID) REFERENCES DOCTOR(StaffID),
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

--ApptID links the visit to the appointment it came from (NULL = walk-in)
CREATE TABLE OPD_VISIT (
    VisitID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    DoctorID INT,
    ApptID INT NULL,
    VisitDate DATE NOT NULL,
    ConsultationFee DECIMAL(10,2) CHECK (ConsultationFee >= 0),
    Status NVARCHAR(20) CHECK (Status IN ('Completed', 'Cancelled', 'Pending')),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (DoctorID) REFERENCES DOCTOR(StaffID) ON DELETE NO ACTION,
    FOREIGN KEY (ApptID) REFERENCES APPOINTMENT(ApptID)
);
GO

-- One appointment can produce at most one visit
CREATE UNIQUE INDEX UX_OPDVisit_Appt
    ON OPD_VISIT(ApptID) WHERE ApptID IS NOT NULL;
GO

CREATE TABLE ADMISSION (
    AdmissionID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    FacilityID INT,
    WardID INT,
    BedNo NVARCHAR(10),
    AdmitDate DATE NOT NULL,
    DischargeDate DATE,
    Status NVARCHAR(20) CHECK (Status IN ('Active', 'Discharged', 'Transferred')),
    CONSTRAINT chk_discharge_date CHECK (DischargeDate IS NULL OR DischargeDate >= AdmitDate),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID),
    FOREIGN KEY (WardID, BedNo) REFERENCES BED(WardID, BedNo)
);
GO

CREATE TABLE SURGERY (
    SurgeryID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    DoctorID INT,
    OTID INT,
    ProcedureName NVARCHAR(100) NOT NULL,
    SurgeryDate DATE NOT NULL,
    StartTime TIME NOT NULL,
    EndTime TIME NOT NULL,
    Status NVARCHAR(20) CHECK (Status IN ('Scheduled', 'InProgress', 'Completed', 'Cancelled')),
    CONSTRAINT chk_surgery_time CHECK (EndTime > StartTime),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID),
    FOREIGN KEY (DoctorID) REFERENCES DOCTOR(StaffID),
    FOREIGN KEY (OTID) REFERENCES OPERATION_THEATRE(OTID)
);
GO

CREATE TABLE LABTEST (
    TestID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    DoctorID INT,
    TestName NVARCHAR(100) NOT NULL,
    TestDate DATE NOT NULL,
    Result NVARCHAR(255),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (DoctorID) REFERENCES DOCTOR(StaffID)
);
GO

-- NEW: inter-facility referral (e.g. DHQ -> Teaching Hospital)
CREATE TABLE REFERRAL (
    ReferralID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT NOT NULL,
    FromFacilityID INT NOT NULL,
    ToFacilityID INT NOT NULL,
    ReferringDoctorID INT NOT NULL,
    ReferralDate DATE NOT NULL,
    Reason NVARCHAR(255) NOT NULL,
    Urgency NVARCHAR(20) CHECK (Urgency IN ('Routine', 'Urgent', 'Emergency')),
    Status NVARCHAR(20) DEFAULT 'Pending' CHECK (Status IN ('Pending', 'Accepted', 'Rejected', 'Completed')),
    CONSTRAINT chk_referral_facilities CHECK (FromFacilityID <> ToFacilityID),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (FromFacilityID) REFERENCES FACILITY(FacilityID),
    FOREIGN KEY (ToFacilityID) REFERENCES FACILITY(FacilityID),
    FOREIGN KEY (ReferringDoctorID) REFERENCES DOCTOR(StaffID)
);
GO

-- ---------- 2.4 DIAGNOSIS & PHARMACY ----------
CREATE TABLE DIAGNOSIS (
    DiagnosisID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    DoctorID INT,
    DiagnosisDate DATE NOT NULL,
    ICD10Code NVARCHAR(10) NOT NULL,
    Description NVARCHAR(255),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (DoctorID) REFERENCES DOCTOR(StaffID)
);
GO

CREATE TABLE MEDICINE (
    MedicineID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(100) NOT NULL,
    Manufacturer NVARCHAR(100),
    Form NVARCHAR(50),
    Strength NVARCHAR(50),
    UnitPrice DECIMAL(10,2) CHECK (UnitPrice >= 0)
);
GO

-- each delivery of a medicine is a batch with its own expiry
CREATE TABLE MEDICINE_BATCH (
    BatchID INT PRIMARY KEY IDENTITY(1,1),
    MedicineID INT NOT NULL,
    FacilityID INT NOT NULL,
    BatchNo NVARCHAR(30) NOT NULL,
    ManufactureDate DATE NOT NULL,
    ExpiryDate DATE NOT NULL,
    QuantityInStock INT NOT NULL CHECK (QuantityInStock >= 0),
    CONSTRAINT UQ_Medicine_Batch UNIQUE (MedicineID, BatchNo),
    CONSTRAINT chk_batch_dates CHECK (ExpiryDate > ManufactureDate),
    FOREIGN KEY (MedicineID) REFERENCES MEDICINE(MedicineID) ON DELETE CASCADE,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

CREATE TABLE PRESCRIPTION (
    DiagnosisID INT,
    PrescNo INT,
    MedicineID INT,
    Dosage NVARCHAR(50),
    Duration NVARCHAR(50),
    PRIMARY KEY (DiagnosisID, PrescNo),
    FOREIGN KEY (DiagnosisID) REFERENCES DIAGNOSIS(DiagnosisID) ON DELETE CASCADE,
    FOREIGN KEY (MedicineID) REFERENCES MEDICINE(MedicineID)
);
GO

-- ---------- 2.5 FINANCE & BILLING ----------
CREATE TABLE BILL (
    BillID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    FacilityID INT,
    BillDate DATE NOT NULL,
    TotalAmount DECIMAL(10,2) CHECK (TotalAmount >= 0),
    Status NVARCHAR(20) CHECK (Status IN ('Paid', 'Unpaid', 'Partially Paid')),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

CREATE TABLE BILL_ITEM (
    BillID INT,
    BillItemNo INT,
    ItemType NVARCHAR(50),
    Description NVARCHAR(255),
    Quantity INT CHECK (Quantity > 0),
    UnitPrice DECIMAL(10,2) CHECK (UnitPrice >= 0),
    Amount DECIMAL(10,2) CHECK (Amount >= 0),
    PRIMARY KEY (BillID, BillItemNo),
    FOREIGN KEY (BillID) REFERENCES BILL(BillID) ON DELETE CASCADE
);
GO

--insurance schemes (e.g. Sehat Sahulat Card)
CREATE TABLE INSURANCE_SCHEME (
    SchemeID INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(100) NOT NULL UNIQUE,
    Provider NVARCHAR(100) NOT NULL,
    SchemeType NVARCHAR(20) CHECK (SchemeType IN ('Government', 'Private', 'Employer')),
    CoverageLimit DECIMAL(12,2) CHECK (CoverageLimit >= 0),
    CoveragePercent DECIMAL(5,2) CHECK (CoveragePercent BETWEEN 0 AND 100)
);
GO

-- which patient is enrolled in which scheme (M:N)
CREATE TABLE PATIENT_INSURANCE (
    PatientID INT,
    SchemeID INT,
    PolicyNo NVARCHAR(50) NOT NULL,
    ValidFrom DATE NOT NULL,
    ValidTo DATE NOT NULL,
    PRIMARY KEY (PatientID, SchemeID),
    CONSTRAINT chk_policy_dates CHECK (ValidTo > ValidFrom),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE CASCADE,
    FOREIGN KEY (SchemeID) REFERENCES INSURANCE_SCHEME(SchemeID)
);
GO

-- SchemeID required when Method = 'Insurance', NULL otherwise
CREATE TABLE PAYMENT (
    PaymentID INT PRIMARY KEY IDENTITY(1,1),
    BillID INT,
    PaymentDate DATE NOT NULL,
    Amount DECIMAL(10,2) CHECK (Amount > 0),
    Method NVARCHAR(50) CHECK (Method IN ('Cash', 'Card', 'Insurance', 'Online')),
    SchemeID INT NULL,
    CONSTRAINT chk_payment_scheme CHECK (
        (Method = 'Insurance' AND SchemeID IS NOT NULL) OR
        (Method <> 'Insurance' AND SchemeID IS NULL)
    ),
    FOREIGN KEY (BillID) REFERENCES BILL(BillID) ON DELETE CASCADE,
    FOREIGN KEY (SchemeID) REFERENCES INSURANCE_SCHEME(SchemeID)
);
GO

-- ---------- 2.6 EMERGENCY SERVICES ----------
CREATE TABLE EMERGENCY_CASE (
    EmergencyID INT PRIMARY KEY IDENTITY(1,1),
    PatientID INT,
    FacilityID INT,
    ArrivalTime DATETIME2 NOT NULL,
    TriageLevel INT CHECK (TriageLevel BETWEEN 1 AND 5),
    Outcome NVARCHAR(100),
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID),
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

-- Medico-Legal Case - an emergency that must be reported to police
CREATE TABLE MLC (
    MLCID INT PRIMARY KEY IDENTITY(1,1),
    EmergencyID INT NOT NULL UNIQUE,          -- 1:1 with EMERGENCY_CASE
    MLCNo NVARCHAR(30) NOT NULL UNIQUE,
    CaseType NVARCHAR(30) CHECK (CaseType IN ('Road Accident', 'Assault', 'Firearm', 'Burn', 'Poisoning', 'Other')),
    PoliceStation NVARCHAR(100) NOT NULL,
    FIRNo NVARCHAR(30) NULL,                  -- may be filed later
    ReportedToPoliceAt DATETIME2 NOT NULL,
    ExaminingDoctorID INT NOT NULL,
    InjuryDescription NVARCHAR(255),
    FOREIGN KEY (EmergencyID) REFERENCES EMERGENCY_CASE(EmergencyID) ON DELETE CASCADE,
    FOREIGN KEY (ExaminingDoctorID) REFERENCES DOCTOR(StaffID)
);
GO

CREATE TABLE AMBULANCE_1122 (
    AmbulanceID INT PRIMARY KEY IDENTITY(1,1),
    FacilityID INT,
    EmergencyID INT,
    VehicleNo NVARCHAR(20) UNIQUE NOT NULL,
    DispatchTime DATETIME2,
    ResponseTime DATETIME2,
    Status NVARCHAR(20) CHECK (Status IN ('Available', 'Dispatched', 'Maintenance')),
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID),
    FOREIGN KEY (EmergencyID) REFERENCES EMERGENCY_CASE(EmergencyID)
);
GO

-- ---------- 2.7 INVENTORY & EXPENSES ----------
CREATE TABLE INVENTORY_ITEM (
    ItemID INT PRIMARY KEY IDENTITY(1,1),
    FacilityID INT,
    Name NVARCHAR(100) NOT NULL,
    Category NVARCHAR(50),
    Unit NVARCHAR(20),
    ReorderLevel INT CHECK (ReorderLevel >= 0),
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

CREATE TABLE STOCK_MOVEMENT (
    MovementID INT PRIMARY KEY IDENTITY(1,1),
    ItemID INT,
    MovementType NVARCHAR(20) CHECK (MovementType IN ('Receipt', 'Issue', 'Adjustment')),
    Quantity INT NOT NULL,
    MovementDate DATE NOT NULL,
    Reference NVARCHAR(100),
    FOREIGN KEY (ItemID) REFERENCES INVENTORY_ITEM(ItemID) ON DELETE CASCADE
);
GO

CREATE TABLE EXPENSE (
    ExpenseID INT PRIMARY KEY IDENTITY(1,1),
    FacilityID INT,
    Category NVARCHAR(50),
    Amount DECIMAL(10,2) CHECK (Amount >= 0),
    ExpenseDate DATE NOT NULL,
    Description NVARCHAR(255),
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

-- ---------- 2.8 SECURITY & ACCESS ----------
CREATE TABLE USER_ACCOUNT (
    UserID INT PRIMARY KEY IDENTITY(1,1),
    StaffID INT,
    FacilityID INT,
    Username NVARCHAR(50) UNIQUE NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    AssignedRole NVARCHAR(50) CHECK (AssignedRole IN ('Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist', 'Auditor')),
    FOREIGN KEY (StaffID) REFERENCES STAFF(StaffID) ON DELETE CASCADE,
    FOREIGN KEY (FacilityID) REFERENCES FACILITY(FacilityID)
);
GO

-- NEW: audit trail. SET NULL keeps the log row even if the user/patient is deleted.
CREATE TABLE ACCESS_AUDIT_LOG (
    LogID BIGINT PRIMARY KEY IDENTITY(1,1),
    UserID INT NULL,
    PatientID INT NULL,
    Action NVARCHAR(20) NOT NULL CHECK (Action IN ('VIEW', 'INSERT', 'UPDATE', 'DELETE', 'EXPORT', 'LOGIN')),
    TableName NVARCHAR(50) NOT NULL,
    AccessTime DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    IPAddress NVARCHAR(45),
    Details NVARCHAR(255),
    FOREIGN KEY (UserID) REFERENCES USER_ACCOUNT(UserID) ON DELETE SET NULL,
    FOREIGN KEY (PatientID) REFERENCES PATIENT(PatientID) ON DELETE SET NULL
);
GO

CREATE TABLE DATA_SHARING_RULE (
    RuleID INT PRIMARY KEY IDENTITY(1,1),
    SourceFacilityID INT,
    TargetFacilityID INT,
    DataScope NVARCHAR(100),
    ConsentRequired BIT DEFAULT 1,
    HIPAA_Ref NVARCHAR(50),
    FOREIGN KEY (SourceFacilityID) REFERENCES FACILITY(FacilityID),
    FOREIGN KEY (TargetFacilityID) REFERENCES FACILITY(FacilityID)
);
GO





