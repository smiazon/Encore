import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import OnboardingGuard from './components/OnboardingGuard';
import SplashPage from './pages/SplashPage';
import HomeFeed from './pages/HomeFeed';
import PairwiseComparison from './pages/PairwiseComparison';
import AlbumDetail from './pages/AlbumDetail';
import TourDetail from './pages/TourDetail';
import TourRankings from './pages/TourRankings';
import ShowDetail from './pages/ShowDetail';
import ArtistDetail from './pages/ArtistDetail';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';
import LeaderboardPage from './pages/LeaderboardPage';
import MyCollection from './pages/MyCollection';
import YourAlbums from './pages/YourAlbums';
import AdminDashboard from './pages/AdminDashboard';
import ActivityFeed from './pages/ActivityFeed';
import Top100Page from './pages/Top100Page';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import FAQ from './pages/FAQ';
import Onboarding from './pages/Onboarding';
import SmokeEffect from './pages/SmokeEffect';

function App() {
  return (
    <div className="App" style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Routes>
        <Route path="/" element={<SplashPage />} />
        <Route path="/home" element={
          <OnboardingGuard>
            <Navbar />
            <HomeFeed />
          </OnboardingGuard>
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
          <OnboardingGuard>
            <Navbar />
            <PairwiseComparison />
          </OnboardingGuard>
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
        <Route path="/tours" element={
          <>
            <Navbar />
            <TourRankings />
          </>
        } />
        <Route path="/tours/:slug" element={
          <>
            <Navbar />
            <TourDetail />
          </>
        } />
        <Route path="/shows/:showId" element={
          <>
            <Navbar />
            <ShowDetail />
          </>
        } />
        <Route path="/artists/:artistName" element={
          <>
            <Navbar />
            <ArtistDetail />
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
        <Route path="/your-albums" element={
          <OnboardingGuard>
            <Navbar />
            <YourAlbums />
          </OnboardingGuard>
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
        <Route path="/privacy" element={
          <>
            <Navbar />
            <Privacy />
          </>
        } />
        <Route path="/terms" element={
          <>
            <Navbar />
            <Terms />
          </>
        } />
        <Route path="/faq" element={
          <>
            <Navbar />
            <FAQ />
          </>
        } />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/erocne" element={<SmokeEffect />} />
      </Routes>
    </div>
  );
}

export default App;

