import { INestApplication } from '@nestjs/common';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp, getHttpInstance } from '@test/e2e/utils/create-test-app';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';

describe('GET /api/v1/matches/:matchId/ranking (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns ranking for a valid match', async () => {
    const filePath = join(__dirname, 'fixtures/logs/valid-multi-match.log');

    await request(getHttpInstance(app)).post('/api/v1/logs/import').attach('file', filePath).expect(200);

    const response = await request(getHttpInstance(app)).get('/api/v1/matches/100/ranking').expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        matchId: '100',
        players: expect.arrayContaining([
          expect.objectContaining({
            nickname: 'Alpha',
            frags: 1,
            deaths: 0,
            position: 1,
          }),
          expect.objectContaining({
            nickname: 'Bravo',
            frags: 1,
            deaths: 2,
            position: 2,
          }),
        ]),
      }),
    );
    expect(response.body.players).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ nickname: 'WORLD' })]),
    );
  });

  it('returns 404 for a non-existent match', async () => {
    const response = await request(getHttpInstance(app)).get('/api/v1/matches/999999/ranking').expect(404);

    expect(response.body.message).toBe(ERROR_MESSAGES.MATCH_NOT_FOUND);
  });

  it('returns 422 for an invalid match', async () => {
    const invalidFile = join(__dirname, 'fixtures/logs/invalid-over-20-players.log');

    await request(getHttpInstance(app)).post('/api/v1/logs/import').attach('file', invalidFile).expect(200);

    const response = await request(getHttpInstance(app)).get('/api/v1/matches/300/ranking').expect(422);

    expect(response.body.message).toBe(ERROR_MESSAGES.INVALID_MATCH);
  });

  it('orders players by frags desc, deaths asc, and nickname asc', async () => {
    const filePath = join(__dirname, 'fixtures/logs/ranking-order.log');

    await request(getHttpInstance(app)).post('/api/v1/logs/import').attach('file', filePath).expect(200);

    const response = await request(getHttpInstance(app)).get('/api/v1/matches/401/ranking').expect(200);

    expect(response.body.players.slice(0, 3)).toEqual([
      expect.objectContaining({ nickname: 'Bravo', frags: 2, deaths: 0, position: 1 }),
      expect.objectContaining({ nickname: 'Aaron', frags: 2, deaths: 1, position: 2 }),
      expect.objectContaining({ nickname: 'Alpha', frags: 2, deaths: 1, position: 3 }),
    ]);
  });
});
