import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usersAPI } from '../utils/api';
import { getUser } from '../utils/auth';

function OnboardingGuard({ children }) {
  const navigate = useNavigate();
  const user = getUser();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkOnboarding = async () => {
      if (!user) {
        setChecking(false);
        return;
      }

      try {
        const response = await usersAPI.getOnboardingStatus();
        if (response.data && response.data.needsOnboarding) {
          navigate('/onboarding');
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        // Don't block if there's an error
      } finally {
        setChecking(false);
      }
    };

    checkOnboarding();
  }, [user, navigate]);

  if (checking) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(to bottom, #0f1520 0%, #0c1118 15%, #080a12 30%, #050709 50%, #030406 70%, #000000 100%)'
      }}>
        <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '1.125rem' }}>Loading...</div>
      </div>
    );
  }

  return children;
}

export default OnboardingGuard;

