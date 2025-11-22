import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import SplashPage from './pages/SplashPage';
import HomeFeed from './pages/HomeFeed';
import PairwiseComparison from './pages/PairwiseComparison';
import AlbumDetail from './pages/AlbumDetail';
import TourDetail from './pages/TourDetail';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';
import LeaderboardPage from './pages/LeaderboardPage';
import MyCollection from './pages/MyCollection';
import AdminDashboard from './pages/AdminDashboard';
import ActivityFeed from './pages/ActivityFeed';
import Top100Page from './pages/Top100Page';
import Login from './pages/Login';
import Signup from './pages/Signup';

function App() {
  return (
    <div className="App" style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Routes>
        <Route path="/" element={<SplashPage />} />
        <Route path="/home" element={
          <>
            <Navbar />
            <HomeFeed />
          </>
        } />
        <Route path="/search" element={
          <>
            <Navbar />
            <SearchPage />
          </>
        } />
        <Route path="/top" element={
          <>
            <Navbar />
            <Top100Page />
          </>
        } />
        <Route path="/compare" element={
          <>
            <Navbar />
            <PairwiseComparison />
          </>
        } />
        <Route path="/leaderboard" element={
          <>
            <Navbar />
            <LeaderboardPage />
          </>
        } />
        <Route path="/albums/:slug" element={
          <>
            <Navbar />
            <AlbumDetail />
          </>
        } />
        <Route path="/tours/:slug" element={
          <>
            <Navbar />
            <TourDetail />
          </>
        } />
        <Route path="/profile" element={
          <>
            <Navbar />
            <ProfilePage />
          </>
        } />
        <Route path="/profile/:userId" element={
          <>
            <Navbar />
            <ProfilePage />
          </>
        } />
        <Route path="/collection" element={
          <>
            <Navbar />
            <MyCollection />
          </>
        } />
        <Route path="/activity" element={
          <>
            <Navbar />
            <ActivityFeed />
          </>
        } />
        <Route path="/admin" element={
          <>
            <Navbar />
            <AdminDashboard />
          </>
        } />
        <Route path="/login" element={
          <>
            <Navbar />
            <Login />
          </>
        } />
        <Route path="/signup" element={
          <>
            <Navbar />
            <Signup />
          </>
        } />
      </Routes>
    </div>
  );
}

export default App;

