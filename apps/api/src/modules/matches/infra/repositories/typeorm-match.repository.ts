import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { Match } from '@/modules/matches/domain/entities/match.entity';
import { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';
import { MatchKillEventSnapshot, MatchStatus } from '@/modules/matches/domain/types/match-snapshot';
import {
  KillEventOrmEntity,
  MatchOrmEntity,
  MatchPlayerOrmEntity,
  MatchStatusOrm,
  PlayerOrmEntity,
} from '@/modules/matches/infra/persistence/typeorm/entities';

@Injectable()
export class TypeOrmMatchRepository implements IMatchRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async upsertMany(matches: Match[]): Promise<void> {
    if (matches.length === 0) {
      return;
    }

    await this.dataSource.transaction(async (manager) => {
      const matchSnapshots = matches.map((match) => ({
        match,
        snapshot: match.toSnapshot(),
      }));
      const externalMatchIds = matchSnapshots.map(
        ({ snapshot }) => snapshot.matchId,
      );

      const existingMatches = await manager.find(MatchOrmEntity, {
        where: { externalMatchId: In(externalMatchIds) },
        select: { id: true },
      });

      if (existingMatches.length > 0) {
        await manager.delete(
          MatchOrmEntity,
          existingMatches.map(({ id }) => id),
        );
      }

      const uniqueNicknames = collectUniqueNicknames(matches);
      const playerIdByNormalizedNickname = new Map<string, string>();

      if (uniqueNicknames.length > 0) {
        const normalizedNicknames = uniqueNicknames.map((nickname) =>
          normalizeNickname(nickname),
        );
        const existingPlayers = await manager.find(PlayerOrmEntity, {
          where: { nicknameNormalized: In(normalizedNicknames) },
        });
        const existingNormalizedNicknames = new Set(
          existingPlayers.map((player) => player.nicknameNormalized),
        );
        const playersToInsert = uniqueNicknames.filter(
          (nickname) =>
            !existingNormalizedNicknames.has(normalizeNickname(nickname)),
        );

        if (playersToInsert.length > 0) {
          await manager
            .createQueryBuilder()
            .insert()
            .into(PlayerOrmEntity)
            .values(
              playersToInsert.map((nickname) => ({
                nickname,
                nicknameNormalized: normalizeNickname(nickname),
              })),
            )
            .execute();
        }

        const persistedPlayers = await manager.find(PlayerOrmEntity, {
          where: { nicknameNormalized: In(normalizedNicknames) },
        });

        for (const player of persistedPlayers) {
          playerIdByNormalizedNickname.set(player.nicknameNormalized, player.id);
        }
      }

      for (const { match, snapshot } of matchSnapshots) {
        const matchResult = await manager.insert(MatchOrmEntity, {
          externalMatchId: snapshot.matchId,
          startedAt: new Date(snapshot.startedAt),
          endedAt: new Date(snapshot.endedAt),
          status: toOrmStatus(snapshot.status),
          invalidReason: snapshot.invalidReason ?? null,
        });
        const persistedMatchId = matchResult.identifiers[0]?.id as string | undefined;

        if (!persistedMatchId) {
          throw new Error(`Unable to persist match ${snapshot.matchId}.`);
        }

        const matchPlayerRows = snapshot.players
          .map((player) => {
            const playerId = playerIdByNormalizedNickname.get(normalizeNickname(player.nickname));

            if (!playerId) {
              throw new Error(`Unable to resolve player "${player.nickname}" while persisting match players.`);
            }

            return {
              matchId: persistedMatchId,
              playerId,
              frags: player.frags,
              deaths: player.deaths,
              score: player.score,
            };
          })
          .filter(Boolean);

        if (matchPlayerRows.length > 0) {
          await manager.insert(MatchPlayerOrmEntity, matchPlayerRows);
        }

        const killEventRows = match
          .getKillEvents()
          .map((event) => {
            const victimPlayerId = playerIdByNormalizedNickname.get(normalizeNickname(event.victimNickname));

            if (!victimPlayerId) {
              throw new Error(`Unable to resolve victim "${event.victimNickname}" while persisting kill events.`);
            }

            const killerPlayerId = event.killerNickname
              ? playerIdByNormalizedNickname.get(normalizeNickname(event.killerNickname)) ?? null
              : null;

            return {
              matchId: persistedMatchId,
              occurredAt: new Date(event.occurredAt),
              killerPlayerId,
              victimPlayerId,
              weapon: event.weapon,
              cause: event.cause,
              isWorldKill: event.isWorldKill,
              isFriendlyFire: event.isFriendlyFire,
            };
          })
          .filter(Boolean);

        if (killEventRows.length > 0) {
          await manager.insert(KillEventOrmEntity, killEventRows);
        }
      }
    });
  }

  async findById(matchId: string): Promise<Match | null> {
    const repository = this.dataSource.getRepository(MatchOrmEntity);
    const persistedMatch = await repository.findOne({
      where: { externalMatchId: matchId },
      relations: {
        matchPlayers: { player: true },
        killEvents: { killerPlayer: true, victimPlayer: true },
      },
    });

    if (!persistedMatch) {
      return null;
    }

    return toDomainMatch(persistedMatch);
  }

  async findAll(): Promise<Match[]> {
    const repository = this.dataSource.getRepository(MatchOrmEntity);
    const persistedMatches = await repository.find({
      relations: {
        matchPlayers: { player: true },
      },
    });

    return persistedMatches.map((persistedMatch) => toDomainMatch(persistedMatch));
  }
}

function toDomainMatch(match: MatchOrmEntity): Match {
  const players = (match.matchPlayers ?? []).map((matchPlayer) => ({
    nickname: matchPlayer.player.nickname,
    frags: matchPlayer.frags,
    deaths: matchPlayer.deaths,
    score: matchPlayer.score,
  }));

  const killEvents: MatchKillEventSnapshot[] = (match.killEvents ?? []).map((killEvent) => ({
    occurredAt: killEvent.occurredAt.toISOString(),
    killerNickname: killEvent.killerPlayer?.nickname ?? null,
    victimNickname: killEvent.victimPlayer.nickname,
    weapon: killEvent.weapon,
    cause: killEvent.cause,
    isWorldKill: killEvent.isWorldKill,
    isFriendlyFire: killEvent.isFriendlyFire,
  }));

  return Match.rehydrate({
    matchId: match.externalMatchId,
    startedAt: match.startedAt,
    endedAt: match.endedAt,
    status: toDomainStatus(match.status),
    invalidReason: match.invalidReason ?? undefined,
    players,
    killEvents,
  });
}

function toOrmStatus(status: MatchStatus): MatchStatusOrm {
  return status === 'valid' ? MatchStatusOrm.VALID : MatchStatusOrm.INVALID;
}

function toDomainStatus(status: MatchStatusOrm): MatchStatus {
  return status === MatchStatusOrm.VALID ? 'valid' : 'invalid';
}

function normalizeNickname(value: string): string {
  return value.trim().toLowerCase();
}

function collectUniqueNicknames(matches: Match[]): string[] {
  const nicknameByNormalized = new Map<string, string>();

  for (const match of matches) {
    for (const player of match.toSnapshot().players) {
      const normalizedNickname = normalizeNickname(player.nickname);

      if (!nicknameByNormalized.has(normalizedNickname)) {
        nicknameByNormalized.set(normalizedNickname, player.nickname);
      }
    }
  }

  return Array.from(nicknameByNormalized.values());
}
