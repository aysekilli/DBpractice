(function (root) {
  'use strict';

  const PRACTICE_EXERCISES = [
    {
      id: 'ex1',
      table: 'Student',
      title: {
        tr: '1. Geçişli Bağımlılık (3NF)',
        en: '1. Transitive Dependency (3NF)'
      },
      prompt: {
        tr: 'Her öğrencinin tek bir StudentID değeri vardır ve tek bir bölüme kayıtlıdır. Her bölümün tek bir DeptCode, DeptName ve DeptBuilding değeri vardır.',
        en: 'Each student has one unique StudentID and belongs to one department. Each department has one DeptCode, DeptName, and DeptBuilding.'
      },
      columns: ['StudentID', 'StudentName', 'DeptCode', 'DeptName', 'DeptBuilding'],
      rows: [
        ['101', 'Elif Kaya', 'CS', 'Computer Eng.', 'Block A'],
        ['102', 'Mert Demir', 'CS', 'Computer Eng.', 'Block A'],
        ['103', 'Zeynep Ak', 'EE', 'Electrical Eng.', 'Block B']
      ],
      pks: ['StudentID'],
      norm: '3NF',
      offenders: ['DeptName', 'DeptBuilding'],
      cardinality: 'M:1',
      fds: [
        'StudentID -> StudentName, DeptCode',
        'DeptCode -> DeptName, DeptBuilding'
      ],
      explanation: {
        tr: 'PK tek sütun (StudentID) olduğu için 2NF zaten sağlanır. Ancak DeptName ve DeptBuilding, anahtar olmayan DeptCode sütununa bağlıdır: StudentID -> DeptCode -> {DeptName, DeptBuilding}. Bu 3NF ihlalidir.',
        en: 'Because the PK is a single column (StudentID), 2NF already holds. However, DeptName and DeptBuilding depend on non-key DeptCode: StudentID -> DeptCode -> {DeptName, DeptBuilding}. That violates 3NF.'
      },
      decomposed: [
        {
          name: 'Department',
          cols: ['DeptCode [PK]', 'DeptName', 'DeptBuilding']
        },
        {
          name: 'Student',
          cols: ['StudentID [PK]', 'StudentName', 'DeptCode [FK]']
        }
      ],
      miniRelations: [
        { from: 'Department', to: 'Student', label: '1 : N' }
      ]
    },
    {
      id: 'ex2',
      table: 'OrderItem',
      title: {
        tr: '2. Bileşik Anahtar (2NF + 3NF)',
        en: '2. Composite Key (2NF + 3NF)'
      },
      prompt: {
        tr: 'Bir sipariş (OrderID) tek bir müşteriye aittir ve birden çok ürün içerebilir. Bir ürün (ProductID) birden çok siparişte yer alabilir. Quantity bu siparişteki ürün adedidir.',
        en: 'An order (OrderID) belongs to one customer and can include many products. A product (ProductID) can appear in many orders. Quantity is the amount for that order line.'
      },
      columns: ['OrderID', 'ProductID', 'OrderDate', 'CustomerID', 'CustomerName', 'ProductName', 'UnitPrice', 'Quantity'],
      rows: [
        ['5001', 'P10', '2026-12-01', 'C01', 'Can Yilmaz', 'Keyboard', '850', '1'],
        ['5001', 'P12', '2026-12-01', 'C01', 'Can Yilmaz', 'Mouse', '400', '2'],
        ['5002', 'P10', '2026-12-02', 'C02', 'Selin Oz', 'Keyboard', '850', '1']
      ],
      pks: ['OrderID', 'ProductID'],
      norm: '2NF',
      offenders: ['OrderDate', 'CustomerID', 'CustomerName', 'ProductName', 'UnitPrice'],
      cardinality: 'M:N',
      fds: [
        '(OrderID, ProductID) -> Quantity',
        'OrderID -> OrderDate, CustomerID',
        'CustomerID -> CustomerName',
        'ProductID -> ProductName, UnitPrice'
      ],
      explanation: {
        tr: 'İlk ihlal edilen normal form 2NFtir: OrderDate ve CustomerID sadece OrderIDye, ProductName ve UnitPrice sadece ProductIDye bağlıdır (kısmi bağımlılık). Ayrıca CustomerID -> CustomerName bir 3NF geçişli bağımlılığıdır.',
        en: 'The lowest violated normal form is 2NF: OrderDate and CustomerID depend only on OrderID, while ProductName and UnitPrice depend only on ProductID (partial dependencies). CustomerID -> CustomerName is also a 3NF transitive dependency.'
      },
      decomposed: [
        {
          name: 'Customer',
          cols: ['CustomerID [PK]', 'CustomerName']
        },
        {
          name: 'Orders',
          cols: ['OrderID [PK]', 'OrderDate', 'CustomerID [FK]']
        },
        {
          name: 'Product',
          cols: ['ProductID [PK]', 'ProductName', 'UnitPrice']
        },
        {
          name: 'OrderItem',
          cols: ['OrderID [PK, FK]', 'ProductID [PK, FK]', 'Quantity']
        }
      ],
      miniRelations: [
        { from: 'Customer', to: 'Orders', label: '1 : N' },
        { from: 'Orders', to: 'OrderItem', label: '1 : N' },
        { from: 'Product', to: 'OrderItem', label: '1 : N' }
      ]
    },
    {
      id: 'ex3',
      table: 'PatientVisit',
      title: {
        tr: '3. Atomik Olmayan Hücre (1NF)',
        en: '3. Non-Atomic Cell (1NF)'
      },
      prompt: {
        tr: 'Bir hastane ziyaretinde birden fazla semptom virgülle ayrılmış şekilde tek hücrede tutulmaktadır. Her ziyaret bir hasta ve bir doktor içerir.',
        en: 'A hospital visit stores multiple symptoms as a comma-separated list in one cell. Each visit references one patient and one doctor.'
      },
      columns: ['VisitID', 'PatientID', 'PatientName', 'DoctorID', 'DoctorName', 'Specialty', 'SymptomsList'],
      rows: [
        ['V01', 'PT1', 'Deniz Aydin', 'D09', 'Dr. Arda', 'Cardiology', 'Fever, Cough'],
        ['V02', 'PT1', 'Deniz Aydin', 'D11', 'Dr. Ece', 'Neurology', 'Headache'],
        ['V03', 'PT2', 'Ege Sahin', 'D09', 'Dr. Arda', 'Cardiology', 'Dizziness, Fatigue']
      ],
      pks: ['VisitID'],
      norm: '1NF',
      offenders: ['SymptomsList'],
      cardinality: 'M:N',
      fds: [
        'VisitID -> PatientID, DoctorID',
        'PatientID -> PatientName',
        'DoctorID -> DoctorName, Specialty',
        'SymptomsList is multi-valued (violates 1NF)'
      ],
      explanation: {
        tr: 'En temel ihlal 1NFtir: SymptomsList hücresi atomik değildir ("Fever, Cough"). Semptomlar ayrı bir Symptom tablosuna ve Visit_Symptom ara tablosuna (M:N) taşınmalı; ardından Patient ve Doctor 3NF için ayrılmalıdır.',
        en: 'The root violation is 1NF: SymptomsList is not atomic ("Fever, Cough"). Symptoms belong in a separate Symptom table plus a Visit_Symptom junction table (M:N), and then Patient and Doctor split out for 3NF.'
      },
      decomposed: [
        {
          name: 'Patient',
          cols: ['PatientID [PK]', 'PatientName']
        },
        {
          name: 'Doctor',
          cols: ['DoctorID [PK]', 'DoctorName', 'Specialty']
        },
        {
          name: 'Visit',
          cols: ['VisitID [PK]', 'PatientID [FK]', 'DoctorID [FK]']
        },
        {
          name: 'Visit_Symptom',
          cols: ['VisitID [PK, FK]', 'SymptomID [PK, FK]']
        }
      ],
      miniRelations: [
        { from: 'Patient', to: 'Visit', label: '1 : N' },
        { from: 'Doctor', to: 'Visit', label: '1 : N' },
        { from: 'Visit', to: 'Visit_Symptom', label: '1 : N' }
      ]
    },
    {
      id: 'ex4',
      table: 'CourseEnroll',
      title: {
        tr: '4. Üçlü Bileşik Anahtar (2NF + 3NF)',
        en: '4. 3-Column Composite Key (2NF + 3NF)'
      },
      prompt: {
        tr: 'Bir öğrenci aynı dersi farklı dönemlerde alabilir. Grade sadece (StudentID, CourseCode, Semester) üçlüsüne bağlıdır. Her hocanın tek bir ofisi vardır.',
        en: 'A student can take the same course in different semesters. Grade depends on (StudentID, CourseCode, Semester). Each instructor has one office.'
      },
      columns: ['StudentID', 'CourseCode', 'Semester', 'StudentEmail', 'CourseTitle', 'Credits', 'InstructorID', 'InstructorOffice', 'Grade'],
      rows: [
        ['201', 'CENG301', '2026F', 'ali@uni.edu', 'Database Systems', '4', 'I07', 'B-214', 'AA'],
        ['201', 'CENG204', '2026F', 'ali@uni.edu', 'Algorithms', '4', 'I03', 'B-108', 'BA'],
        ['202', 'CENG301', '2026F', 'ayse@uni.edu', 'Database Systems', '4', 'I07', 'B-214', 'BB']
      ],
      pks: ['StudentID', 'CourseCode', 'Semester'],
      norm: '2NF',
      offenders: ['StudentEmail', 'CourseTitle', 'Credits', 'InstructorID', 'InstructorOffice'],
      cardinality: 'M:N',
      fds: [
        '(StudentID, CourseCode, Semester) -> Grade',
        'StudentID -> StudentEmail',
        'CourseCode -> CourseTitle, Credits, InstructorID',
        'InstructorID -> InstructorOffice'
      ],
      explanation: {
        tr: 'StudentEmail sadece StudentIDye; CourseTitle, Credits ve InstructorID sadece CourseCodea bağlıdır (2NF kısmi bağımlılık). InstructorID -> InstructorOffice ise 3NF geçişli bağımlılıktır.',
        en: 'StudentEmail depends only on StudentID; CourseTitle, Credits, and InstructorID depend only on CourseCode (2NF partial dependencies). InstructorID -> InstructorOffice is a 3NF transitive dependency.'
      },
      decomposed: [
        {
          name: 'Student',
          cols: ['StudentID [PK]', 'StudentEmail']
        },
        {
          name: 'Instructor',
          cols: ['InstructorID [PK]', 'InstructorOffice']
        },
        {
          name: 'Course',
          cols: ['CourseCode [PK]', 'CourseTitle', 'Credits', 'InstructorID [FK]']
        },
        {
          name: 'Enrollment',
          cols: ['StudentID [PK, FK]', 'CourseCode [PK, FK]', 'Semester [PK]', 'Grade']
        }
      ],
      miniRelations: [
        { from: 'Student', to: 'Enrollment', label: '1 : N' },
        { from: 'Course', to: 'Enrollment', label: '1 : N' },
        { from: 'Instructor', to: 'Course', label: '1 : N' }
      ]
    },
    {
      id: 'ex5',
      table: 'SleepRawFlat',
      title: {
        tr: '5. Kendi Proje Şeman (Köprü)',
        en: '5. Your Sleep Project (Bridge)'
      },
      prompt: {
        tr: 'Uyku çalışması veri setini tek bir düz tabloda tutarsak ne olur? Her kişinin (person_id) birden fazla gözlem günü (observation_no) vardır. Kişi bazlı sütunlar her gün tekrar eder.',
        en: 'What happens if the Sleep Study dataset stays in one flat table? Each person (person_id) has multiple observations (observation_no). Person-level fields repeat every row.'
      },
      columns: ['person_id', 'observation_no', 'country_name', 'occupation_name', 'age', 'shift_work', 'sleep_duration_hrs', 'mental_health_condition'],
      rows: [
        ['1', '1', 'Turkey', 'Engineer', '27', '0', '7.25', 'Anxiety'],
        ['1', '2', 'Turkey', 'Engineer', '27', '0', '6.50', 'Anxiety'],
        ['2', '1', 'Germany', 'Nurse', '34', '1', '5.80', 'None']
      ],
      pks: ['person_id', 'observation_no'],
      norm: '2NF',
      offenders: ['country_name', 'occupation_name', 'age', 'shift_work'],
      cardinality: 'M:1',
      fds: [
        '(person_id, observation_no) -> sleep_duration_hrs, mental_health_condition',
        'person_id -> country_name, occupation_name, age, shift_work',
        'Observation rows depend on Person (M:1)'
      ],
      explanation: {
        tr: 'country_name, occupation_name, age ve shift_work sadece person_idye bağlıdır (2NF kısmi bağımlılık). Proje Şeması sekmesinde shift_work ve weekend_sleep_diff_hrs gibi alanların da neden PERSON tablosuna taşınması gerektiğini görebilirsin.',
        en: 'country_name, occupation_name, age, and shift_work depend only on person_id (2NF partial dependency). Switch to the Project Schema tab to see why shift_work and weekend_sleep_diff_hrs should also move to PERSON.'
      },
      decomposed: [
        {
          name: 'COUNTRY',
          cols: ['country_id [PK]', 'country_name [UNIQUE]']
        },
        {
          name: 'OCCUPATION',
          cols: ['occupation_id [PK]', 'occupation_name [UNIQUE]']
        },
        {
          name: 'PERSON',
          cols: ['person_id [PK]', 'country_id [FK]', 'occupation_id [FK]', 'age', 'shift_work']
        },
        {
          name: 'OBSERVATION',
          cols: ['person_id [PK, FK]', 'observation_no [PK]', 'sleep_duration_hrs']
        }
      ],
      miniRelations: [
        { from: 'COUNTRY', to: 'PERSON', label: '1 : N' },
        { from: 'OCCUPATION', to: 'PERSON', label: '1 : N' },
        { from: 'PERSON', to: 'OBSERVATION', label: '1 : N' }
      ]
    }
  ];

  const ACID_SCENARIOS = [
    {
      id: 'a1',
      answer: 'A',
      title: {
        tr: 'Yarım Kalan Gözlem Kaydı',
        en: 'Half-Inserted Observation'
      },
      story: {
        tr: 'Bir gözlem kaydı eklerken OBSERVATION ve SLEEP_METRICS satırları yazıldı, fakat HEALTH_METRICS tablosunda hata oluştu ve işlem durdu. Veritabanında yetim satırlar kaldı.',
        en: 'While inserting a daily observation, OBSERVATION and SLEEP_METRICS succeed, then HEALTH_METRICS throws an error. Orphan rows stay in the database.'
      },
      explanation: {
        tr: 'Atomicity (Bölünmezlik): Ya 4 tablonun hepsi birlikte kaydedilmeli ya da hiçbiri kaydedilmemelidir. START TRANSACTION, EXIT HANDLER FOR SQLEXCEPTION ROLLBACK ve COMMIT kullanılır.',
        en: 'Atomicity: Either all 4 tables commit together or none do. Wrap the inserts in START TRANSACTION with EXIT HANDLER FOR SQLEXCEPTION ROLLBACK and COMMIT.'
      },
      sql: `START TRANSACTION;\nINSERT INTO OBSERVATION VALUES (...);\nINSERT INTO SLEEP_METRICS VALUES (...);\nINSERT INTO HEALTH_METRICS VALUES (...);\nINSERT INTO LIFESTYLE_FACTORS VALUES (...);\nCOMMIT;`
    },
    {
      id: 'c1',
      answer: 'C',
      title: {
        tr: 'İmkansız Uyku Yüzdeleri',
        en: 'Impossible Sleep Percentages'
      },
      story: {
        tr: 'Bir kullanıcı rem_percentage = 65.0 ve deep_sleep_percentage = 50.0 değerleriyle kayıt ekledi. Toplam %115 oluyor ve veri modeli bu mantıksız kaydı kabul etti.',
        en: 'A row is inserted with rem_percentage = 65.0 and deep_sleep_percentage = 50.0. Their sum is 115%, yet the schema accepted this invalid state.'
      },
      explanation: {
        tr: 'Consistency (Tutarlılık): Veritabanı her işlem öncesi ve sonrası tüm iş kurallarını korumalıdır. 3NF, Foreign Key ve CHECK kısıtları bu özelliği sağlar.',
        en: 'Consistency: The database must preserve all business rules before and after every transaction. 3NF, foreign keys, and CHECK constraints enforce this.'
      },
      sql: `ALTER TABLE SLEEP_METRICS\n  ADD CONSTRAINT chk_sleep_pct\n  CHECK (rem_percentage + deep_sleep_percentage <= 100.0);`
    },
    {
      id: 'i1',
      answer: 'I',
      title: {
        tr: 'Eşzamanlı Güncelleme Çakışması',
        en: 'Concurrent Lost Update'
      },
      story: {
        tr: 'İki ayrı oturum aynı anda person_id=1, observation_no=2 satırını okuyup stress_score değerini güncelliyor. Son yazan oturum, ilk oturumun değişikliğini sessizce eziyor.',
        en: 'Two concurrent sessions read person_id=1, observation_no=2 and update stress_score at the same time. The second write silently overwrites the first.'
      },
      explanation: {
        tr: 'Isolation (Yalıtım): Eşzamanlı transactionlar birbirinin ara durumunu görmemeli ve çakışmamalıdır. REPEATABLE READ ve SELECT ... FOR UPDATE satır kilidi kullanılır.',
        en: 'Isolation: Concurrent transactions must not corrupt each other. Use REPEATABLE READ or lock the target row with SELECT ... FOR UPDATE inside a transaction.'
      },
      sql: `SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;\nSTART TRANSACTION;\nSELECT stress_score FROM LIFESTYLE_FACTORS\n  WHERE person_id = 1 AND observation_no = 2 FOR UPDATE;\nUPDATE LIFESTYLE_FACTORS SET stress_score = 6.5\n  WHERE person_id = 1 AND observation_no = 2;\nCOMMIT;`
    },
    {
      id: 'd1',
      answer: 'D',
      title: {
        tr: 'COMMIT Sonrası Elektrik Kesintisi',
        en: 'Power Loss After COMMIT'
      },
      story: {
        tr: 'Stored procedure COMMIT komutunu tamamladı ve "OK" döndürdü. 10 milisaniye sonra sunucu çöktü. Sistem yeniden açıldığında verinin hâlâ duruyor olması gerekiyor.',
        en: 'A stored procedure finishes COMMIT and returns "OK". Ten milliseconds later the server crashes. When it restarts, the committed row must still exist.'
      },
      explanation: {
        tr: 'Durability (Kalıcılık): Onaylanmış (committed) bir işlem kalıcı olarak diske yazılır. MySQL InnoDB bunu redo log (Write-Ahead Log) ile garanti eder.',
        en: 'Durability: Once committed, changes survive crashes and power loss. MySQL InnoDB guarantees this by flushing the redo log (Write-Ahead Log) to disk on commit.'
      },
      sql: `-- InnoDB durability setting (default in MySQL 8)\nSET GLOBAL innodb_flush_log_at_trx_commit = 1;`
    }
  ];

  const PROJECT_SCHEMA = {
    tables: [
      {
        name: 'COUNTRY',
        x: 30,
        y: 55,
        w: 220,
        role: { tr: 'Referans tablo (lookup)', en: 'Lookup table' },
        columns: [
          { name: 'country_id', type: 'INT', pk: true, notNull: true },
          { name: 'country_name', type: 'VARCHAR(50)', notNull: true }
        ]
      },
      {
        name: 'PERSON',
        x: 350,
        y: 25,
        w: 230,
        role: { tr: 'Ana kişi varlığı', en: 'Core person entity' },
        columns: [
          { name: 'person_id', type: 'INT', pk: true, notNull: true },
          { name: 'country_id', type: 'INT', fk: 'COUNTRY.country_id', notNull: true },
          { name: 'occupation_id', type: 'INT', fk: 'OCCUPATION.occupation_id', notNull: true },
          { name: 'age', type: 'INT', notNull: true },
          { name: 'gender', type: 'VARCHAR(15)', notNull: true },
          { name: 'chronotype', type: 'VARCHAR(20)' }
        ]
      },
      {
        name: 'OCCUPATION',
        x: 680,
        y: 55,
        w: 235,
        role: { tr: 'Referans tablo (lookup)', en: 'Lookup table' },
        columns: [
          { name: 'occupation_id', type: 'INT', pk: true, notNull: true },
          { name: 'occupation_name', type: 'VARCHAR(50)', notNull: true }
        ]
      },
      {
        name: 'OBSERVATION',
        x: 355,
        y: 255,
        w: 220,
        role: { tr: 'Zayıf varlık (günlük gözlem)', en: 'Weak entity (daily observation)' },
        columns: [
          { name: 'person_id', type: 'INT', pk: true, fk: 'PERSON.person_id', notNull: true },
          { name: 'observation_no', type: 'INT', pk: true, notNull: true },
          { name: 'season', type: 'VARCHAR(20)' },
          { name: 'day_type', type: 'VARCHAR(10)' }
        ]
      },
      {
        name: 'SLEEP_METRICS',
        x: 20,
        y: 355,
        w: 270,
        role: { tr: 'Günlük uyku metrikleri (1:0..1)', en: 'Daily sleep metrics (1:0..1)' },
        columns: [
          { name: 'person_id', type: 'INT', pk: true, fk: 'OBSERVATION.person_id', notNull: true },
          { name: 'observation_no', type: 'INT', pk: true, fk: 'OBSERVATION.observation_no', notNull: true },
          { name: 'sleep_duration_hrs', type: 'DECIMAL(4,2)' },
          { name: 'sleep_quality_score', type: 'DECIMAL(3,1)' },
          { name: 'rem_percentage', type: 'DECIMAL(4,1)' },
          { name: 'deep_sleep_percentage', type: 'DECIMAL(4,1)' },
          { name: 'sleep_latency_mins', type: 'INT' },
          { name: 'wake_episodes_per_night', type: 'INT' },
          { name: 'room_temperature_celsius', type: 'DECIMAL(4,1)' },
          { name: 'weekend_sleep_diff_hrs', type: 'DECIMAL(4,2)' },
          { name: 'felt_rested', type: 'TINYINT(1)' }
        ]
      },
      {
        name: 'HEALTH_METRICS',
        x: 330,
        y: 445,
        w: 270,
        role: { tr: 'Günlük sağlık metrikleri (1:0..1)', en: 'Daily health metrics (1:0..1)' },
        columns: [
          { name: 'person_id', type: 'INT', pk: true, fk: 'OBSERVATION.person_id', notNull: true },
          { name: 'observation_no', type: 'INT', pk: true, fk: 'OBSERVATION.observation_no', notNull: true },
          { name: 'bmi', type: 'DECIMAL(4,1)' },
          { name: 'heart_rate_resting_bpm', type: 'INT' },
          { name: 'mental_health_condition', type: 'VARCHAR(20)' },
          { name: 'sleep_aid_used', type: 'TINYINT(1)' },
          { name: 'cognitive_performance_score', type: 'DECIMAL(4,1)' },
          { name: 'sleep_disorder_risk', type: 'VARCHAR(20)' }
        ]
      },
      {
        name: 'LIFESTYLE_FACTORS',
        x: 645,
        y: 355,
        w: 275,
        role: { tr: 'Günlük yaşam tarzı (1:0..1)', en: 'Daily lifestyle factors (1:0..1)' },
        columns: [
          { name: 'person_id', type: 'INT', pk: true, fk: 'OBSERVATION.person_id', notNull: true },
          { name: 'observation_no', type: 'INT', pk: true, fk: 'OBSERVATION.observation_no', notNull: true },
          { name: 'caffeine_mg_before_bed', type: 'INT' },
          { name: 'alcohol_units_before_bed', type: 'INT' },
          { name: 'screen_time_before_bed_mins', type: 'INT' },
          { name: 'exercise_day', type: 'TINYINT(1)' },
          { name: 'steps_that_day', type: 'INT' },
          { name: 'nap_duration_mins', type: 'INT' },
          { name: 'stress_score', type: 'DECIMAL(3,1)' },
          { name: 'work_hours_that_day', type: 'DECIMAL(3,1)' },
          { name: 'shift_work', type: 'TINYINT(1)' }
        ]
      }
    ],
    relations: [
      { from: 'COUNTRY', to: 'PERSON', identifying: false, card: '1:N' },
      { from: 'OCCUPATION', to: 'PERSON', identifying: false, card: '1:N' },
      { from: 'PERSON', to: 'OBSERVATION', identifying: true, card: '1:N' },
      { from: 'OBSERVATION', to: 'SLEEP_METRICS', identifying: true, card: '1:0..1' },
      { from: 'OBSERVATION', to: 'HEALTH_METRICS', identifying: true, card: '1:0..1' },
      { from: 'OBSERVATION', to: 'LIFESTYLE_FACTORS', identifying: true, card: '1:0..1' }
    ]
  };

  const SCHEMA_FIXES = [
    {
      id: 'unique_lookups',
      tag: '3NF + Index',
      title: {
        tr: 'Lookup tablolarına UNIQUE ve FK Index ekle',
        en: 'Add UNIQUE lookups & FK indexes'
      },
      desc: {
        tr: 'COUNTRY.country_name ve OCCUPATION.occupation_name alanlarına UNIQUE NOT NULL koyarak mükerrer ülke/meslek kaydını engeller. PERSON(country_id, occupation_id) üzerine ikincil index ekler.',
        en: 'Adds UNIQUE NOT NULL on COUNTRY.country_name and OCCUPATION.occupation_name to stop duplicates, plus secondary indexes on PERSON foreign keys.'
      }
    },
    {
      id: 'fix_2nf_person_attrs',
      tag: '2NF / 3NF',
      title: {
        tr: 'shift_work ve weekend_sleep_diff_hrs -> PERSON',
        en: 'Move shift_work & weekend_sleep_diff_hrs to PERSON'
      },
      desc: {
        tr: 'Bu iki sütun tek bir gözleme değil kişiye özgüdür: (person_id, observation_no) -> person_id -> attr kısmi bağımlılığını kaldırır ve update anomalisini önler.',
        en: 'Both attributes describe the person rather than a single day. Moving them to PERSON removes the 2NF partial dependency (person_id, observation_no) -> person_id -> attr.'
      }
    },
    {
      id: 'fix_1nf_conditions',
      tag: '1NF / M:N',
      title: {
        tr: 'mental_health_condition -> M:N tablo çifti',
        en: 'Normalize mental_health_condition to M:N'
      },
      desc: {
        tr: 'HEALTH_METRICS içindeki metin sütununu kaldırır; MENTAL_CONDITION ve PERSON_CONDITION tablolarını oluşturarak çoklu durumlarda 1NF ihlalini engeller.',
        en: 'Replaces the free-text column in HEALTH_METRICS with MENTAL_CONDITION and a PERSON_CONDITION junction table so multiple conditions never break 1NF.'
      }
    },
    {
      id: 'acid_checks',
      tag: 'ACID-C',
      title: {
        tr: 'CHECK kısıtları ve ON DELETE CASCADE ekle',
        en: 'Add CHECK constraints & ON DELETE CASCADE'
      },
      desc: {
        tr: 'age (0-120), sleep_duration_hrs (0-24), stress_score (0-10) ve rem + deep <= 100 kuralları ile ACID Consistency garantiler; metrik tablolarında cascade delete tanımlar.',
        en: 'Enforces age (0-120), sleep_duration_hrs (0-24), stress_score (0-10), and rem + deep <= 100 for ACID Consistency, with ON DELETE CASCADE on metric tables.'
      }
    },
    {
      id: 'acid_sp_view',
      tag: 'ACID-A + Rubric',
      title: {
        tr: 'Transaction Stored Procedure ve JOIN View üret',
        en: 'Generate Transaction Stored Procedure & View'
      },
      desc: {
        tr: 'Phase II puanlamasına uygun IN/OUT parametreli sp_record_observation (START TRANSACTION + ROLLBACK + COMMIT) ve GROUP BY içeren v_person_sleep_summary view kodunu ekler.',
        en: 'Generates Phase II rubric-ready sp_record_observation (IN/OUT + START TRANSACTION + ROLLBACK + COMMIT) and v_person_sleep_summary (JOIN + GROUP BY).'
      }
    }
  ];

  const DB_DATA = {
    PRACTICE_EXERCISES,
    ACID_SCENARIOS,
    PROJECT_SCHEMA,
    SCHEMA_FIXES
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DB_DATA;
  } else {
    root.DB_DATA = DB_DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);
