import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '@/app';
import { User } from '@/models/User';
import { Job } from '@/models/Job';

/**
 * `GET /api/jobs?postedBy=<userId>` — one author's listings, used by the
 * employer's "My vacancies" tab on the feed (employers otherwise see only
 * workers' résumés there).
 */
describe('GET /api/jobs — postedBy filter', () => {
  let mongo: MongoMemoryServer;
  const app = createApp();
  let mine: string;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());

    const [me, other, seeker] = await User.create([
      { name: 'Me', email: 'me-postedby@example.com', passwordHash: 'x', role: 'employer' },
      { name: 'Other', email: 'other-postedby@example.com', passwordHash: 'x', role: 'employer' },
      { name: 'Seeker', email: 'seeker-postedby@example.com', passwordHash: 'x', role: 'seeker' },
    ]);
    mine = me._id.toString();

    const vacancy = (author: typeof me, title: string) => ({
      type: 'vacancy',
      title,
      company: 'Acme',
      description: 'A long enough description.',
      level: 'middle',
      stacks: ['backend'],
      postedBy: author._id,
      postedByName: author.name,
    });
    await Job.create([
      vacancy(me, 'Mine 1'),
      vacancy(me, 'Mine 2'),
      vacancy(other, 'Someone else'),
      {
        type: 'resume',
        title: 'Backend dev',
        description: 'A long enough description.',
        level: 'junior',
        stacks: ['backend'],
        postedBy: seeker._id,
        postedByName: seeker.name,
      },
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  it("returns only that author's listings", async () => {
    const res = await request(app).get('/api/jobs').query({ postedBy: mine });
    expect(res.status).toBe(200);
    expect(res.body.data.map((j: { title: string }) => j.title).sort()).toEqual(['Mine 1', 'Mine 2']);
  });

  it('combines with the type filter', async () => {
    const res = await request(app).get('/api/jobs').query({ postedBy: mine, type: 'resume' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  it('without it, everyone is listed (unchanged default)', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
  });

  it('rejects a malformed id with 400', async () => {
    const res = await request(app).get('/api/jobs').query({ postedBy: 'not-an-id' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
