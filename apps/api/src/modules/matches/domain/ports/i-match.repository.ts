import { Match } from '@/modules/matches/domain/entities/match.entity';

export interface IMatchRepository {
  upsertMany(matches: Match[]): Promise<void>;
  findById(matchId: string): Promise<Match | null>;
  findAll(): Promise<Match[]>;
}
