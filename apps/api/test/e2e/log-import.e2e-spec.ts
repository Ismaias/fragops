import { INestApplication } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp, getHttpInstance } from '@test/e2e/utils/create-test-app';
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
    const content = readFileSync(join(__dirname, 'fixtures/logs/valid-multi-match.log'));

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
    const response = await request(getHttpInstance(app)).post('/api/v1/logs/import').expect(400);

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
    expect(response.body).toEqual(expect.objectContaining({ matchesInvalid: expect.any(Number) }));
  });
});
