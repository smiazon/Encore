const pool = require('../db/connection');

/**
 * Get items that users who liked a specific item also liked
 * "Users who liked X also liked Y"
 */
async function getUsersWhoLikedAlsoLiked(itemId, itemType, limit = 10) {
  try {
    // Find users who voted for this item as winner
    const query = `
      WITH users_who_liked AS (
        SELECT DISTINCT user_id
        FROM pairwise_comparisons
        WHERE winner_id = $1 
          AND item_type = $2
      ),
      their_other_wins AS (
        SELECT 
          pc.winner_id,
          COUNT(DISTINCT pc.user_id) as user_count,
          COUNT(*) as vote_count
        FROM pairwise_comparisons pc
        INNER JOIN users_who_liked uwl ON pc.user_id = uwl.user_id
        WHERE pc.winner_id != $1
          AND pc.item_type = $2
        GROUP BY pc.winner_id
        HAVING COUNT(DISTINCT pc.user_id) >= 2
      )
      SELECT 
        tw.winner_id as id,
        tw.user_count,
        tw.vote_count,
        CASE 
          WHEN $2 = 'album' THEN
            json_build_object(
              'id', a.id,
              'name', a.name,
              'artist', a.artist,
              'release_year', a.release_year,
              'cover_image_url', a.cover_image_url,
              'slug', a.slug,
              'score', a.score
            )
          ELSE
            json_build_object(
              'id', t.id,
              'name', t.name,
              'artist', t.artist,
              'year_start', t.year_start,
              'year_end', t.year_end,
              'region', t.region,
              'cover_image_url', t.cover_image_url,
              'slug', t.slug,
              'score', t.score
            )
        END as item
      FROM their_other_wins tw
      LEFT JOIN albums a ON $2 = 'album' AND tw.winner_id = a.id
      LEFT JOIN tours t ON $2 = 'tour' AND tw.winner_id = t.id
      WHERE (a.id IS NOT NULL OR t.id IS NOT NULL)
      ORDER BY tw.user_count DESC, tw.vote_count DESC, 
               CASE WHEN $2 = 'album' THEN a.score ELSE t.score END DESC
      LIMIT $3
    `;

    const result = await pool.query(query, [itemId, itemType, limit]);
    
    return result.rows.map(row => ({
      ...row.item,
      recommendation_score: row.user_count,
      vote_count: row.vote_count
    }));
  } catch (error) {
    console.error('Error in getUsersWhoLikedAlsoLiked:', error);
    return [];
  }
}

/**
 * Get personalized recommendations for a user
 * Based on their voting history and similar users' preferences
 */
async function getPersonalizedRecommendations(userId, itemType, limit = 10) {
  try {
    // Get items the user has already voted for (as winner)
    const userVotedQuery = `
      SELECT DISTINCT winner_id
      FROM pairwise_comparisons
      WHERE user_id = $1 AND item_type = $2
    `;
    const userVotedResult = await pool.query(userVotedQuery, [userId, itemType]);
    const userVotedIds = userVotedResult.rows.map(r => r.winner_id);

    if (userVotedIds.length === 0) {
      // If user hasn't voted, return top items
      return getTopItems(itemType, limit);
    }

    // Find similar users (users who voted for similar items)
    let similarUsersQuery;
    let queryParams;

    if (userVotedIds.length > 0) {
      similarUsersQuery = `
        WITH user_items AS (
          SELECT DISTINCT winner_id
          FROM pairwise_comparisons
          WHERE user_id = $1 AND item_type = $2
        ),
        similar_users AS (
          SELECT 
            pc.user_id,
            COUNT(DISTINCT pc.winner_id) as common_items
          FROM pairwise_comparisons pc
          INNER JOIN user_items ui ON pc.winner_id = ui.winner_id
          WHERE pc.user_id != $1 
            AND pc.item_type = $2
          GROUP BY pc.user_id
          HAVING COUNT(DISTINCT pc.winner_id) >= 1
          ORDER BY common_items DESC
          LIMIT 50
        ),
        recommended_items AS (
          SELECT 
            pc.winner_id,
            COUNT(DISTINCT su.user_id) as recommendation_score,
            COUNT(*) as vote_count
          FROM pairwise_comparisons pc
          INNER JOIN similar_users su ON pc.user_id = su.user_id
          WHERE pc.item_type = $2
            AND pc.winner_id != ALL($3::int[])
          GROUP BY pc.winner_id
          HAVING COUNT(DISTINCT su.user_id) >= 1
        )
        SELECT 
          ri.winner_id as id,
          ri.recommendation_score,
          ri.vote_count,
          CASE 
            WHEN $2 = 'album' THEN
              json_build_object(
                'id', a.id,
                'name', a.name,
                'artist', a.artist,
                'release_year', a.release_year,
                'cover_image_url', a.cover_image_url,
                'slug', a.slug,
                'score', a.score
              )
            ELSE
              json_build_object(
                'id', t.id,
                'name', t.name,
                'artist', t.artist,
                'year_start', t.year_start,
                'year_end', t.year_end,
                'region', t.region,
                'cover_image_url', t.cover_image_url,
                'slug', t.slug,
                'score', t.score
              )
          END as item
        FROM recommended_items ri
        LEFT JOIN albums a ON $2 = 'album' AND ri.winner_id = a.id
        LEFT JOIN tours t ON $2 = 'tour' AND ri.winner_id = t.id
        WHERE (a.id IS NOT NULL OR t.id IS NOT NULL)
        ORDER BY ri.recommendation_score DESC, 
                 CASE WHEN $2 = 'album' THEN a.score ELSE t.score END DESC
        LIMIT $4
      `;
      queryParams = [userId, itemType, userVotedIds, limit];
    } else {
      // Fallback to top items if no voting history
      return getTopItems(itemType, limit);
    }

    const result = await pool.query(similarUsersQuery, queryParams);

    const recommendations = result.rows.map(row => ({
      ...row.item,
      recommendation_score: row.recommendation_score,
      vote_count: row.vote_count
    }));

    // If we don't have enough recommendations, fill with top items
    if (recommendations.length < limit) {
      const topItems = await getTopItems(itemType, limit - recommendations.length, userVotedIds);
      recommendations.push(...topItems);
    }

    return recommendations.slice(0, limit);
  } catch (error) {
    console.error('Error in getPersonalizedRecommendations:', error);
    // Fallback to top items
    return getTopItems(itemType, limit);
  }
}

/**
 * Get top items (fallback when user has no voting history)
 */
async function getTopItems(itemType, limit = 10, excludeIds = []) {
  try {
    const tableName = itemType === 'album' ? 'albums' : 'tours';
    let query = `
      SELECT 
        id,
        name,
        artist,
        ${itemType === 'album' ? 'release_year as year, NULL as year_start, NULL as year_end, NULL as region' : 'NULL as year, year_start, year_end, region'},
        cover_image_url,
        slug,
        score
      FROM ${tableName}
    `;

    const params = [];
    if (excludeIds.length > 0) {
      query += ` WHERE id != ALL($1::int[])`;
      params.push(excludeIds);
    }

    query += ` ORDER BY score DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await pool.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Error in getTopItems:', error);
    return [];
  }
}

/**
 * Get recommendations based on items similar to user's favorites
 */
async function getItemBasedRecommendations(userId, itemType, limit = 10) {
  try {
    // Get user's favorite items (items they've voted for most)
    const userFavoritesQuery = `
      SELECT 
        winner_id,
        COUNT(*) as vote_count
      FROM pairwise_comparisons
      WHERE user_id = $1 AND item_type = $2
      GROUP BY winner_id
      ORDER BY vote_count DESC
      LIMIT 5
    `;
    const userFavorites = await pool.query(userFavoritesQuery, [userId, itemType]);
    const favoriteIds = userFavorites.rows.map(r => r.winner_id);

    if (favoriteIds.length === 0) {
      return getTopItems(itemType, limit);
    }

    // For each favorite, find items that users who liked it also liked
    const allRecommendations = new Map();

    for (const favorite of favoriteIds) {
      const similar = await getUsersWhoLikedAlsoLiked(favorite, itemType, limit * 2);
      for (const item of similar) {
        if (!allRecommendations.has(item.id)) {
          allRecommendations.set(item.id, {
            ...item,
            recommendation_score: 0
          });
        }
        allRecommendations.get(item.id).recommendation_score += item.recommendation_score || 1;
      }
    }

    // Sort by recommendation score and return top items
    return Array.from(allRecommendations.values())
      .sort((a, b) => b.recommendation_score - a.recommendation_score)
      .slice(0, limit);
  } catch (error) {
    console.error('Error in getItemBasedRecommendations:', error);
    return getTopItems(itemType, limit);
  }
}

module.exports = {
  getUsersWhoLikedAlsoLiked,
  getPersonalizedRecommendations,
  getItemBasedRecommendations,
  getTopItems
};

