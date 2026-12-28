require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const part1 = require('./flagship-guides-part1');
const part2 = require('./flagship-guides-part2');

const ALL_GUIDES = [...part1, ...part2];

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const col = mongoose.connection.collection('blogposts');

  const flagshipSlugs = [];
  for (const g of ALL_GUIDES) {
    flagshipSlugs.push(g.slug);
    const contentJson = JSON.stringify({
      title: g.title,
      metaTitle: g.metaTitle,
      metaDescription: g.metaDescription,
      directAnswer: g.directAnswer,
      tripSnapshot: g.tripSnapshot,
      keyTakeaways: g.keyTakeaways,
      sections: g.sections,
      sources: g.sources,
      lastVerified: g.lastVerified,
    });

    const res = await col.updateOne(
      { slug: g.slug },
      {
        $set: {
          title: g.title,
          metaTitle: g.metaTitle,
          metaDescription: g.metaDescription,
          content: contentJson,
          faqs: g.faqs,
          readingTime: g.readingTime,
          author: 'Majid Khan',
          isPublished: true,
          updatedAt: new Date(),
        },
      }
    );
    console.log(`Updated [${g.slug}] matched=${res.matchedCount} modified=${res.modifiedCount}`);
  }

  // Unpublish remaining unedited AI-generated posts so AdSense only sees human-edited guides
  const unpubRes = await col.updateMany(
    { slug: { $nin: flagshipSlugs }, isPublished: true },
    { $set: { isPublished: false, updatedAt: new Date() } }
  );
  console.log(`Set ${unpubRes.modifiedCount} unedited AI posts to isPublished=false`);

  const publishedCount = await col.countDocuments({ isPublished: true });
  console.log(`Total live published blog posts now: ${publishedCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
