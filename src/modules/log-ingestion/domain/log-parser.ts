import { Match } from '@/modules/matches/domain/entities/match.entity';

export interface ParseResult {
  matches: Match[];
  matchesProcessed: number;
  matchesInvalid: number;
}

const NEW_MATCH_REGEX = /^(?<date>\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}) - New match (?<matchId>\d+) has started$/;
const MATCH_END_REGEX = /^(?<date>\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}) - Match (?<matchId>\d+) has ended$/;
const PLAYER_KILL_REGEX =
  /^(?<date>\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}) - (?<killer>.+) killed (?<victim>.+) using (?<weapon>.+)$/;
const WORLD_KILL_REGEX =
  /^(?<date>\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}) - <WORLD> killed (?<victim>.+) by (?<cause>.+)$/;

export function parseLogContent(content: string): ParseResult {
  return new LogParser().parse(content);
}

function parseLogDate(rawDate: string): Date {
  const [datePart, timePart] = rawDate.split(' ');
  const [day, month, year] = datePart.split('/').map(Number);
  const [hours, minutes, seconds] = timePart.split(':').map(Number);

  return new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
}

class LogParser {
  private currentMatch: Match | null = null;
  private readonly matches: Match[] = [];

  parse(content: string): ParseResult {
    const lines = content.split(/\r?\n/);

    for (const rawLine of lines) {
      this.processLine(rawLine.trim());
    }

    if (this.currentMatch) {
      this.currentMatch.forceClose('missing_match_end');
      this.matches.push(this.currentMatch);
      this.currentMatch = null;
    }

    const matchesProcessed = this.matches.filter((match) => match.isValid()).length;

    return {
      matches: this.matches,
      matchesProcessed,
      matchesInvalid: this.matches.length - matchesProcessed,
    };
  }

  private processLine(line: string): void {
    if (line.length === 0) {
      return;
    }

    const startMatch = line.match(NEW_MATCH_REGEX);
    if (startMatch?.groups) {
      this.startMatch(startMatch.groups.matchId, startMatch.groups.date);
      return;
    }

    if (!this.currentMatch) {
      return;
    }

    const endMatch = line.match(MATCH_END_REGEX);
    if (endMatch?.groups) {
      this.currentMatch.close(endMatch.groups.matchId, parseLogDate(endMatch.groups.date));
      this.matches.push(this.currentMatch);
      this.currentMatch = null;
      return;
    }

    const playerKill = line.match(PLAYER_KILL_REGEX);
    if (playerKill?.groups) {
      this.currentMatch.registerPlayerKill(
        playerKill.groups.killer,
        playerKill.groups.victim,
        parseLogDate(playerKill.groups.date),
        playerKill.groups.weapon,
      );
      return;
    }

    const worldKill = line.match(WORLD_KILL_REGEX);
    if (worldKill?.groups) {
      this.currentMatch.registerWorldKill(
        worldKill.groups.victim,
        parseLogDate(worldKill.groups.date),
        worldKill.groups.cause,
      );
    }
  }

  private startMatch(matchId: string, startedAt: string): void {
    if (this.currentMatch) {
      this.currentMatch.forceClose('missing_match_end');
      this.matches.push(this.currentMatch);
    }

    this.currentMatch = Match.start(matchId, parseLogDate(startedAt));
  }
}
