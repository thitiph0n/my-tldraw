import { users } from './db';
import { getDbFromContext } from './db-utils';

export async function seedDatabase() {
  try {
    // Check if development user exists
    const db = getDbFromContext();
    const existingUsers = await db.select().from(users).limit(1);

    if (existingUsers.length === 0) {
      // Insert development user
      await db.insert(users).values({
        id: 'dev-user-1',
        email: 'dev@example.com',
        name: 'Development User',
        image: null,
        emailVerified: null,
        createdAt: new Date(),
      });
      console.log('✅ Development user seeded');
    } else {
      console.log('✅ Database already seeded');
    }
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  }
}
