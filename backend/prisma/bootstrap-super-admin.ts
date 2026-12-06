import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
	const email = (process.env.SUPER_ADMIN_EMAIL?.trim() || process.env.SEED_SUPERADMIN_EMAIL?.trim())?.toLowerCase();
	const name = process.env.SUPER_ADMIN_NAME?.trim() || process.env.SEED_SUPERADMIN_NAME?.trim() || 'Store Super Admin';
	const password = process.env.SUPER_ADMIN_PASSWORD || process.env.SEED_SUPERADMIN_PASSWORD;

	if (!email || !password || password.length < 10 || password.length > 128) {
		throw new Error('Set SUPER_ADMIN_EMAIL (or SEED_SUPERADMIN_EMAIL) and a 10-128 character SUPER_ADMIN_PASSWORD (or SEED_SUPERADMIN_PASSWORD) before bootstrapping.');
	}

	const existing = await prisma.user.findUnique({ where: { email }, select: { role: true } });
	if (existing) {
		if (existing.role !== 'SUPER_ADMIN') {
			throw new Error(`An account for ${email} already exists with role ${existing.role}; no account or password was changed.`);
		}
		await prisma.user.update({ where: { email }, data: { name } });
		console.info(`The super-admin account for ${email} already exists; its name was synchronized.`);
		return;
	}

	await prisma.user.create({
		data: {
			email,
			name,
			role: 'SUPER_ADMIN',
			passwordHash: await bcrypt.hash(password, 12)
		}
	});

	console.info(`Created the super-admin account for ${email}.`);
}

main()
	.catch((error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
