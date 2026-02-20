import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MatchOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/match.orm-entity';
import { PlayerOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/player.orm-entity';

@Entity({ name: 'kill_events' })
@Index('idx_kill_events_match_occurred_at', ['matchId', 'occurredAt'])
@Index('idx_kill_events_killer_player_id', ['killerPlayerId'])
@Index('idx_kill_events_victim_player_id', ['victimPlayerId'])
export class KillEventOrmEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'match_id', type: 'uuid' })
  matchId!: string;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt!: Date;

  @Column({ name: 'killer_player_id', type: 'uuid', nullable: true })
  killerPlayerId!: string | null;

  @Column({ name: 'victim_player_id', type: 'uuid' })
  victimPlayerId!: string;

  @ManyToOne(() => MatchOrmEntity, (match) => match.killEvents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'match_id' })
  match!: MatchOrmEntity;

  @ManyToOne(() => PlayerOrmEntity, (player) => player.killerKillEvents, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'killer_player_id' })
  killerPlayer!: PlayerOrmEntity | null;

  @ManyToOne(() => PlayerOrmEntity, (player) => player.victimKillEvents, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'victim_player_id' })
  victimPlayer!: PlayerOrmEntity;

  @Column({ name: 'weapon', type: 'varchar', length: 50, nullable: true })
  weapon!: string | null;

  @Column({ name: 'cause', type: 'varchar', length: 50, nullable: true })
  cause!: string | null;

  @Column({ name: 'is_world_kill', type: 'boolean', default: false })
  isWorldKill!: boolean;

  @Column({ name: 'is_friendly_fire', type: 'boolean', default: false })
  isFriendlyFire!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
