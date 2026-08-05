import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuditLogs1785900000000 implements MigrationInterface {
  name = 'CreateAuditLogs1785900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "action" character varying(64) NOT NULL,
        "entity_type" character varying(64) NOT NULL,
        "entity_id" character varying(64) NOT NULL,
        "entity_label" character varying(255),
        "actor_id" character varying(64),
        "actor_name" character varying(255),
        "actor_email" character varying(255),
        "previous_value" jsonb,
        "new_value" jsonb,
        "metadata" jsonb,
        "ip_address" character varying,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id")
      )`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_entity_type_entity_id" ON "audit_logs" ("entity_type", "entity_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_actor_id" ON "audit_logs" ("actor_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_action" ON "audit_logs" ("action")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_created_at" ON "audit_logs" ("created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "audit_logs"`);
  }
}
