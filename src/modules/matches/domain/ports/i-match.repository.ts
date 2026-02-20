import { Match } from '@/modules/matches/domain/entities/match.entity';

export interface IMatchRepository {
  replaceAll(matches: Match[]): void;
  findById(matchId: string): Match | null;
  findAll(): Match[];
}
