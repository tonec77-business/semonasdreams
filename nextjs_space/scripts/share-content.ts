import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function shareAllContent() {
  console.log('📦 Starting content sharing between john@doe.com and atone1977@yahoo.com...');

  // Find both users
  const johnDoe = await prisma.user.findUnique({
    where: { email: 'john@doe.com' },
  });

  const admin = await prisma.user.findUnique({
    where: { email: 'atone1977@yahoo.com' },
  });

  if (!johnDoe || !admin) {
    console.error('❌ Could not find one or both users');
    console.log('John Doe found:', !!johnDoe);
    console.log('Admin found:', !!admin);
    return;
  }

  console.log(`✅ Found users: ${johnDoe.name || johnDoe.email} and ${admin.name || admin.email}`);

  // Create friendship in both directions
  console.log('\n🤝 Creating friendship...');
  await prisma.friendship.upsert({
    where: {
      userId_friendId: {
        userId: johnDoe.id,
        friendId: admin.id,
      },
    },
    create: {
      userId: johnDoe.id,
      friendId: admin.id,
      status: 'accepted',
    },
    update: {
      status: 'accepted',
    },
  });

  await prisma.friendship.upsert({
    where: {
      userId_friendId: {
        userId: admin.id,
        friendId: johnDoe.id,
      },
    },
    create: {
      userId: admin.id,
      friendId: johnDoe.id,
      status: 'accepted',
    },
    update: {
      status: 'accepted',
    },
  });
  console.log('✅ Friendship established!');

  // Get all of John Doe's books
  const books = await prisma.book.findMany({
    where: { userId: johnDoe.id },
  });
  console.log(`\n📚 Found ${books.length} books to share`);

  // Share each book
  for (const book of books) {
    await prisma.sharedContent.upsert({
      where: {
        id: `share_book_${book.id}_${admin.id}`,
      },
      create: {
        id: `share_book_${book.id}_${admin.id}`,
        sharerId: johnDoe.id,
        receiverId: admin.id,
        contentType: 'book',
        contentId: book.id,
        message: `Check out "${book.title}" - thought you might enjoy it!`,
      },
      update: {},
    });
    console.log(`  ✔ Shared book: ${book.title}`);
  }

  // Get all of John Doe's projects
  const projects = await prisma.project.findMany({
    where: { userId: johnDoe.id },
    include: { book: true },
  });
  console.log(`\n🎬 Found ${projects.length} projects to share`);

  // Share each project
  for (const project of projects) {
    await prisma.sharedContent.upsert({
      where: {
        id: `share_project_${project.id}_${admin.id}`,
      },
      create: {
        id: `share_project_${project.id}_${admin.id}`,
        sharerId: johnDoe.id,
        receiverId: admin.id,
        contentType: 'project',
        contentId: project.id,
        message: `Here's my video project for "${project.title}" from ${project.book?.title || 'my book'}!`,
      },
      update: {},
    });
    console.log(`  ✔ Shared project: ${project.title}`);
  }

  // Send a welcome message
  console.log('\n💬 Sending welcome message...');
  await prisma.message.create({
    data: {
      senderId: johnDoe.id,
      receiverId: admin.id,
      content: `Hey! 👋 I've shared all my books and video projects with you. Check out "The Golden Hummingbird" - it's a magical story about following your dreams! Let me know what you think. ✨`,
    },
  });
  console.log('✅ Welcome message sent!');

  console.log('\n🎉 Content sharing complete!');
  console.log(`   Total books shared: ${books.length}`);
  console.log(`   Total projects shared: ${projects.length}`);
  console.log(`   Friendship: ACTIVE`);
}

shareAllContent()
  .catch((e) => {
    console.error('Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
