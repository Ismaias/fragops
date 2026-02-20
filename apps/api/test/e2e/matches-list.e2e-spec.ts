import { INestApplication } from '@nestjs/common';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp, getHttpInstance } from '@test/e2e/utils/create-test-app';

describe('GET /api/v1/matches (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('lists matches with default pagination and descending date order', async () => {
    const filePath = join(__dirname, 'fixtures/logs/valid-multi-match.log');

    await request(getHttpInstance(app)).post('/api/v1/logs/import').attach('file', filePath).expect(200);

    const response = await request(getHttpInstance(app)).get('/api/v1/matches').expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        items: expect.any(Array),
        page: 1,
        limit: 10,
        total: expect.any(Number),
      }),
    );
    expect(response.body.items[0]).toEqual(
      expect.objectContaining({
        matchId: '101',
      }),
    );
    expect(response.body.items[1]).toEqual(
      expect.objectContaining({
        matchId: '100',
      }),
    );
  });

  it('filters matches by matchId and status', async () => {
    const filePath = join(__dirname, 'fixtures/logs/invalid-time-order.log');

    await request(getHttpInstance(app)).post('/api/v1/logs/import').attach('file', filePath).expect(200);

    const response = await request(getHttpInstance(app))
      .get('/api/v1/matches?matchId=200&status=invalid&page=1&limit=20')
      .expect(200);

    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toEqual(
      expect.objectContaining({
        matchId: '200',
        status: 'invalid',
      }),
    );
  });

  it('returns an empty page when offset is out of range', async () => {
    const filePath = join(__dirname, 'fixtures/logs/valid-multi-match.log');

    await request(getHttpInstance(app)).post('/api/v1/logs/import').attach('file', filePath).expect(200);

    const response = await request(getHttpInstance(app)).get('/api/v1/matches?page=10&limit=20').expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        items: [],
        page: 10,
        limit: 20,
      }),
    );
  });
});
