import { Match } from '@/modules/matches/domain/entities/match.entity';

describe('Match entity', () => {
  it('registers player kill and updates killer frag and victim death', () => {
    const match = Match.start('100', utc('2019-04-23T15:34:22Z'));

    match.registerPlayerKill('Alpha', 'Bravo', utc('2019-04-23T15:36:04Z'));

    const snapshot = match.toSnapshot();

    expect(snapshot.players).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ nickname: 'Alpha', frags: 1, deaths: 0, score: 1 }),
        expect.objectContaining({ nickname: 'Bravo', frags: 0, deaths: 1, score: 0 }),
      ]),
    );
  });

  it('registers world kill without incrementing frags', () => {
    const match = Match.start('101', utc('2019-04-23T16:14:22Z'));

    match.registerWorldKill('Bravo', utc('2019-04-23T16:16:33Z'));

    const snapshot = match.toSnapshot();

    expect(snapshot.players).toEqual([expect.objectContaining({ nickname: 'Bravo', frags: 0, deaths: 1 })]);
  });

  it('invalidates match when player limit is exceeded', () => {
    const match = Match.start('300', utc('2019-04-24T11:00:00Z'));

    for (let i = 1; i <= 20; i += 1) {
      match.registerPlayerKill(`P${String(i).padStart(2, '0')}`, `P${String(i + 1).padStart(2, '0')}`, utcSeconds(i));
    }

    const snapshot = match.toSnapshot();

    expect(snapshot.status).toBe('invalid');
    expect(snapshot.invalidReason).toBe('player_limit_exceeded');
  });

  it('invalidates match when timestamps are out of order', () => {
    const match = Match.start('200', utc('2019-04-24T10:00:00Z'));

    match.registerPlayerKill('Alpha', 'Bravo', utc('2019-04-24T10:05:00Z'));
    match.registerPlayerKill('Bravo', 'Alpha', utc('2019-04-24T10:04:59Z'));

    expect(match.toSnapshot().status).toBe('invalid');
    expect(match.toSnapshot().invalidReason).toBe('invalid_time_order');
  });

  it('preserves the first invalid reason when closing with mismatched match id', () => {
    const match = Match.start('500', utc('2019-04-24T10:00:00Z'));

    match.registerPlayerKill('Alpha', 'Bravo', utc('2019-04-24T10:05:00Z'));
    match.registerPlayerKill('Bravo', 'Alpha', utc('2019-04-24T10:04:59Z'));
    match.close('501', utc('2019-04-24T10:06:00Z'));

    expect(match.toSnapshot().status).toBe('invalid');
    expect(match.toSnapshot().invalidReason).toBe('invalid_time_order');
  });

  it('returns ranking ordered by frags desc, deaths asc, and nickname asc', () => {
    const match = Match.start('401', utc('2019-04-26T12:00:00Z'));

    match.registerPlayerKill('Alpha', 'P1', utc('2019-04-26T12:00:01Z'));
    match.registerPlayerKill('Alpha', 'P2', utc('2019-04-26T12:00:02Z'));
    match.registerPlayerKill('Aaron', 'P3', utc('2019-04-26T12:00:03Z'));
    match.registerPlayerKill('Aaron', 'Alpha', utc('2019-04-26T12:00:04Z'));
    match.registerPlayerKill('Bravo', 'P4', utc('2019-04-26T12:00:05Z'));
    match.registerPlayerKill('Bravo', 'Aaron', utc('2019-04-26T12:00:06Z'));

    expect(match.toRankingPlayers().slice(0, 3)).toEqual([
      expect.objectContaining({ nickname: 'Bravo', frags: 2, deaths: 0, position: 1 }),
      expect.objectContaining({ nickname: 'Aaron', frags: 2, deaths: 1, position: 2 }),
      expect.objectContaining({ nickname: 'Alpha', frags: 2, deaths: 1, position: 3 }),
    ]);
  });

  it('stores kill events with weapon and cause', () => {
    const match = Match.start('777', utc('2019-04-26T12:00:00Z'));

    match.registerPlayerKill('Alpha', 'Bravo', utc('2019-04-26T12:00:01Z'), 'M16');
    match.registerWorldKill('Bravo', utc('2019-04-26T12:00:02Z'), 'DROWN');

    expect(match.getKillEvents()).toEqual([
      expect.objectContaining({
        killerNickname: 'Alpha',
        victimNickname: 'Bravo',
        weapon: 'M16',
        cause: null,
        isWorldKill: false,
      }),
      expect.objectContaining({
        killerNickname: null,
        victimNickname: 'Bravo',
        weapon: null,
        cause: 'DROWN',
        isWorldKill: true,
      }),
    ]);
  });

  it('rehydrates persisted snapshot without changing ranking behavior', () => {
    const match = Match.rehydrate({
      matchId: '888',
      startedAt: utc('2019-04-26T12:00:00Z'),
      endedAt: utc('2019-04-26T12:10:00Z'),
      status: 'invalid',
      invalidReason: 'player_limit_exceeded',
      players: [
        { nickname: 'Alpha', frags: 3, deaths: 1, score: 3 },
        { nickname: 'Bravo', frags: 3, deaths: 0, score: 3 },
      ],
      killEvents: [],
    });

    expect(match.toSnapshot()).toEqual(
      expect.objectContaining({
        matchId: '888',
        status: 'invalid',
        invalidReason: 'player_limit_exceeded',
      }),
    );
    expect(match.toRankingPlayers()[0]).toEqual(
      expect.objectContaining({
        nickname: 'Bravo',
        frags: 3,
        deaths: 0,
        position: 1,
      }),
    );
  });
});

function utc(isoDate: string): Date {
  return new Date(isoDate);
}

function utcSeconds(second: number): Date {
  return new Date(Date.UTC(2019, 3, 24, 11, 0, second));
}
