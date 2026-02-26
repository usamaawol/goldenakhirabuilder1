/**
 * Official Madinah Mushaf Data Downloader
 * 
 * This script downloads the official 604-page Madinah Mushaf mapping
 * from Quran.com API and saves it locally for offline use.
 * 
 * Run: node download-mushaf-data.js
 */

const fs = require('fs');
const https = require('https');

function fetchPage(pageNumber) {
  return new Promise((resolve, reject) => {
    const url = `https://api.quran.com/api/v4/verses/by_page/${pageNumber}?words=false&translations=false&audio=false&tafsirs=false`;
    
    https.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json);
        } catch (error) {
          reject(error);
        }
      });
    }).on('error', (error) => {
      reject(error);
    });
  });
}

async function downloadMushafData() {
  const pages = [];
  
  console.log('📖 Downloading official Madinah Mushaf data from Quran.com API...\n');
  
  for (let page = 1; page <= 604; page++) {
    try {
      const data = await fetchPage(page);
      const verses = data.verses;
      
      if (verses && verses.length > 0) {
        const firstVerse = verses[0];
        const lastVerse = verses[verses.length - 1];
        
        // Extract verse numbers from verse_key (format: "2:142")
        const firstVerseNum = parseInt(firstVerse.verse_key.split(':')[1]);
        const lastVerseNum = parseInt(lastVerse.verse_key.split(':')[1]);
        
        pages.push({
          page: page,
          surah: firstVerse.chapter_id,
          startAyah: firstVerseNum,
          endAyah: lastVerseNum,
          juz: firstVerse.juz_number
        });
        
        // Progress indicator
        if (page % 50 === 0) {
          console.log(`✓ Downloaded ${page}/604 pages...`);
        }
      }
      
      // Rate limiting - be respectful to the API
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`❌ Error on page ${page}:`, error.message);
      // Retry once
      try {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const data = await fetchPage(page);
        const verses = data.verses;
        
        if (verses && verses.length > 0) {
          const firstVerse = verses[0];
          const lastVerse = verses[verses.length - 1];
          const firstVerseNum = parseInt(firstVerse.verse_key.split(':')[1]);
          const lastVerseNum = parseInt(lastVerse.verse_key.split(':')[1]);
          
          pages.push({
            page: page,
            surah: firstVerse.chapter_id,
            startAyah: firstVerseNum,
            endAyah: lastVerseNum,
            juz: firstVerse.juz_number
          });
        }
      } catch (retryError) {
        console.error(`❌ Retry failed for page ${page}`);
      }
    }
  }
  
  // Verify we have all 604 pages
  if (pages.length !== 604) {
    console.error(`\n⚠️  WARNING: Expected 604 pages, got ${pages.length}`);
    console.error('Some pages may be missing. Please run the script again.');
    return;
  }
  
  // Save to file
  const outputPath = 'src/lib/mushafDataOfficial.json';
  fs.writeFileSync(
    outputPath,
    JSON.stringify({ pages }, null, 2)
  );
  
  console.log(`\n✅ SUCCESS! Data saved to ${outputPath}`);
  console.log(`📊 Total pages: ${pages.length}`);
  
  // Verify critical Juz points
  console.log('\n🔍 Verifying critical Juz start points:');
  
  const juz12 = pages.find(p => p.juz === 12 && pages[p.page - 2]?.juz !== 12);
  console.log(`Juz 12: Page ${juz12?.page} - Surah ${juz12?.surah}:${juz12?.startAyah} ${juz12?.surah === 11 && juz12?.startAyah === 6 ? '✅' : '❌'}`);
  
  const juz13 = pages.find(p => p.juz === 13 && pages[p.page - 2]?.juz !== 13);
  console.log(`Juz 13: Page ${juz13?.page} - Surah ${juz13?.surah}:${juz13?.startAyah} ${juz13?.surah === 12 && juz13?.startAyah === 53 ? '✅' : '❌'}`);
  
  const juz30 = pages.find(p => p.juz === 30 && pages[p.page - 2]?.juz !== 30);
  console.log(`Juz 30: Page ${juz30?.page} - Surah ${juz30?.surah}:${juz30?.startAyah} ${juz30?.surah === 78 && juz30?.startAyah === 1 ? '✅' : '❌'}`);
  
  console.log('\n✨ Done! Now update mushafPagesCorrect.ts to use this data.');
}

// Run the download
downloadMushafData().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
