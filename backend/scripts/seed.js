const pool = require('../db/connection');
const fs = require('fs');
const path = require('path');

async function seedDatabase() {
  try {
    // Read and execute schema
    const schemaPath = path.join(__dirname, '../db/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schema);

    console.log('Schema created/verified');

    // Check if data already exists
    const albumCheck = await pool.query('SELECT COUNT(*) FROM albums');
    const tourCheck = await pool.query('SELECT COUNT(*) FROM tours');
    const albumsExist = parseInt(albumCheck.rows[0].count) > 0;
    const toursExist = parseInt(tourCheck.rows[0].count) > 0;
    
    if (albumsExist && toursExist) {
      console.log('Database already seeded');
      return;
    }

    // Seed Albums (only if they don't exist)
    if (!albumsExist) {
      const albums = [
      { name: 'Abbey Road', artist: 'The Beatles', releaseYear: 1969 },
      { name: 'Dark Side of the Moon', artist: 'Pink Floyd', releaseYear: 1973 },
      { name: 'Thriller', artist: 'Michael Jackson', releaseYear: 1982 },
      { name: 'The Wall', artist: 'Pink Floyd', releaseYear: 1979 },
      { name: 'OK Computer', artist: 'Radiohead', releaseYear: 1997 },
      { name: 'Nevermind', artist: 'Nirvana', releaseYear: 1991 },
      { name: 'Rumours', artist: 'Fleetwood Mac', releaseYear: 1977 },
      { name: 'Back in Black', artist: 'AC/DC', releaseYear: 1980 },
    ];

      for (const album of albums) {
        await pool.query(
          'INSERT INTO albums (name, artist, release_year) VALUES ($1, $2, $3)',
          [album.name, album.artist, album.releaseYear]
        );
      }
      console.log('Albums seeded');
    }

    // Seed Tours (only if they don't exist)
    if (!toursExist) {
      const tours = [
      { 
        name: 'Magic Tour', 
        artist: 'Queen', 
        yearStart: 1986, 
        yearEnd: 1986, 
        region: 'Europe', 
        description: 'Queen\'s final tour with Freddie Mercury, featuring legendary performances at Wembley Stadium and Budapest.' 
      },
      { 
        name: 'The Wall Tour', 
        artist: 'Pink Floyd', 
        yearStart: 1980, 
        yearEnd: 1981, 
        region: 'Global', 
        description: 'Epic tour featuring elaborate stage production and the iconic wall construction during performances.' 
      },
      { 
        name: 'A Moon Shaped Pool Tour', 
        artist: 'Radiohead', 
        yearStart: 2016, 
        yearEnd: 2018, 
        region: 'Global', 
        description: 'World tour supporting the critically acclaimed album, featuring innovative stage design and immersive soundscapes.' 
      },
      { 
        name: 'Rumours Tour', 
        artist: 'Fleetwood Mac', 
        yearStart: 1977, 
        yearEnd: 1978, 
        region: 'North America', 
        description: 'Tour supporting the legendary Rumours album, showcasing the band at their peak with emotional performances.' 
      },
      { 
        name: 'Back in Black Tour', 
        artist: 'AC/DC', 
        yearStart: 1980, 
        yearEnd: 1981, 
        region: 'Global', 
        description: 'World tour following the release of Back in Black, one of the best-selling albums of all time.' 
      },
      { 
        name: 'The Eras Tour', 
        artist: 'Taylor Swift', 
        yearStart: 2023, 
        yearEnd: 2024, 
        region: 'Global', 
        description: 'Massive stadium tour celebrating all of Swift\'s musical eras, breaking numerous attendance and revenue records.' 
      },
      { 
        name: 'Division Bell Tour', 
        artist: 'Pink Floyd', 
        yearStart: 1994, 
        yearEnd: 1994, 
        region: 'Global', 
        description: 'Final tour by Pink Floyd, featuring spectacular laser shows and performances of classic tracks.' 
      },
    ];

      for (const tour of tours) {
        await pool.query(
          'INSERT INTO tours (name, artist, year_start, year_end, region, description) VALUES ($1, $2, $3, $4, $5, $6)',
          [tour.name, tour.artist, tour.yearStart, tour.yearEnd, tour.region, tour.description]
        );
      }
      console.log('Tours seeded');
    }

    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await pool.end();
  }
}

seedDatabase();

