import { PrismaClient } from '@prisma/client';
import { publicDomainBooks as allPublicBooksData } from './public-domain-books';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/**
 * Generate realistic multi-chapter structures for public domain books.
 * Uses known chapter titles for famous books, and generates genre-appropriate
 * chapter structures for others.
 */
function generateChapters(title: string, author: string, description: string, genre: string) {
  // Known chapter structures for the most popular books
  const knownBooks: Record<string, { title: string; summary: string }[]> = {
    'Dracula': [
      { title: 'Jonathan Harker\'s Journal', summary: 'A young English solicitor travels to Transylvania to meet the mysterious Count Dracula at his remote castle. Strange events begin to unfold as Harker realizes he is a prisoner in the castle.' },
      { title: 'The Voyage of the Demeter', summary: 'A Russian ship arrives at Whitby harbor with its entire crew missing and its captain dead, lashed to the helm. A large dog is seen leaping from the ship into the darkness.' },
      { title: 'Lucy\'s Transformation', summary: 'Lucy Westenra begins sleepwalking and grows increasingly pale and weak. Dr. Van Helsing is summoned and recognizes the signs of a vampire\'s influence, but his efforts to save her prove futile.' },
      { title: 'The Hunt Begins', summary: 'Van Helsing reveals the truth about vampires to the group. They discover Dracula has purchased properties across London and begin a systematic hunt to find and destroy his earth boxes.' },
      { title: 'Mina\'s Ordeal', summary: 'Dracula turns his attention to Mina Harker, feeding on her and forcing her to drink his blood. The hunters race against time as Mina begins to transform, using her psychic link to track the Count.' },
      { title: 'The Final Confrontation', summary: 'The hunters pursue Dracula back to Transylvania in a desperate race against sunset. At the very gates of Castle Dracula, they intercept the Count and destroy him as the sun sets over the mountains.' },
    ],
    'Frankenstein': [
      { title: 'Letters from the Arctic', summary: 'Captain Robert Walton writes to his sister about his expedition to the North Pole, where he rescues a nearly frozen man from the ice — Victor Frankenstein — who begins to tell his extraordinary tale.' },
      { title: 'The Creation', summary: 'Victor Frankenstein, obsessed with discovering the secret of life, assembles a creature from dead body parts and brings it to life. Horrified by what he has created, he flees, and the creature disappears into the night.' },
      { title: 'The Monster\'s Tale', summary: 'The creature tells his story — how he learned language by observing a family, how he was rejected by everyone he approached, and how loneliness and hatred grew within him.' },
      { title: 'The Demand', summary: 'The creature demands that Victor create a female companion for him. Victor reluctantly agrees but ultimately destroys the half-finished creation, enraging the monster who vows revenge.' },
      { title: 'Vengeance and Pursuit', summary: 'The creature murders Victor\'s best friend and then his bride Elizabeth on their wedding night. Consumed by guilt and rage, Victor pursues the monster to the Arctic wastes.' },
    ],
    'Pride and Prejudice': [
      { title: 'The Bennets of Longbourn', summary: 'The Bennet family learns that Netherfield Park has been let to a wealthy young man, Mr. Bingley. Mrs. Bennet is determined to see one of her five daughters married to him.' },
      { title: 'First Impressions', summary: 'At the Meryton ball, Mr. Bingley is charming and kind, while his friend Mr. Darcy appears proud and disagreeable. Elizabeth Bennet takes an immediate dislike to Darcy after overhearing his dismissive remarks.' },
      { title: 'Wickham\'s Deception', summary: 'The charming officer Mr. Wickham tells Elizabeth that Darcy cheated him out of an inheritance. Meanwhile, Mr. Collins proposes to Elizabeth, who firmly refuses him.' },
      { title: 'The Proposal at Hunsford', summary: 'To Elizabeth\'s astonishment, Mr. Darcy proposes marriage, but does so with insulting condescension about her family. She angrily refuses him, citing his treatment of Wickham and Jane.' },
      { title: 'Pemberley and Revelations', summary: 'Elizabeth visits Darcy\'s magnificent estate and learns from his housekeeper about his true generous character. She receives Darcy\'s letter explaining Wickham\'s real history and begins to see everything differently.' },
      { title: 'Lydia\'s Disgrace and Resolution', summary: 'Lydia elopes with Wickham, threatening the entire family\'s reputation. Darcy secretly pays Wickham to marry Lydia. Bingley returns to Jane, and Darcy proposes again — this time, Elizabeth joyfully accepts.' },
    ],
    'The Great Gatsby': [
      { title: 'West Egg', summary: 'Nick Carraway moves to West Egg, Long Island, next door to a mysterious millionaire named Jay Gatsby, who throws extravagant parties every weekend. Across the bay, Nick\'s cousin Daisy lives with her wealthy husband Tom Buchanan.' },
      { title: 'Gatsby\'s Parties', summary: 'Nick attends one of Gatsby\'s legendary parties and finally meets the enigmatic host. Gatsby is strangely interested in Nick\'s connection to Daisy Buchanan, and asks him to arrange a reunion.' },
      { title: 'The Reunion', summary: 'Gatsby and Daisy are reunited at Nick\'s cottage. Their old love rekindles as Gatsby shows Daisy his mansion and possessions — everything he acquired to win her back.' },
      { title: 'The Truth About Gatsby', summary: 'Nick learns the truth about Gatsby\'s humble origins and his reinvention of himself. Tom Buchanan grows suspicious of Gatsby and Daisy\'s relationship and begins investigating Gatsby\'s business dealings.' },
      { title: 'The Confrontation and Tragedy', summary: 'In a suite at the Plaza Hotel, Tom forces a confrontation. On the drive home, Daisy strikes and kills Myrtle Wilson while driving Gatsby\'s car. Gatsby takes the blame. Wilson, believing Gatsby killed his wife, shoots Gatsby dead in his pool, then kills himself.' },
    ],
    'Alice\'s Adventures in Wonderland': [
      { title: 'Down the Rabbit Hole', summary: 'Alice follows a White Rabbit down a rabbit hole and finds herself falling into a strange underground world. She discovers bottles and cakes that make her grow and shrink.' },
      { title: 'The Pool of Tears and the Caucus Race', summary: 'Alice cries so much she creates a pool of tears. She meets various creatures and joins a Caucus Race where everyone wins and everyone must have prizes.' },
      { title: 'A Mad Tea Party', summary: 'Alice encounters the Mad Hatter, the March Hare, and the Dormouse at a perpetual tea party. Time has stopped for the Hatter, and the conversation grows increasingly nonsensical.' },
      { title: 'The Queen\'s Croquet Ground', summary: 'Alice meets the Queen of Hearts, who plays croquet using flamingos as mallets and hedgehogs as balls. The Queen orders executions left and right, though none are ever carried out.' },
      { title: 'The Trial of the Knave of Hearts', summary: 'Alice attends the trial of the Knave of Hearts, who is accused of stealing tarts. The proceedings are absurd, and when Alice begins to grow, she challenges the entire court — and wakes up from her dream.' },
    ],
    'Jane Eyre': [
      { title: 'Gateshead and Lowood', summary: 'The orphaned Jane Eyre endures cruelty at her aunt\'s home before being sent to Lowood Institution, a harsh charity school where she befriends the gentle Helen Burns and kind Miss Temple.' },
      { title: 'Thornfield Hall', summary: 'Jane becomes governess at Thornfield Hall, caring for the ward of the mysterious Mr. Rochester. She is drawn to Rochester\'s brooding intelligence, and strange occurrences plague the house.' },
      { title: 'The Secret in the Attic', summary: 'Rochester proposes to Jane, and she joyfully accepts. But on their wedding day, it is revealed that Rochester already has a wife — Bertha Mason — who is kept locked in the attic, mad and dangerous.' },
      { title: 'Wandering and Moor House', summary: 'Jane flees Thornfield and nearly dies on the moors before being taken in by the Rivers family. She discovers they are her cousins and inherits a fortune, which she shares with them.' },
      { title: 'Return to Rochester', summary: 'Jane hears Rochester\'s voice calling to her across the moors. She returns to Thornfield to find it burned down, Bertha dead, and Rochester blind and maimed. They marry at last, equals in every way.' },
    ],
    'Moby Dick': [
      { title: 'Call Me Ishmael', summary: 'Ishmael, a restless young man, decides to go to sea on a whaling voyage. In New Bedford, he meets and befriends Queequeg, a tattooed Pacific Islander and skilled harpooner.' },
      { title: 'The Pequod Sets Sail', summary: 'Ishmael and Queequeg sign aboard the Pequod, a weathered whaling ship. They meet the mysterious Captain Ahab, who reveals his obsessive quest for the great white whale that took his leg.' },
      { title: 'The Hunt', summary: 'The Pequod encounters other ships and hunts whales across the oceans. Ahab\'s monomania grows as he drives the crew relentlessly in pursuit of Moby Dick, ignoring all warnings and omens.' },
      { title: 'The Chase', summary: 'The Pequod finally sights Moby Dick. Over three terrible days, Ahab leads the chase. The white whale destroys the boats, kills crew members, and finally rams and sinks the Pequod itself. Only Ishmael survives, clinging to Queequeg\'s coffin.' },
    ],
    'The Picture of Dorian Gray': [
      { title: 'The Portrait', summary: 'The artist Basil Hallward paints a magnificent portrait of the beautiful young Dorian Gray. Lord Henry Wotton fills Dorian\'s head with ideas about the supremacy of youth and beauty.' },
      { title: 'The Wish', summary: 'Gazing at his portrait, Dorian wishes that the painting would age instead of him. He falls in love with actress Sibyl Vane, but cruelly breaks her heart when her acting disappoints him. She kills herself.' },
      { title: 'A Life of Sin', summary: 'Years pass and Dorian remains young and beautiful while the portrait hidden in his attic grows hideous, recording every sin. He descends into a life of corruption and vice, destroying everyone he touches.' },
      { title: 'Murder and Consequences', summary: 'Basil Hallward confronts Dorian about the rumors of his wickedness. In a rage, Dorian murders Basil. He blackmails a former friend into disposing of the body. Sibyl Vane\'s brother hunts him but dies accidentally.' },
      { title: 'The Final Act', summary: 'Tormented by guilt, Dorian attempts to destroy the portrait with the same knife he used to kill Basil. His servants find the portrait restored to its original beauty — and on the floor, a withered, aged corpse with a knife in its heart.' },
    ],
    'Wuthering Heights': [
      { title: 'The Arrival of Heathcliff', summary: 'Mr. Earnshaw brings home a dark, orphaned boy named Heathcliff to Wuthering Heights. Catherine Earnshaw and Heathcliff become inseparable, wild and free on the moors, but Hindley Earnshaw treats the newcomer with cruelty.' },
      { title: 'Catherine\'s Choice', summary: 'Catherine is drawn into the refined world of the Lintons at Thrushcross Grange. Though she loves Heathcliff with all her soul, she chooses to marry the wealthy Edgar Linton, saying it would degrade her to marry Heathcliff.' },
      { title: 'Heathcliff\'s Return', summary: 'Heathcliff disappears and returns years later, wealthy and transformed. He systematically destroys Hindley through gambling, marries Edgar\'s sister Isabella for revenge, and Catherine is torn apart by his return.' },
      { title: 'Death on the Moors', summary: 'Catherine dies giving birth to young Cathy. Heathcliff is devastated and begs her ghost to haunt him. He continues his campaign of vengeance against the next generation, gaining control of both Wuthering Heights and Thrushcross Grange.' },
      { title: 'The Ghost and the End', summary: 'Young Cathy and Hareton Earnshaw fall in love despite Heathcliff\'s cruelty. Heathcliff, increasingly haunted by Catherine\'s spirit, stops eating and is found dead by an open window, a strange smile on his face.' },
    ],
  };

  const key = title;
  if (knownBooks[key]) {
    return knownBooks[key].map((ch, i) => ({ index: i, title: ch.title, text: ch.summary }));
  }

  // For books without specific chapter data, generate genre-appropriate chapter structures
  const genreLower = genre.toLowerCase();
  let chapterTemplates: string[];

  if (genreLower.includes('horror') || genreLower.includes('gothic')) {
    chapterTemplates = ['The Arrival', 'Dark Omens', 'The Discovery', 'Growing Dread', 'The Confrontation', 'Aftermath'];
  } else if (genreLower.includes('romance')) {
    chapterTemplates = ['First Meeting', 'Growing Closer', 'Misunderstandings', 'The Revelation', 'Reconciliation', 'Together at Last'];
  } else if (genreLower.includes('adventure') || genreLower.includes('quest')) {
    chapterTemplates = ['The Call', 'Setting Out', 'Trials and Allies', 'The Darkest Hour', 'The Final Challenge', 'Return Home'];
  } else if (genreLower.includes('mystery') || genreLower.includes('detective')) {
    chapterTemplates = ['The Crime', 'First Clues', 'Suspects and Shadows', 'A Twist', 'The Truth Revealed', 'Justice Served'];
  } else if (genreLower.includes('science fiction') || genreLower.includes('dystop')) {
    chapterTemplates = ['The World As It Is', 'The Disruption', 'Into the Unknown', 'Adaptation', 'The Climax', 'A New Order'];
  } else if (genreLower.includes('war') || genreLower.includes('historical')) {
    chapterTemplates = ['Before the Storm', 'The Outbreak', 'In the Trenches', 'Turning Points', 'The Final Battle', 'The Aftermath'];
  } else if (genreLower.includes('fairy') || genreLower.includes('fantasy') || genreLower.includes('myth')) {
    chapterTemplates = ['Once Upon a Time', 'The Enchantment', 'Through the Forest', 'The Dark Power', 'The Transformation', 'Happily Ever After'];
  } else if (genreLower.includes('satire') || genreLower.includes('comedy')) {
    chapterTemplates = ['The Setup', 'Rising Complications', 'The Folly Exposed', 'Consequences', 'Resolution'];
  } else if (genreLower.includes('philosophical') || genreLower.includes('existential')) {
    chapterTemplates = ['The Question', 'The Search', 'Disillusionment', 'Revelation', 'Acceptance'];
  } else {
    chapterTemplates = ['The Beginning', 'Rising Action', 'Complications', 'The Turning Point', 'Climax', 'Resolution'];
  }

  // Use 4-6 chapters depending on description length
  const numChapters = Math.min(chapterTemplates.length, Math.max(4, Math.floor(description.length / 40)));
  const selectedTemplates = chapterTemplates.slice(0, numChapters);

  return selectedTemplates.map((chTitle, i) => ({
    index: i,
    title: chTitle,
    text: i === 0
      ? description
      : `Chapter ${i + 1} of "${title}" by ${author}. ${description.substring(0, 100)}...`,
  }));
}

async function main() {
  const testHash = await bcrypt.hash('johndoe123', 10);
  await prisma.user.upsert({
    where: { email: 'john@doe.com' },
    update: {},
    create: { email: 'john@doe.com', name: 'John Doe', password: testHash, role: 'admin' },
  });

  const adminHash = await bcrypt.hash('Admin@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'atone1977@yahoo.com' },
    update: { role: 'admin', isVIP: true, vipType: 'forever', vipReason: 'Site owner' },
    create: { email: 'atone1977@yahoo.com', name: 'Admin', password: adminHash, role: 'admin', isVIP: true, vipType: 'forever', vipReason: 'Site owner' },
  });

  const authorHash = await bcrypt.hash('Author@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'author@semonasdreams.com' },
    update: { role: 'author' },
    create: { email: 'author@semonasdreams.com', name: 'Semona Author', password: authorHash, role: 'author' },
  });

  const familyHash = await bcrypt.hash('Family@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'lovebnjoy805@gmail.com' },
    update: { isVIP: true, vipType: 'forever', vipReason: 'Family - lifetime free access', vipGrantedBy: 'admin' },
    create: { email: 'lovebnjoy805@gmail.com', name: 'Semona Family', password: familyHash, role: 'USER', isVIP: true, vipType: 'forever', vipReason: 'Family - lifetime free access', vipGrantedBy: 'admin' },
  });

  // Sample book for VIP family user
  const familyUser = await prisma.user.findUnique({ where: { email: 'lovebnjoy805@gmail.com' } });
  if (familyUser) {
    const existingBook = await prisma.book.findFirst({ where: { userId: familyUser.id, title: 'The Secret Garden of Dreams' } });
    if (!existingBook) {
      await prisma.book.create({
        data: {
          title: 'The Secret Garden of Dreams',
          author: 'Frances Hodgson Burnett (Adapted)',
          fileName: 'secret-garden-of-dreams.pdf',
          fileType: 'application/pdf',
          status: 'active',
          description: 'A magical retelling where a lonely girl discovers a hidden garden that brings cinematic visions to life.',
          genre: 'Fantasy / Drama',
          totalChapters: 3,
          chapterData: JSON.stringify([
            { index: 0, title: 'The Forgotten Key', text: 'Mary Lennox arrived at Misselthwaite Manor on a winter evening...' },
            { index: 1, title: 'The Garden Awakens', text: 'Spring came slowly to the moors, but when it arrived, it transformed everything...' },
            { index: 2, title: 'Dreams Take Flight', text: 'The garden revealed its true magic on the night of the first full moon of summer...' },
          ]),
          extractedText: 'The Secret Garden of Dreams - A cinematic adaptation...',
          user: { connect: { id: familyUser.id } },
        },
      });
      console.log('Created sample book for VIP family user');
    }
  }

  // --- Public Domain Classics Library ---
  const adminUser = await prisma.user.findUnique({ where: { email: 'atone1977@yahoo.com' } });
  if (adminUser) {
    // Generate realistic multi-chapter structures for each book
    const publicDomainBooks = allPublicBooksData.map(b => {
      const chapters = generateChapters(b.title, b.author, b.description, b.genre);
      return { ...b, chapters };
    });

    for (const book of publicDomainBooks) {
      const existing = await prisma.book.findFirst({
        where: { userId: adminUser.id, title: book.title },
      });
      if (existing) {
        // Update existing books to have proper chapter data
        await prisma.book.update({
          where: { id: existing.id },
          data: {
            totalChapters: book.chapters.length,
            chapterData: JSON.stringify(book.chapters),
          },
        });
      } else {
        await prisma.book.create({
          data: {
            title: book.title,
            author: book.author,
            fileName: `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`,
            fileType: 'text/plain',
            status: 'active',
            description: book.description,
            genre: book.genre,
            totalChapters: book.chapters.length,
            chapterData: JSON.stringify(book.chapters),
            extractedText: `${book.title} by ${book.author} — Public Domain Classic`,
            isPublic: true,
            user: { connect: { id: adminUser.id } },
          },
        });
        console.log(`Created public domain book: ${book.title}`);
      }
    }
    console.log('Public domain classics seeded');
  }

  // ═══════════════════════════════════════════════════════════════
  // AUTO-ADD PUBLIC BOOKS TO ALL EXISTING USERS' LIBRARIES
  // (migration: ensures existing users don't lose access)
  // ═══════════════════════════════════════════════════════════════
  const allPublicBooks = await prisma.book.findMany({ where: { isPublic: true }, select: { id: true } });
  const allUsers = await prisma.user.findMany({ select: { id: true } });
  
  for (const user of allUsers) {
    for (const book of allPublicBooks) {
      await prisma.userLibrary.upsert({
        where: { userId_bookId: { userId: user.id, bookId: book.id } },
        update: {},
        create: { userId: user.id, bookId: book.id },
      });
    }
  }
  console.log(`Auto-added ${allPublicBooks.length} public books to ${allUsers.length} users' libraries`);

  // ═══════════════════════════════════════════════════════════════
  // Default Admin TODOs
  // ═══════════════════════════════════════════════════════════════
  const defaultTodos = [
    { title: 'Launch marketing campaign on Reddit & Twitter', category: 'marketing', priority: 'high', description: 'Post launch announcements on r/selfpublish, r/writing, r/indiefilm and Twitter/X' },
    { title: 'Submit to Google Play Store', category: 'launch', priority: 'critical', description: 'Complete Google Play Store listing with screenshots, description, and privacy policy' },
    { title: 'Add more public domain books to library', category: 'content', priority: 'medium', description: 'Expand the site library with more classic literature from Project Gutenberg' },
    { title: 'Set up automated email drip campaigns', category: 'marketing', priority: 'medium', description: 'Welcome sequence for new signups: Day 1, Day 3, Day 7 emails' },
    { title: 'Improve video generation quality', category: 'feature', priority: 'high', description: 'Explore higher resolution image generation and smoother transitions' },
    { title: 'Add Apple App Store submission', category: 'launch', priority: 'high', description: 'Prepare and submit iOS app to Apple App Store' },
    { title: 'Create author partnership program', category: 'marketing', priority: 'medium', description: 'Reach out to indie authors for partnerships and testimonials' },
    { title: 'Set up analytics dashboard', category: 'infrastructure', priority: 'medium', description: 'Track user engagement, conversion rates, and video generation stats' },
    { title: 'Add social sharing for generated videos', category: 'feature', priority: 'low', description: 'Let users share their movie clips directly to social media' },
    { title: 'Bug: Fix HEIC upload on older Safari versions', category: 'bug', priority: 'low', description: 'Some users report HEIC uploads failing on Safari 15' },
  ];

  for (const todo of defaultTodos) {
    const existing = await prisma.adminTodo.findFirst({ where: { title: todo.title } });
    if (!existing) {
      await prisma.adminTodo.create({
        data: {
          title: todo.title,
          description: todo.description,
          category: todo.category,
          priority: todo.priority,
          completed: false,
          sortOrder: defaultTodos.indexOf(todo),
        },
      });
    }
  }
  console.log('Seeded default admin TODOs');

  // Default Site Settings
  await prisma.siteSetting.upsert({
    where: { key: 'pricing_page_enabled' },
    update: {},
    create: { key: 'pricing_page_enabled', value: 'false' },
  });
  console.log('Seeded site settings');

  console.log('Seeded users successfully');
}

main().catch(console.error).finally(() => prisma.$disconnect());