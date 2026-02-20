import { INestApplication } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  createTestApp,
  getHttpInstance,
} from '@test/e2e/utils/create-test-app';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';

describe('POST /api/v1/logs/import (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('imports a valid file with multiple matches', async () => {
    const filePath = join(__dirname, 'fixtures/logs/valid-multi-match.log');

    const response = await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', filePath)
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'processed',
        matchesProcessed: 2,
      }),
    );
  });

  it('rejects an invalid file extension', async () => {
    const content = readFileSync(
      join(__dirname, 'fixtures/logs/valid-multi-match.log'),
    );

    const response = await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', content, 'invalid.csv')
      .expect(400);

    expect(response.body.message).toBe(ERROR_MESSAGES.INVALID_FILE_FORMAT);
  });

  it('rejects uploads larger than 10MB', async () => {
    const overLimit = Buffer.alloc(10 * 1024 * 1024 + 1, 'x');

    const response = await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', overLimit, 'large.log')
      .expect(413);

    expect(response.body.message).toBe(ERROR_MESSAGES.FILE_SIZE_LIMIT_EXCEEDED);
  });

  it('rejects requests when file is missing', async () => {
    const response = await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .expect(400);

    expect(response.body.message).toBe(ERROR_MESSAGES.FILE_REQUIRED);
  });

  it('processes valid matches and reports invalid matches in the same file', async () => {
    const filePath = join(__dirname, 'fixtures/logs/mixed-valid-invalid.log');

    const response = await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', filePath)
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'processed',
        matchesProcessed: 1,
      }),
    );
    expect(response.body).toEqual(
      expect.objectContaining({ matchesInvalid: expect.any(Number) }),
    );
  });

  it('returns skipped when importing a file hash that was already processed', async () => {
    const filePath = join(__dirname, 'fixtures/logs/valid-multi-match.log');

    await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', filePath)
      .expect(200);

    const response = await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', filePath)
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'skipped',
        matchesProcessed: 0,
        matchesInvalid: 0,
      }),
    );
  });

  it('returns 422 when uploaded file has no parseable matches', async () => {
    const content = Buffer.from(
      [
        'This file does not contain valid FragOps match events.',
        'It should trigger a no-match validation error.',
      ].join('\n'),
    );

    const response = await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', content, 'no-matches.txt')
      .expect(422);

    expect(response.body.message).toBe(ERROR_MESSAGES.NO_MATCHES_FOUND);
  });

  it('keeps previous matches when importing a different file', async () => {
    await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', join(__dirname, 'fixtures/logs/valid-multi-match.log'))
      .expect(200);

    await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', join(__dirname, 'fixtures/logs/ranking-order.log'))
      .expect(200);

    const matchesResponse = await request(getHttpInstance(app))
      .get('/api/v1/matches?page=1&limit=20')
      .expect(200);

    expect(matchesResponse.body.total).toBe(3);
    expect(matchesResponse.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ matchId: '100' }),
        expect.objectContaining({ matchId: '101' }),
        expect.objectContaining({ matchId: '401' }),
      ]),
    );
  });

  it('replaces only the conflicting match id when importing updated data', async () => {
    const first = Buffer.from(
      [
        '01/01/2024 00:00:00 - New match 777 has started',
        '01/01/2024 00:00:01 - Alpha killed Bravo using M16',
        '01/01/2024 00:00:02 - Match 777 has ended',
      ].join('\n'),
    );
    const second = Buffer.from(
      [
        '01/01/2024 00:00:00 - New match 777 has started',
        '01/01/2024 00:00:01 - Delta killed Echo using AK47',
        '01/01/2024 00:00:02 - Match 777 has ended',
      ].join('\n'),
    );

    await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', first, 'first-update.log')
      .expect(200);

    await request(getHttpInstance(app))
      .post('/api/v1/logs/import')
      .attach('file', second, 'second-update.log')
      .expect(200);

    const ranking = await request(getHttpInstance(app))
      .get('/api/v1/matches/777/ranking')
      .expect(200);

    expect(ranking.body.players).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ nickname: 'Delta' }),
        expect.objectContaining({ nickname: 'Echo' }),
      ]),
    );
    expect(ranking.body.players).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ nickname: 'Alpha' })]),
    );
  });

  it('returns latest import history with limit and expected fields', async () => {
    const fixtures = [
      'valid-multi-match.log',
      'invalid-time-order.log',
      'invalid-over-20-players.log',
      'mixed-valid-invalid.log',
      'malformed-lines.log',
      'ranking-order.log',
    ];

    for (const fixture of fixtures) {
      const filePath = join(__dirname, `fixtures/logs/${fixture}`);
      await request(getHttpInstance(app))
        .post('/api/v1/logs/import')
        .attach('file', filePath)
        .expect(200);
    }

    const response = await request(getHttpInstance(app))
      .get('/api/v1/logs/imports/history?limit=5')
      .expect(200);

    expect(response.body).toHaveLength(5);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        fileName: 'ranking-order.log',
        status: expect.any(String),
        requestedAt: expect.any(String),
      }),
    );
    expect(new Date(response.body[0].requestedAt).toString()).not.toBe(
      'Invalid Date',
    );
    const requestedAtValues = response.body.map(
      (item: { requestedAt: string }) => new Date(item.requestedAt).getTime(),
    );
    const sortedValues = [...requestedAtValues].sort((a, b) => b - a);
    expect(requestedAtValues).toEqual(sortedValues);
  });
});
