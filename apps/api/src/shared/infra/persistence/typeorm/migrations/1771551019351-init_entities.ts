import { MigrationInterface, QueryRunner } from "typeorm";

export class InitEntities1771551019351 implements MigrationInterface {
    name = 'InitEntities1771551019351'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
        await queryRunner.query(`
            CREATE TABLE "match_players" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "match_id" uuid NOT NULL,
                "player_id" uuid NOT NULL,
                "frags" integer NOT NULL DEFAULT '0',
                "deaths" integer NOT NULL DEFAULT '0',
                "score" integer NOT NULL DEFAULT '0',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "uq_match_players_match_player" UNIQUE ("match_id", "player_id"),
                CONSTRAINT "PK_ad88db39fec4c7425084267fb20" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_match_players_player_id" ON "match_players" ("player_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_match_players_match_id" ON "match_players" ("match_id")
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."matches_status_enum" AS ENUM('valid', 'invalid')
        `);
        await queryRunner.query(`
            CREATE TABLE "matches" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "external_match_id" character varying(32) NOT NULL,
                "started_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "ended_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "status" "public"."matches_status_enum" NOT NULL,
                "invalid_reason" character varying(100),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "uq_matches_external_match_id" UNIQUE ("external_match_id"),
                CONSTRAINT "PK_8a22c7b2e0828988d51256117f4" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "kill_events" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "match_id" uuid NOT NULL,
                "occurred_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "killer_player_id" uuid,
                "victim_player_id" uuid NOT NULL,
                "weapon" character varying(50),
                "cause" character varying(50),
                "is_world_kill" boolean NOT NULL DEFAULT false,
                "is_friendly_fire" boolean NOT NULL DEFAULT false,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_56ae9a7f87467862a99b324a5fa" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_kill_events_victim_player_id" ON "kill_events" ("victim_player_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_kill_events_killer_player_id" ON "kill_events" ("killer_player_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_kill_events_match_occurred_at" ON "kill_events" ("match_id", "occurred_at")
        `);
        await queryRunner.query(`
            CREATE TABLE "players" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "nickname" character varying(80) NOT NULL,
                "nickname_normalized" character varying(80) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "uq_players_nickname_normalized" UNIQUE ("nickname_normalized"),
                CONSTRAINT "PK_de22b8fdeee0c33ab55ae71da3b" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."imported_files_status_enum" AS ENUM('processed', 'skipped', 'failed')
        `);
        await queryRunner.query(`
            CREATE TABLE "imported_files" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "file_name" character varying(255) NOT NULL,
                "file_hash" character(64) NOT NULL,
                "size_bytes" integer NOT NULL,
                "status" "public"."imported_files_status_enum" NOT NULL,
                "processed_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "uq_imported_files_file_hash" UNIQUE ("file_hash"),
                CONSTRAINT "PK_0f84023c09f8e4f953d125c880c" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "match_players"
            ADD CONSTRAINT "FK_065584e9a7b86a9ad63180af39e" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "match_players"
            ADD CONSTRAINT "FK_4976f49b9d06b2c073cf438992d" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "kill_events"
            ADD CONSTRAINT "FK_0ebd42a793447e4f28345419c06" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "kill_events"
            ADD CONSTRAINT "FK_53a499b9f760082c8909cb10bfd" FOREIGN KEY ("killer_player_id") REFERENCES "players"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "kill_events"
            ADD CONSTRAINT "FK_fb65d251f924719f92a756f4492" FOREIGN KEY ("victim_player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "kill_events" DROP CONSTRAINT "FK_fb65d251f924719f92a756f4492"
        `);
        await queryRunner.query(`
            ALTER TABLE "kill_events" DROP CONSTRAINT "FK_53a499b9f760082c8909cb10bfd"
        `);
        await queryRunner.query(`
            ALTER TABLE "kill_events" DROP CONSTRAINT "FK_0ebd42a793447e4f28345419c06"
        `);
        await queryRunner.query(`
            ALTER TABLE "match_players" DROP CONSTRAINT "FK_4976f49b9d06b2c073cf438992d"
        `);
        await queryRunner.query(`
            ALTER TABLE "match_players" DROP CONSTRAINT "FK_065584e9a7b86a9ad63180af39e"
        `);
        await queryRunner.query(`
            DROP TABLE "imported_files"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."imported_files_status_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "players"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_kill_events_match_occurred_at"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_kill_events_killer_player_id"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_kill_events_victim_player_id"
        `);
        await queryRunner.query(`
            DROP TABLE "kill_events"
        `);
        await queryRunner.query(`
            DROP TABLE "matches"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."matches_status_enum"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_match_players_match_id"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."idx_match_players_player_id"
        `);
        await queryRunner.query(`
            DROP TABLE "match_players"
        `);
    }

}
