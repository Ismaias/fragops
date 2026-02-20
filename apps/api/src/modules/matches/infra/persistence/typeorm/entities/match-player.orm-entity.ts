import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { MatchOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/match.orm-entity';
import { PlayerOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/player.orm-entity';

@Entity({ name: 'match_players' })
@Unique('uq_match_players_match_player', ['matchId', 'playerId'])
@Index('idx_match_players_match_id', ['matchId'])
@Index('idx_match_players_player_id', ['playerId'])
export class MatchPlayerOrmEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'match_id', type: 'uuid' })
  matchId!: string;

  @Column({ name: 'player_id', type: 'uuid' })
  playerId!: string;

  @ManyToOne(() => MatchOrmEntity, (match) => match.matchPlayers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'match_id' })
  match!: MatchOrmEntity;

  @ManyToOne(() => PlayerOrmEntity, (player) => player.matchPlayers, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'player_id' })
  player!: PlayerOrmEntity;

  @Column({ name: 'frags', type: 'int', default: 0 })
  frags!: number;

  @Column({ name: 'deaths', type: 'int', default: 0 })
  deaths!: number;

  @Column({ name: 'score', type: 'int', default: 0 })
  score!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
