import request from 'supertest';
import { app } from '../src/index.js'; // Assuming app is exported from index.js
import fs from 'fs';
import path from 'path';

// Note: Ensure your src/index.js exports `app` for supertest.

describe('Backend Integration Tests', () => {
  let token = '';

  it('should pass health check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toEqual(200);
    expect(res.body.ok).toEqual(true);
  });

  it('should login superadmin and return token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin', // we changed this earlier
        password: 'admin'
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body.token).toBeDefined();
    token = res.body.token;
  });

  it('should fetch tasks with token', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
