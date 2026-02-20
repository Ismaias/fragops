import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { KillEventOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/kill-event.orm-entity';
import { MatchPlayerOrmEntity } from '@/modules/matches/infra/persistence/typeorm/entities/match-player.orm-entity';

@Entity({ name: 'players' })
@Unique('uq_players_nickname_normalized', ['nicknameNormalized'])
export class PlayerOrmEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'nickname', type: 'varchar', length: 80 })
  nickname!: string;

  @Column({ name: 'nickname_normalized', type: 'varchar', length: 80 })
  nicknameNormalized!: string;

  @OneToMany(() => MatchPlayerOrmEntity, (matchPlayer) => matchPlayer.player)
  matchPlayers!: MatchPlayerOrmEntity[];

  @OneToMany(() => KillEventOrmEntity, (killEvent) => killEvent.killerPlayer)
  killerKillEvents!: KillEventOrmEntity[];

  @OneToMany(() => KillEventOrmEntity, (killEvent) => killEvent.victimPlayer)
  victimKillEvents!: KillEventOrmEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
