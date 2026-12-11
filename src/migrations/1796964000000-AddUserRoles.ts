import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserRoles1796964000000 implements MigrationInterface {
    name = 'AddUserRoles1796964000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim();
        if (!adminEmail) {
            throw new Error('Set INITIAL_ADMIN_EMAIL to an existing account before migrating');
        }

        const matchingUsers: Array<{ id: number }> = await queryRunner.query(
            'SELECT `id` FROM `users` WHERE LOWER(`email`) = LOWER(?) LIMIT 1',
            [adminEmail]
        );
        if (matchingUsers.length === 0) {
            throw new Error('INITIAL_ADMIN_EMAIL must match an existing user account');
        }

        await queryRunner.query(
            "ALTER TABLE `users` ADD `role` enum('admin', 'user') NOT NULL DEFAULT 'user'"
        );
        await queryRunner.query(
            "UPDATE `users` SET `role` = 'admin' WHERE `id` = ?",
            [matchingUsers[0].id]
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('ALTER TABLE `users` DROP COLUMN `role`');
    }
}
