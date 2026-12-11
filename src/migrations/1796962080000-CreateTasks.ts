import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTasks1796962080000 implements MigrationInterface {
    name = 'CreateTasks1796962080000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`tasks\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`title\` varchar(160) NOT NULL,
                \`description\` text NULL,
                \`status\` enum('pending', 'done') NOT NULL DEFAULT 'pending',
                \`priority\` enum('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
                \`dueDate\` datetime NULL,
                \`isActive\` tinyint NOT NULL DEFAULT 1,
                \`userId\` int NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                INDEX \`IDX_tasks_userId\` (\`userId\`),
                PRIMARY KEY (\`id\`),
                CONSTRAINT \`FK_tasks_userId\` FOREIGN KEY (\`userId\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
            ) ENGINE=InnoDB
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DROP TABLE `tasks`');
    }
}
