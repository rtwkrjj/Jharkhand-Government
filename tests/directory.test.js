const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const DirectoryItem = require('../models/DirectoryItem');

let mongoServer;
let adminToken;
let citizenToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Create Admin user
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin.test@jharkhand.gov.in',
    password: 'AdminPassword123!',
    role: 'admin',
  });
  adminToken = admin.generateAuthToken();

  // Create Citizen user
  const citizen = await User.create({
    name: 'Citizen User',
    email: 'citizen.test@gmail.com',
    password: 'CitizenPassword123!',
    role: 'citizen',
  });
  citizenToken = citizen.generateAuthToken();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await DirectoryItem.deleteMany({});
});

describe('Directory API Endpoints', () => {
  const sampleItem = {
    title: 'Department of Higher & Technical Education',
    url: 'https://dhte.jharkhand.gov.in',
    category: 'Departments',
    district: 'Ranchi',
    description: 'Administers polytechnic colleges, engineering institutes, and universities.',
    isVerified: true,
    tags: ['education', 'polytechnic', 'engineering'],
  };

  describe('GET /api/v1/directory', () => {
    it('should fetch list of directory items with count and total', async () => {
      await DirectoryItem.create(sampleItem);

      const res = await request(app).get('/api/v1/directory');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(1);
      expect(res.body.data[0].title).toBe(sampleItem.title);
      expect(res.body.data[0].domain).toBe('dhte.jharkhand.gov.in');
    });

    it('should filter items by category', async () => {
      await DirectoryItem.create(sampleItem);
      await DirectoryItem.create({
        title: 'Bokaro Collectorate',
        url: 'https://bokaro.nic.in',
        category: 'Districts',
        district: 'Bokaro',
      });

      const res = await request(app).get('/api/v1/directory?category=Districts');

      expect(res.status).toBe(200);
      expect(res.body.count).toBe(1);
      expect(res.body.data[0].title).toBe('Bokaro Collectorate');
    });
  });

  describe('GET /api/v1/directory/search', () => {
    it('should return matching results based on search query', async () => {
      await DirectoryItem.create(sampleItem);
      await DirectoryItem.create({
        title: 'Jharkhand Police Headquarters',
        url: 'https://jhpolice.gov.in',
        category: 'Departments',
        district: 'Ranchi',
        tags: ['police', 'cctns', 'safety'],
      });

      const res = await request(app).get('/api/v1/directory/search?q=police');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(1);
      expect(res.body.data[0].title).toBe('Jharkhand Police Headquarters');
    });
  });

  describe('POST /api/v1/directory (CRUD - Create)', () => {
    it('should allow Admin to create a new directory item', async () => {
      const res = await request(app)
        .post('/api/v1/directory')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleItem);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe(sampleItem.title);
      expect(res.body.data.domain).toBe('dhte.jharkhand.gov.in');
    });

    it('should deny regular citizen from creating directory items', async () => {
      const res = await request(app)
        .post('/api/v1/directory')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send(sampleItem);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should deny unauthenticated requests', async () => {
      const res = await request(app).post('/api/v1/directory').send(sampleItem);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/v1/directory/:id (CRUD - Update)', () => {
    it('should allow Admin to update an existing directory item', async () => {
      const created = await DirectoryItem.create(sampleItem);

      const res = await request(app)
        .put(`/api/v1/directory/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Department of Higher & Technical Education (Updated)',
          district: 'All Jharkhand',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('Department of Higher & Technical Education (Updated)');
      expect(res.body.data.district).toBe('All Jharkhand');
    });
  });

  describe('DELETE /api/v1/directory/:id (CRUD - Delete)', () => {
    it('should allow Admin to delete a directory item', async () => {
      const created = await DirectoryItem.create(sampleItem);

      const res = await request(app)
        .delete(`/api/v1/directory/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const check = await DirectoryItem.findById(created._id);
      expect(check).toBeNull();
    });
  });

  describe('GET /api/v1/directory/stats/summary', () => {
    it('should return statistical counts of categories, districts, and total items', async () => {
      await DirectoryItem.create(sampleItem);

      const res = await request(app).get('/api/v1/directory/stats/summary');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalVerified).toBe(1);
      expect(res.body.data.categoriesCount).toBe(10);
      expect(res.body.data.districtsCount).toBe(24);
    });
  });
});
