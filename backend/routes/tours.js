const express = require('express');
const pool = require('../db/connection');
const { cache } = require('../middleware/cache');
const { generateSlug } = require('../utils/slug');

const router = express.Router();

// GET /api/tours
router.get('/tours', cache(300), async (req, res) => { // Cache for 5 minutes
  try {
    const { 
      sort = 'score', 
      order = 'desc', 
      limit = 20,
      cursor,
      page,
      search,
      artist,
      year,
      region,
      min_score,
      max_score
    } = req.query;
    
    const validSort = ['score', 'year_start', 'year_end', 'name', 'artist'].includes(sort) ? sort : 'score';
    const validOrder = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    const validLimit = Math.min(parseInt(limit) || 20, 100); // Max 100 items per page
    const validPage = Math.max(1, parseInt(page) || 1);

    // Build WHERE clause dynamically
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    // Search filter (searches in name and artist)
    if (search) {
      conditions.push(`(LOWER(name) LIKE $${paramIndex} OR LOWER(artist) LIKE $${paramIndex})`);
      params.push(`%${search.toLowerCase()}%`);
      paramIndex++;
    }

    // Artist filter
    if (artist) {
      conditions.push(`LOWER(artist) LIKE $${paramIndex}`);
      params.push(`%${artist.toLowerCase()}%`);
      paramIndex++;
    }

    // Year filter (checks if year falls within tour range)
    if (year) {
      const yearNum = parseInt(year);
      if (!isNaN(yearNum)) {
        conditions.push(`(year_start <= $${paramIndex} AND year_end >= $${paramIndex})`);
        params.push(yearNum);
        paramIndex++;
      }
    }

    // Region filter
    if (region) {
      conditions.push(`LOWER(region) LIKE $${paramIndex}`);
      params.push(`%${region.toLowerCase()}%`);
      paramIndex++;
    }

    // Score range filters
    if (min_score) {
      const minScore = parseFloat(min_score);
      if (!isNaN(minScore)) {
        conditions.push(`score >= $${paramIndex}`);
        params.push(minScore);
        paramIndex++;
      }
    }

    if (max_score) {
      const maxScore = parseFloat(max_score);
      if (!isNaN(maxScore)) {
        conditions.push(`score <= $${paramIndex}`);
        params.push(maxScore);
        paramIndex++;
      }
    }

    // Cursor-based pagination (only if page is not provided)
    if (cursor && !page) {
      try {
        const cursorData = JSON.parse(Buffer.from(cursor, 'base64').toString());
        const cursorValue = cursorData.value;
        const cursorId = cursorData.id;
        
        // Add cursor condition based on sort field
        if (validOrder === 'DESC') {
          conditions.push(`(${validSort} < $${paramIndex} OR (${validSort} = $${paramIndex} AND id < $${paramIndex + 1}))`);
        } else {
          conditions.push(`(${validSort} > $${paramIndex} OR (${validSort} = $${paramIndex} AND id > $${paramIndex + 1}))`);
        }
        params.push(cursorValue, cursorId);
        paramIndex += 2;
      } catch (e) {
        // Invalid cursor, ignore it
      }
    }

    const whereClause = conditions.length > 0 
      ? `WHERE ${conditions.join(' AND ')}` 
      : '';

    // Get total count for page-based pagination
    let totalCount = 0;
    let totalPages = 1;
    if (page) {
      // For count query, use only the WHERE clause params (exclude cursor params)
      const countParams = params.slice(0, paramIndex);
      const countResult = await pool.query(
        `SELECT COUNT(*) as count FROM tours ${whereClause}`,
        countParams.length > 0 ? countParams : []
      );
      totalCount = parseInt(countResult.rows[0].count);
      totalPages = Math.ceil(totalCount / validLimit);
    }

    // Page-based pagination
    const offset = page ? (validPage - 1) * validLimit : 0;
    const queryLimit = page ? validLimit : (validLimit + 1);

    // Build final params array for the main query
    let finalParams = [];
    if (page) {
      // For page-based: use WHERE params, then add limit and offset
      finalParams = params.slice(0, paramIndex);
      finalParams.push(validLimit, offset);
    } else {
      // For cursor-based: use all params including cursor, then add limit
      finalParams = [...params];
      finalParams.push(queryLimit);
    }

    // Build the query with correct parameter placeholders
    let limitOffsetClause = '';
    if (page) {
      // finalParams = [whereParams..., limit, offset]
      // limit is at index finalParams.length - 1, offset is at finalParams.length
      const limitParamIndex = finalParams.length - 1;
      const offsetParamIndex = finalParams.length;
      limitOffsetClause = `LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}`;
    } else {
      // finalParams = [whereParams..., cursorParams..., limit]
      const limitParamIndex = finalParams.length;
      limitOffsetClause = `LIMIT $${limitParamIndex}`;
    }

    const result = await pool.query(
      `SELECT id, name, artist, year_start, year_end, region, description, cover_image_url, slug, score, created_at 
       FROM tours 
       ${whereClause}
       ORDER BY ${validSort} ${validOrder}, id ${validOrder}
       ${limitOffsetClause}`,
      finalParams
    );

    // Check if there are more items (for cursor-based pagination)
    const hasMore = !page && result.rows.length > validLimit;
    const items = hasMore ? result.rows.slice(0, validLimit) : result.rows;

    // Generate next cursor if there are more items (cursor-based only)
    let nextCursor = null;
    if (!page && hasMore && items.length > 0) {
      const lastItem = items[items.length - 1];
      const cursorData = {
        value: lastItem[validSort],
        id: lastItem.id
      };
      nextCursor = Buffer.from(JSON.stringify(cursorData)).toString('base64');
    }

    res.json({
      items,
      hasMore,
      nextCursor,
      count: items.length,
      ...(page ? { page: validPage, totalPages, totalCount } : {})
    });
  } catch (error) {
    console.error('Get tours error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/tours/:slug
router.get('/tours/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    const result = await pool.query(
      'SELECT id, name, artist, year_start, year_end, region, description, cover_image_url, slug, score, created_at FROM tours WHERE slug = $1',
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tour not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get tour error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

