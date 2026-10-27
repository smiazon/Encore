import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Don't set Content-Type for FormData (let browser set it with boundary)
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

export const authAPI = {
  signup: (username, email, password) =>
    api.post('/signup', { username, email, password }),
  login: (email, password) =>
    api.post('/login', { email, password }),
};

export const albumsAPI = {
  getAll: (params) => api.get('/albums', { params }),
  getById: (id) => api.get(`/albums/${id}`),
  getBySlug: (slug) => api.get(`/albums/${slug}`),
};

export const toursAPI = {
  getAll: (params) => api.get('/tours', { params }),
  getById: (id) => api.get(`/tours/${id}`),
  getBySlug: (slug) => api.get(`/tours/${slug}`),
  getRankings: (params) => api.get('/tours/rankings', { params }),
};

export const voteAPI = {
  vote: (itemAId, itemBId, winnerId, itemType) =>
    api.post('/vote', { itemAId, itemBId, winnerId, itemType }),
  getSmartPair: (itemType, artist) =>
    api.get('/vote/smart-pair', { params: artist ? { itemType, artist } : { itemType } }),
};

export const usersAPI = {
  getMyComparisons: (params) => api.get('/users/me/comparisons', { params }),
  getMyStats: () => api.get('/users/me/stats'),
  getLeaderboard: (params) => api.get('/leaderboard', { params }),
  search: (params) => api.get('/users/search', { params }),
  getOnboardingStatus: () => api.get('/users/me/onboarding-status'),
  completeOnboarding: (requireFavorites = false) => api.post('/users/me/complete-onboarding', { requireFavorites }),
  getRankedAlbums: (params) => api.get('/users/me/ranked-albums', { params }),
  getTasteInsights: () => api.get('/users/me/taste-insights'),
};

export const commentsAPI = {
  getComments: (itemId, itemType) => 
    api.get('/comments', { params: { item_id: itemId, item_type: itemType } }),
  createComment: (itemId, itemType, content) =>
    api.post('/comments', { item_id: itemId, item_type: itemType, content }),
  updateComment: (commentId, content) =>
    api.put(`/comments/${commentId}`, { content }),
  deleteComment: (commentId) =>
    api.delete(`/comments/${commentId}`),
};

export const favoritesAPI = {
  getFavorites: (params) => api.get('/favorites', { params }),
  checkFavorite: (itemId, itemType) =>
    api.get('/favorites/check', { params: { item_id: itemId, item_type: itemType } }),
  addFavorite: (itemId, itemType, isSeed = false) =>
    api.post('/favorites', { item_id: itemId, item_type: itemType, is_seed: isSeed }),
  removeFavorite: (itemId, itemType) =>
    api.delete(`/favorites/${itemId}`, { params: { item_type: itemType } }),
};

export const uploadAPI = {
  uploadAlbumImage: (albumId, formData) =>
    api.post(`/upload/album/${albumId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  uploadTourImage: (tourId, formData) =>
    api.post(`/upload/tour/${tourId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  uploadAvatar: (formData) =>
    api.post('/upload/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
};

export const adminAPI = {
  // Albums
  createAlbum: (data) => api.post('/admin/albums', data),
  updateAlbum: (id, data) => api.put(`/admin/albums/${id}`, data),
  deleteAlbum: (id) => api.delete(`/admin/albums/${id}`),
  uploadAlbumImage: (albumId, formData) =>
    api.post(`/admin/albums/${albumId}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  // Tours
  createTour: (data) => api.post('/admin/tours', data),
  updateTour: (id, data) => api.put(`/admin/tours/${id}`, data),
  deleteTour: (id) => api.delete(`/admin/tours/${id}`),
  uploadTourImage: (tourId, formData) =>
    api.post(`/admin/tours/${tourId}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  // Moderation
  getReviews: (params) => api.get('/admin/reviews', { params }),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`),
};

export const recommendationsAPI = {
  getPersonalized: (params) => api.get('/recommendations/personalized', { params }),
  getItemBased: (params) => api.get('/recommendations/item-based', { params }),
  getUsersWhoLiked: (itemId, params) => api.get(`/recommendations/users-who-liked/${itemId}`, { params }),
};

export const socialAPI = {
  follow: (userId) => api.post(`/social/follow/${userId}`),
  unfollow: (userId) => api.delete(`/social/follow/${userId}`),
  getFollowing: () => api.get('/social/following'),
  getFollowers: () => api.get('/social/followers'),
  getFollowStatus: (userId) => api.get(`/social/follow-status/${userId}`),
  getActivity: (params) => api.get('/social/activity', { params }),
  getUserProfile: (userId) => api.get(`/social/user/${userId}`),
};

export const trackRatingsAPI = {
  saveRatings: (albumId, ratings) => api.post('/track-ratings', { album_id: albumId, ratings }),
  getRatings: (albumId) => api.get(`/track-ratings/${albumId}`),
  getAllRatings: () => api.get('/track-ratings'),
};

export const tourRatingsAPI = {
  saveRatings: (tourId, ratings, seatSection) => api.post('/tour-ratings', { tour_id: tourId, ratings, seat_section: seatSection }),
  getRatings: (tourId) => api.get(`/tour-ratings/${tourId}`),
  getAllRatings: () => api.get('/tour-ratings'),
};

export const showsAPI = {
  getTourShows: (tourId) => api.get(`/tours/${tourId}/shows`),
  syncTourShows: (tourId) => api.post(`/tours/${tourId}/shows/sync`),
  getShow: (showId) => api.get(`/shows/${showId}`),
  rateShow: (showId, data) => api.put(`/shows/${showId}/rating`, data),
  removeRating: (showId) => api.delete(`/shows/${showId}/rating`),
  uploadSeatPhoto: (showId, formData) => api.post(`/shows/${showId}/seat-photo`, formData),
  removeSeatPhoto: (showId) => api.delete(`/shows/${showId}/seat-photo`),
  reactToSong: (songId, reaction) => api.put(`/show-songs/${songId}/reaction`, { reaction }),
  getUserShows: (userId = 'me') => api.get(`/users/${userId}/shows`),
};

export default api;

