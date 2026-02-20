import { Injectable } from '@nestjs/common';
import { Match } from '@/modules/matches/domain/entities/match.entity';
import { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';

@Injectable()
export class InMemoryMatchRepository implements IMatchRepository {
  private readonly matches = new Map<string, Match>();

  async replaceAll(matches: Match[]): Promise<void> {
    this.matches.clear();

    for (const match of matches) {
      this.matches.set(match.getId(), match);
    }
  }

  async findById(matchId: string): Promise<Match | null> {
    return this.matches.get(matchId) ?? null;
  }

  async findAll(): Promise<Match[]> {
    return Array.from(this.matches.values());
  }
}
