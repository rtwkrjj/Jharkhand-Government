require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const District = require('../models/District');
const DirectoryItem = require('../models/DirectoryItem');
const Submission = require('../models/Submission');
const logger = require('../config/logger');

const categoriesData = [
  { name: 'State Portal', description: 'Apex government portal and governor / CM offices', order: 1, slug: 'state-portal' },
  { name: 'Departments', description: 'Secretariat departments and state ministries', order: 2, slug: 'departments' },
  { name: 'Commissions / Committees', description: 'Constitutional, statutory, and inquiry commissions', order: 3, slug: 'commissions-committees' },
  { name: 'Statutory / Autonomous Bodies', description: 'State statutory authorities and councils', order: 4, slug: 'statutory-autonomous-bodies' },
  { name: 'Directorates / Commissionerates', description: 'Executive directorates and divisional offices', order: 5, slug: 'directorates-commissionerates' },
  { name: 'Boards / Undertakings', description: 'State boards, electricity boards, and development authorities', order: 6, slug: 'boards-undertakings' },
  { name: 'PSUs / JVs / Companies / Societies', description: 'State public sector undertakings and joint ventures', order: 7, slug: 'psus-jvs-companies-societies' },
  { name: 'Academies / Institutions', description: 'State universities, research institutes, and academies', order: 8, slug: 'academies-institutions' },
  { name: 'Districts', description: 'All 24 district administration portals of Jharkhand', order: 9, slug: 'districts' },
  { name: 'Schemes / Programmes / Missions', description: 'Welfare schemes, public distribution, scholarships, and missions', order: 10, slug: 'schemes-programmes-missions' },
  { name: 'Others', description: 'Affiliated bodies, special cells, and environmental initiatives', order: 11, slug: 'others' },
];



const districtsData = [
  { name: 'Bokaro', headquarters: 'Bokaro Steel City', officialPortal: 'https://bokaro.nic.in/', division: 'North Chotanagpur' },
  { name: 'Chatra', headquarters: 'Chatra', officialPortal: 'https://chatra.nic.in/', division: 'North Chotanagpur' },
  { name: 'Deoghar', headquarters: 'Deoghar', officialPortal: 'https://deoghar.nic.in/', division: 'Santhal Pargana' },
  { name: 'Dhanbad', headquarters: 'Dhanbad', officialPortal: 'https://dhanbad.nic.in/', division: 'North Chotanagpur' },
  { name: 'Dumka', headquarters: 'Dumka', officialPortal: 'https://dumka.nic.in/', division: 'Santhal Pargana' },
  { name: 'East Singhbhum', headquarters: 'Jamshedpur', officialPortal: 'https://jamshedpur.nic.in/', division: 'Kolhan' },
  { name: 'Garhwa', headquarters: 'Garhwa', officialPortal: 'https://garhwa.nic.in/', division: 'Palamu' },
  { name: 'Giridih', headquarters: 'Giridih', officialPortal: 'https://giridih.nic.in/', division: 'North Chotanagpur' },
  { name: 'Godda', headquarters: 'Godda', officialPortal: 'https://godda.nic.in/', division: 'Santhal Pargana' },
  { name: 'Gumla', headquarters: 'Gumla', officialPortal: 'https://gumla.nic.in/', division: 'South Chotanagpur' },
  { name: 'Hazaribagh', headquarters: 'Hazaribagh', officialPortal: 'https://hazaribag.nic.in/', division: 'North Chotanagpur' },
  { name: 'Jamtara', headquarters: 'Jamtara', officialPortal: 'https://jamtara.nic.in/', division: 'Santhal Pargana' },
  { name: 'Khunti', headquarters: 'Khunti', officialPortal: 'https://khunti.nic.in/', division: 'South Chotanagpur' },
  { name: 'Koderma', headquarters: 'Koderma', officialPortal: 'https://koderma.nic.in/', division: 'North Chotanagpur' },
  { name: 'Latehar', headquarters: 'Latehar', officialPortal: 'https://latehar.nic.in/', division: 'Palamu' },
  { name: 'Lohardaga', headquarters: 'Lohardaga', officialPortal: 'https://lohardaga.nic.in/', division: 'South Chotanagpur' },
  { name: 'Pakur', headquarters: 'Pakur', officialPortal: 'https://pakur.nic.in/', division: 'Santhal Pargana' },
  { name: 'Palamu', headquarters: 'Medininagar (Daltonganj)', officialPortal: 'https://palamu.nic.in/', division: 'Palamu' },
  { name: 'Ramgarh', headquarters: 'Ramgarh', officialPortal: 'https://ramgarh.nic.in/', division: 'North Chotanagpur' },
  { name: 'Ranchi', headquarters: 'Ranchi', officialPortal: 'https://ranchi.nic.in/', division: 'South Chotanagpur' },
  { name: 'Sahibganj', headquarters: 'Sahibganj', officialPortal: 'https://sahibganj.nic.in/', division: 'Santhal Pargana' },
  { name: 'Saraikela Kharsawan', headquarters: 'Saraikela', officialPortal: 'https://seraikela.nic.in/', division: 'Kolhan' },
  { name: 'Simdega', headquarters: 'Simdega', officialPortal: 'https://simdega.nic.in/', division: 'South Chotanagpur' },
  { name: 'West Singhbhum', headquarters: 'Chaibasa', officialPortal: 'https://chaibasa.nic.in/', division: 'Kolhan' },
];

const directoryItemsData = [
  // State Portal
  {
    title: 'Official Portal of Jharkhand Government',
    url: 'https://www.jharkhand.gov.in',
    category: 'State Portal',
    district: 'Ranchi',
    description: 'The single window unified digital gateway to Government of Jharkhand departments, notifications, services, and policies.',
    isVerified: true,
    tags: ['state-portal', 'jharkhand', 'apex', 'governance', 'single-window'],
    order: 1,
  },
  {
    title: "Governor's Secretariat, Raj Bhavan Jharkhand",
    url: 'https://rajbhavanjharkhand.gov.in',
    category: 'State Portal',
    district: 'Ranchi',
    description: 'Official portal of the Hon’ble Governor of Jharkhand, Raj Bhavan, Ranchi.',
    isVerified: true,
    tags: ['governor', 'raj-bhavan', 'constitutional'],
    order: 2,
  },
  {
    title: "Chief Minister's Office (CMO) Jharkhand",
    url: 'https://cm.jharkhand.gov.in/',
    category: 'State Portal',
    district: 'Ranchi',
    description: 'Official web portal of the Chief Minister of Jharkhand, announcements, directives, and initiatives.',
    isVerified: true,
    tags: ['cmo', 'chief-minister', 'cabinet', 'secretariat'],
    order: 3,
  },

  // Departments
  {
    title: 'Agriculture, Animal Husbandry and Cooperative Department',
    url: 'https://www.jharkhand.gov.in/agriculture',
    category: 'Departments',
    district: 'Ranchi',
    description: 'Formulates and implements farmer welfare schemes, agricultural technology, crop insurance, and cooperative societies in Jharkhand.',
    isVerified: true,
    tags: ['agriculture', 'farmers', 'cooperative', 'krishi', 'animal-husbandry'],
    order: 1,
  },
  {
    title: 'Cabinet (Vigilance) Department',
    url: 'https://jharkhand.gov.in/cabinet-secretariat',
    category: 'Departments',
    district: 'Ranchi',
    description: 'Administers cabinet decisions, government business coordination, vigilance enforcement, and integrity systems.',
    isVerified: true,
    tags: ['cabinet', 'vigilance', 'secretariat', 'governance'],
    order: 2,
  },
  {
    title: 'Department of Commercial Taxes',
    url: 'https://ctax.jharkhand.gov.in/',
    category: 'Departments',
    district: 'Ranchi',
    description: 'Official commercial taxes administration, GST compliance, returns, registrations, and revenue monitoring for Jharkhand.',
    isVerified: true,
    tags: ['taxes', 'gst', 'commercial', 'revenue', 'finance'],
    order: 3,
  },
  {
    title: 'Department of Health, Medical Education & Family Welfare',
    url: 'https://health.jharkhand.gov.in/',
    category: 'Departments',
    district: 'Ranchi',
    description: 'Public health services, medical colleges, hospitals, immunization drives, and healthcare infrastructure management.',
    isVerified: true,
    tags: ['health', 'hospital', 'medical', 'family-welfare', 'swasthya'],
    order: 4,
  },
  {
    title: 'School Education and Literacy Department',
    url: 'https://education.jharkhand.gov.in/',
    category: 'Departments',
    district: 'Ranchi',
    description: 'Primary, secondary, and higher secondary education delivery, e-Kalyan student benefits, and school governance.',
    isVerified: true,
    tags: ['education', 'schools', 'literacy', 'students', 'shiksha'],
    order: 5,
  },
  {
    title: 'Jharkhand Police / Home Department',
    url: 'https://jhpolice.gov.in/',
    category: 'Departments',
    district: 'Ranchi',
    description: 'Law and order enforcement, citizen safety, emergency response, crime prevention, and online citizen services.',
    isVerified: true,
    tags: ['police', 'home', 'law-order', 'security', 'cctns'],
    order: 6,
  },

  // Commissions
  {
    title: 'Jharkhand Public Service Commission (JPSC)',
    url: 'https://www.jpsc.gov.in/',
    category: 'Commissions / Committees',
    district: 'Ranchi',
    description: 'Constitutional authority conducting civil service recruitments, competitive examinations, and officer promotions.',
    isVerified: true,
    tags: ['jpsc', 'civil-services', 'recruitment', 'exam', 'jobs'],
    order: 1,
  },
  {
    title: 'Jharkhand State Information Commission',
    url: 'https://sicjharkhand.gov.in/',
    category: 'Commissions / Committees',
    district: 'Ranchi',
    description: 'Adjudicates Right to Information (RTI) appeals, transparency compliance, and public authority accountability.',
    isVerified: true,
    tags: ['rti', 'information', 'transparency', 'appeals'],
    order: 2,
  },
  {
    title: 'Jharkhand State Election Commission',
    url: 'https://secjharkhand.gov.in/',
    category: 'Commissions / Committees',
    district: 'Ranchi',
    description: 'Superintends, directs, and conducts Panchayati Raj and Urban Local Body elections across Jharkhand.',
    isVerified: true,
    tags: ['election', 'panchayat', 'municipal', 'voting'],
    order: 3,
  },

  // Statutory / Autonomous Bodies
  {
    title: 'High Court of Jharkhand, Ranchi',
    url: 'https://jharkhandhighcourt.nic.in/',
    category: 'Statutory / Autonomous Bodies',
    district: 'Ranchi',
    description: 'Apex judicial institution of the State of Jharkhand. Access case status, causelists, judgments, and e-Court services.',
    isVerified: true,
    tags: ['high-court', 'judiciary', 'courts', 'law', 'justice'],
    order: 1,
  },
  {
    title: 'Jharkhand Academic Council (JAC)',
    url: 'https://jac.jharkhand.gov.in/',
    category: 'Statutory / Autonomous Bodies',
    district: 'Ranchi',
    description: 'State education examination board conducting Matriculation, Intermediate, and Sanskrit/Madrasa examinations and publishing results.',
    isVerified: true,
    tags: ['jac', 'board-exams', 'matric', 'intermediate', 'results'],
    order: 2,
  },
  {
    title: 'Jharkhand State Pollution Control Board (JSPCB)',
    url: 'https://jspcb.nic.in/',
    category: 'Statutory / Autonomous Bodies',
    district: 'Ranchi',
    description: 'Enforces environmental standards, water and air quality monitoring, and consent management for industrial establishments.',
    isVerified: true,
    tags: ['pollution', 'environment', 'jspcb', 'cleantech'],
    order: 3,
  },

  // Boards / Undertakings
  {
    title: 'Jharkhand Bijli Vitran Nigam Limited (JBVNL)',
    url: 'https://jbvnl.co.in/',
    category: 'Boards / Undertakings',
    district: 'Ranchi',
    description: 'Principal state power distribution utility providing electricity connection, online bill payment, and smart meter services.',
    isVerified: true,
    tags: ['electricity', 'jbvnl', 'power', 'bills', 'energy'],
    order: 1,
  },
  {
    title: 'Jharkhand Urban Infrastructure Development Company (JUIDCO)',
    url: 'https://www.juidco.jharkhand.gov.in/',
    category: 'Boards / Undertakings',
    district: 'Ranchi',
    description: 'Executes smart city infrastructure, urban transport, water supply, sewage, and municipal development projects.',
    isVerified: true,
    tags: ['juidco', 'urban-development', 'smart-city', 'infrastructure'],
    order: 2,
  },
  {
    title: 'Jharkhand State Housing Board',
    url: 'https://jshb.jharkhand.gov.in/',
    category: 'Boards / Undertakings',
    district: 'Ranchi',
    description: 'Develops affordable residential housing complexes, plot allotments, and planned civic colonies.',
    isVerified: true,
    tags: ['housing', 'flats', 'real-estate', 'allotments'],
    order: 3,
  },

  // Academies / Institutions
  {
    title: 'Birsa Agricultural University (BAU), Ranchi',
    url: 'https://www.bauranchi.org/',
    category: 'Academies / Institutions',
    district: 'Ranchi',
    description: 'Premier agricultural, veterinary, and forestry university pioneering research, farm extension, and higher education.',
    isVerified: true,
    tags: ['university', 'bau', 'agriculture', 'education', 'research'],
    order: 1,
  },
  {
    title: 'Birsa Munda Tribal University',
    url: 'https://bmtu.ac.in/',
    category: 'Academies / Institutions',
    district: 'Ranchi',
    description: 'State university dedicated to higher research, tribal cultural preservation, indigenous languages, and academic advancement.',
    isVerified: true,
    tags: ['tribal', 'university', 'culture', 'indigenous', 'education'],
    order: 2,
  },
  {
    title: 'Ranchi Institute of Neuro-Psychiatry & Allied Sciences (RINPAS)',
    url: 'https://rinpas.nic.in/',
    category: 'Academies / Institutions',
    district: 'Ranchi',
    description: 'Centuries-old apex psychiatric hospital, clinical research center, and mental health training institution.',
    isVerified: true,
    tags: ['rinpas', 'hospital', 'neuroscience', 'mental-health', 'psychiatry'],
    order: 3,
  },

  // Districts (Sample district entries)
  {
    title: 'Bokaro District Administration Portal',
    url: 'https://bokaro.nic.in/',
    category: 'Districts',
    district: 'Bokaro',
    description: 'Official district portal for citizen certificates, revenue administration, land records, and welfare schemes in Bokaro.',
    isVerified: true,
    tags: ['district', 'bokaro', 'collectorate', 'services'],
    order: 1,
  },
  {
    title: 'Dhanbad District Administration Portal',
    url: 'https://dhanbad.nic.in/',
    category: 'Districts',
    district: 'Dhanbad',
    description: 'Official administrative portal for Dhanbad district, mining regulations, civic development, and online citizen services.',
    isVerified: true,
    tags: ['district', 'dhanbad', 'coal-capital', 'collectorate'],
    order: 2,
  },
  {
    title: 'Ranchi District Administration Portal',
    url: 'https://ranchi.nic.in/',
    category: 'Districts',
    district: 'Ranchi',
    description: 'Capital district administration, DC office services, e-District portals, land registration, and grievance redressal.',
    isVerified: true,
    tags: ['district', 'ranchi', 'capital', 'collectorate'],
    order: 3,
  },
  {
    title: 'Deoghar District Administration Portal',
    url: 'https://deoghar.nic.in/',
    category: 'Districts',
    district: 'Deoghar',
    description: 'Official district portal for Deoghar, Baba Baidyanath Dham pilgrimage administration, and civic amenities.',
    isVerified: true,
    tags: ['district', 'deoghar', 'temple-city', 'collectorate'],
    order: 4,
  },
  {
    title: 'East Singhbhum (Jamshedpur) District Portal',
    url: 'https://jamshedpur.nic.in/',
    category: 'Districts',
    district: 'East Singhbhum',
    description: 'District portal for Jamshedpur / East Singhbhum administration, citizen welfare, industrial corridor, and services.',
    isVerified: true,
    tags: ['district', 'jamshedpur', 'east-singhbhum', 'industrial'],
    order: 5,
  },

  // Schemes / Programmes / Missions
  {
    title: 'Aadhaar-enabled Public Distribution System (AePDS)',
    url: 'https://smartpds.jharkhand.gov.in/',
    category: 'Schemes / Programmes / Missions',
    district: 'All Jharkhand',
    description: 'Digital ration card management, Fair Price Shop (FPS) foodgrain entitlement tracking, and food security portal.',
    isVerified: true,
    tags: ['pds', 'ration', 'ration-card', 'food-security', 'aepds'],
    order: 1,
  },
  {
    title: 'Abua Budget & Jan-Vichar Portal',
    url: 'https://finance.jharkhand.gov.in/budgetvichar/default.aspx',
    category: 'Schemes / Programmes / Missions',
    district: 'All Jharkhand',
    description: 'Participatory public budgeting platform inviting citizen suggestions for state budget allocation and socio-economic priorities.',
    isVerified: true,
    tags: ['budget', 'abua-budget', 'finance', 'public-consultation'],
    order: 2,
  },
  {
    title: 'CM Fellowship Scheme for Academic Excellence',
    url: 'https://scholarshipsdhte.jharkhand.gov.in/',
    category: 'Schemes / Programmes / Missions',
    district: 'All Jharkhand',
    description: 'Provides scholarships and financial assistance for overseas higher studies and meritorious student research in Jharkhand.',
    isVerified: true,
    tags: ['scholarship', 'fellowship', 'students', 'higher-education'],
    order: 3,
  },
  {
    title: 'e-Kalyan Welfare Scholarship Portal',
    url: 'https://ekalyan.cgg.gov.in/',
    category: 'Schemes / Programmes / Missions',
    district: 'All Jharkhand',
    description: 'Post-matric and pre-matric financial aid scheme for SC, ST, OBC, and minority students in Jharkhand.',
    isVerified: true,
    tags: ['ekalyan', 'scholarship', 'welfare', 'sc-st-obc'],
    order: 4,
  },

  // Others
  {
    title: 'Division of Legal Metrology, Jharkhand',
    url: 'https://elegalmetrology.jharkhand.gov.in/',
    category: 'Others',
    district: 'Ranchi',
    description: 'Standardization of weights and measures, verification certifications, and consumer trade protection.',
    isVerified: true,
    tags: ['metrology', 'weights-measures', 'consumer-protection'],
    order: 1,
  },
  {
    title: 'EIACP HUB: Jharkhand Environmental Information System',
    url: 'https://jharenvis.nic.in/',
    category: 'Others',
    district: 'Ranchi',
    description: 'Environmental data repository, biodiversity documentation, and state ecological indicator reports.',
    isVerified: true,
    tags: ['environment', 'envis', 'ecology', 'biodiversity'],
    order: 2,
  },
];

const seedDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/jharkhand_gov_directory';
    await mongoose.connect(mongoUri);
    logger.info(`Connected to MongoDB for Seeding: ${mongoUri}`);

    // Check if destroy flag is passed
    if (process.argv[2] === '-d') {
      logger.warn('Destroying all existing data...');
      await User.deleteMany();
      await Category.deleteMany();
      await District.deleteMany();
      await DirectoryItem.deleteMany();
      await Submission.deleteMany();
      logger.info('Database cleaned successfully!');
      process.exit(0);
    }

    // Clean existing records
    logger.info('Resetting collection collections...');
    await User.deleteMany();
    await Category.deleteMany();
    await District.deleteMany();
    await DirectoryItem.deleteMany();

    // 1. Seed Admin & Officer Users
    logger.info('Creating default Administrator and Officer accounts...');
    const adminUser = await User.create({
      name: 'State Portal Administrator',
      email: 'admin@jharkhand.gov.in',
      password: 'Admin@Jharkhand2026',
      role: 'admin',
      department: 'Department of Information Technology & e-Governance',
      phone: '+91-651-2400000',
    });

    const officerUser = await User.create({
      name: 'Directory Verification Officer',
      email: 'officer@jharkhand.gov.in',
      password: 'Officer@Jharkhand2026',
      role: 'officer',
      department: 'National Informatics Centre (NIC) Jharkhand State Centre',
      phone: '+91-651-2400001',
    });

    // 2. Seed Categories
    logger.info(`Seeding ${categoriesData.length} directory categories...`);
    await Category.insertMany(categoriesData);

    // 3. Seed Districts
    logger.info(`Seeding ${districtsData.length} Jharkhand districts...`);
    await District.insertMany(districtsData);

    // 4. Seed Directory Items (attach createdBy to admin)
    const itemsToInsert = directoryItemsData.map((item) => ({
      ...item,
      createdBy: adminUser._id,
    }));

    logger.info(`Seeding ${itemsToInsert.length} official Jharkhand Government directory entries...`);
    await DirectoryItem.insertMany(itemsToInsert);

    logger.info('===========================================================');
    logger.info('DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    logger.info('Default Admin Credentials:');
    logger.info('  Email    : admin@jharkhand.gov.in');
    logger.info('  Password : Admin@Jharkhand2026');
    logger.info('  Role     : admin');
    logger.info('-----------------------------------------------------------');
    logger.info('Default Officer Credentials:');
    logger.info('  Email    : officer@jharkhand.gov.in');
    logger.info('  Password : Officer@Jharkhand2026');
    logger.info('  Role     : officer');
    logger.info('===========================================================');

    process.exit(0);
  } catch (error) {
    logger.error(`Seeding error: ${error.message}`);
    process.exit(1);
  }
};

seedDB();
