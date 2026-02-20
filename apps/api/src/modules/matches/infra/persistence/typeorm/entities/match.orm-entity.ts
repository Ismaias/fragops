import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { KillEventOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/kill-event.orm-entity';
import { MatchPlayerOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/match-player.orm-entity';

export enum MatchStatusOrm {
  VALID = 'valid',
  INVALID = 'invalid',
}

@Entity({ name: 'matches' })
@Unique('uq_matches_external_match_id', ['externalMatchId'])
export class MatchOrmEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'external_match_id', type: 'varchar', length: 32 })
  externalMatchId!: string;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt!: Date;

  @Column({ name: 'ended_at', type: 'timestamptz' })
  endedAt!: Date;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MatchStatusOrm,
  })
  status!: MatchStatusOrm;

  @Column({ name: 'invalid_reason', type: 'varchar', length: 100, nullable: true })
  invalidReason!: string | null;

  @OneToMany(() => MatchPlayerOrmEntity, (matchPlayer) => matchPlayer.match)
  matchPlayers!: MatchPlayerOrmEntity[];

  @OneToMany(() => KillEventOrmEntity, (killEvent) => killEvent.match)
  killEvents!: KillEventOrmEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
