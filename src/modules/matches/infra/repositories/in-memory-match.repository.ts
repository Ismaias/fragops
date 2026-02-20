import { Injectable } from '@nestjs/common';
import { Match } from '@/modules/matches/domain/entities/match.entity';
import { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';

@Injectable()
export class InMemoryMatchRepository implements IMatchRepository {
  private readonly matches = new Map<string, Match>();

  replaceAll(matches: Match[]): void {
    this.matches.clear();

    for (const match of matches) {
      this.matches.set(match.getId(), match);
    }
  }

  findById(matchId: string): Match | null {
    return this.matches.get(matchId) ?? null;
  }

  findAll(): Match[] {
    return Array.from(this.matches.values());
  }
}
