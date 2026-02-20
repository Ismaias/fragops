import { MatchPlayer } from '@/modules/matches/domain/entities/match-player.entity';
import {
  MatchKillEventSnapshot,
  MatchRehydrateInput,
  MatchRankingPlayerSnapshot,
  MatchSnapshot,
  MatchStatus,
} from '@/modules/matches/domain/types/match-snapshot';

export class Match {
  private endedAt: Date | null = null;
  private status: MatchStatus = 'valid';
  private invalidReason?: string;
  private readonly players = new Map<string, MatchPlayer>();
  private readonly killEvents: MatchKillEventSnapshot[] = [];
  private lastTimestamp: Date;

  private constructor(
    private readonly matchId: string,
    private readonly startedAt: Date,
  ) {
    this.lastTimestamp = startedAt;
  }

  static start(matchId: string, startedAt: Date): Match {
    return new Match(matchId, startedAt);
  }

  static rehydrate(input: MatchRehydrateInput): Match {
    const match = new Match(input.matchId, input.startedAt);
    match.endedAt = input.endedAt;
    match.lastTimestamp = input.endedAt.getTime() > input.startedAt.getTime() ? input.endedAt : input.startedAt;
    match.status = input.status;
    match.invalidReason = input.invalidReason;

    for (const playerSnapshot of input.players) {
      const player = MatchPlayer.rehydrate(playerSnapshot);
      match.players.set(playerSnapshot.nickname, player);
    }

    for (const killEvent of input.killEvents ?? []) {
      match.killEvents.push({ ...killEvent });
    }

    return match;
  }

  getId(): string {
    return this.matchId;
  }

  isValid(): boolean {
    return this.status === 'valid';
  }

  registerPlayerKill(killer: string, victim: string, eventDate: Date, weapon?: string): void {
    this.validateTimeOrder(eventDate);
    this.getOrCreatePlayer(killer).registerFrag();
    this.getOrCreatePlayer(victim).registerDeath();
    this.killEvents.push({
      occurredAt: eventDate.toISOString(),
      killerNickname: killer,
      victimNickname: victim,
      weapon: weapon ?? null,
      cause: null,
      isWorldKill: false,
      isFriendlyFire: false,
    });
  }

  registerWorldKill(victim: string, eventDate: Date, cause?: string): void {
    this.validateTimeOrder(eventDate);
    this.getOrCreatePlayer(victim).registerDeath();
    this.killEvents.push({
      occurredAt: eventDate.toISOString(),
      killerNickname: null,
      victimNickname: victim,
      weapon: null,
      cause: cause ?? null,
      isWorldKill: true,
      isFriendlyFire: false,
    });
  }

  close(closedMatchId: string, endDate: Date): void {
    if (closedMatchId !== this.matchId) {
      this.invalidate('match_id_mismatch');
    }

    this.validateTimeOrder(endDate);
    this.endedAt = endDate;
  }

  forceClose(reason: string): void {
    this.invalidate(reason);
  }

  toRankingPlayers(): MatchRankingPlayerSnapshot[] {
    return this.toSnapshot().players
      .map((player) => ({
        nickname: player.nickname,
        frags: player.frags,
        deaths: player.deaths,
        score: player.score,
        position: 0,
      }))
      .sort((left, right) => {
        if (left.frags !== right.frags) {
          return right.frags - left.frags;
        }

        if (left.deaths !== right.deaths) {
          return left.deaths - right.deaths;
        }

        return left.nickname.localeCompare(right.nickname);
      })
      .map((player, index) => ({
        ...player,
        position: index + 1,
      }));
  }

  toSnapshot(): MatchSnapshot {
    return {
      matchId: this.matchId,
      startedAt: this.startedAt.toISOString(),
      endedAt: (this.endedAt ?? this.lastTimestamp).toISOString(),
      status: this.status,
      invalidReason: this.invalidReason,
      players: Array.from(this.players.values()).map((player) => player.toSnapshot()),
    };
  }

  getKillEvents(): MatchKillEventSnapshot[] {
    return this.killEvents.map((killEvent) => ({ ...killEvent }));
  }

  private getOrCreatePlayer(nickname: string): MatchPlayer {
    const existing = this.players.get(nickname);
    if (existing) {
      return existing;
    }

    const created = new MatchPlayer(nickname);
    this.players.set(nickname, created);

    if (this.players.size > 20) {
      this.invalidate('player_limit_exceeded');
    }

    return created;
  }

  private validateTimeOrder(currentTimestamp: Date): void {
    if (currentTimestamp.getTime() < this.lastTimestamp.getTime()) {
      this.invalidate('invalid_time_order');
    }

    if (currentTimestamp.getTime() > this.lastTimestamp.getTime()) {
      this.lastTimestamp = currentTimestamp;
    }
  }

  private invalidate(reason: string): void {
    if (this.status === 'invalid') {
      return;
    }

    this.status = 'invalid';
    this.invalidReason = reason;
  }
}
