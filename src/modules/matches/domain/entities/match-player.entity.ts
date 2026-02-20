import { MatchPlayerSnapshot } from '@/modules/matches/domain/types/match-snapshot';

export class MatchPlayer {
  private frags = 0;
  private deaths = 0;
  private score = 0;

  constructor(private readonly nickname: string) {}

  static rehydrate(snapshot: MatchPlayerSnapshot): MatchPlayer {
    const player = new MatchPlayer(snapshot.nickname);
    player.frags = snapshot.frags;
    player.deaths = snapshot.deaths;
    player.score = snapshot.score;

    return player;
  }

  registerFrag(): void {
    this.frags += 1;
    this.score += 1;
  }

  registerDeath(): void {
    this.deaths += 1;
  }

  toSnapshot(): MatchPlayerSnapshot {
    return {
      nickname: this.nickname,
      frags: this.frags,
      deaths: this.deaths,
      score: this.score,
    };
  }
}
