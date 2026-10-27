import { Link } from 'react-router-dom';

function Terms() {
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

  return (
    <div style={{
      padding: '4rem 2rem',
      maxWidth: '900px',
      margin: '0 auto',
      minHeight: 'calc(100vh - 80px)',
      fontFamily: appleFontFamily
    }}>
      <h1 style={{
        fontSize: '3rem',
        fontWeight: 600,
        marginBottom: '1rem',
        color: 'var(--text-primary)',
        letterSpacing: '-0.02em',
        fontFamily: appleFontFamily
      }}>
        Terms of Service
      </h1>
      
      <p style={{
        color: 'var(--text-secondary)',
        fontSize: '0.95rem',
        marginBottom: '3rem',
        fontFamily: appleFontFamily,
        fontWeight: 400
      }}>
        Last updated: January 19, 2026
      </p>

      <div style={{
        color: 'var(--text-primary)',
        lineHeight: '1.8',
        fontSize: '1rem',
        fontFamily: appleFontFamily
      }}>
        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          These Terms of Service ("Terms") govern your use of Sessions Studio ("we," "us," "the Service"). By accessing or using Sessions Studio, you agree to these Terms. If you don't agree, please don't use the Service.
        </p>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Your License to Use the Service
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          Subject to these Terms, we grant you a limited, non-exclusive, non-transferable license to use Sessions Studio for your personal use.
        </p>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          User Content & Conduct
        </h2>

        <h3 style={{
          fontSize: '1.35rem',
          fontWeight: 600,
          marginTop: '2rem',
          marginBottom: '1rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Your Content
        </h3>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          You retain ownership of any data you submit (ratings, votes, comments, and rankings). By submitting it, you grant us a worldwide, royalty-free license to display, distribute, and improve the Service.
        </p>

        <h3 style={{
          fontSize: '1.35rem',
          fontWeight: 600,
          marginTop: '2rem',
          marginBottom: '1rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Prohibited Conduct
        </h3>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          No hacking, scraping, reverse-engineering, abusive language, or spamming. You agree to respect intellectual property rights (yours and others').
        </p>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Indemnification
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          You agree to indemnify and hold harmless Sessions Studio and its affiliates from any claims, losses, or expenses arising from your breach of these Terms or your use of the Service.
        </p>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Termination
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          We can suspend or terminate your account for violations of the Terms. You can delete your account at any time from your profile.
        </p>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Governing Law & Dispute Resolution
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          These Terms are governed by the laws of Ontario, Canada. Any dispute will be resolved in the courts of Toronto.
        </p>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Changes to These Terms
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          We may update the Terms from time to time. Significant changes: We'll post notice in advance of any significant changes.
        </p>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Contact Information
        </h2>

        <p style={{ marginBottom: '3rem', fontWeight: 400 }}>
          If you have questions, contact us at <a href="mailto:support@encoremusic.com" style={{
            color: 'var(--accent-green)',
            textDecoration: 'none',
            transition: 'var(--transition)'
          }}
          onMouseEnter={(e) => {
            e.target.style.textDecoration = 'underline';
          }}
          onMouseLeave={(e) => {
            e.target.style.textDecoration = 'none';
          }}
          >support@encoremusic.com</a>
        </p>

        <div style={{
          marginTop: '4rem',
          paddingTop: '2rem',
          borderTop: '1px solid rgba(255,255,255,0.1)'
        }}>
          <Link 
            to="/home"
            style={{
              color: 'var(--accent-green)',
              textDecoration: 'none',
              fontSize: '0.95rem',
              fontFamily: appleFontFamily,
              fontWeight: 400,
              transition: 'var(--transition)'
            }}
            onMouseEnter={(e) => {
              e.target.style.textDecoration = 'underline';
            }}
            onMouseLeave={(e) => {
              e.target.style.textDecoration = 'none';
            }}
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Terms;

