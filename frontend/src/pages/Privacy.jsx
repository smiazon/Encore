import { Link } from 'react-router-dom';

function Privacy() {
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
        Privacy Policy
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
          This Privacy Policy describes Sessions Studio's ("we," "us," "the Service") policies and procedures on the collection, use and disclosure of your information when you use Sessions Studio and tells you about your privacy rights and how the law protects you.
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
          Types of Data Collected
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
          Personal Data
        </h3>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          While using Sessions Studio, we may ask you to provide us with certain personally identifiable information that can be used to contact or identify you. Personally identifiable information may include:
        </p>

        <ul style={{
          marginBottom: '2rem',
          paddingLeft: '1.5rem',
          listStyle: 'disc',
          fontWeight: 400
        }}>
          <li style={{ marginBottom: '0.75rem' }}>Email address</li>
          <li style={{ marginBottom: '0.75rem' }}>First name and last name</li>
          <li style={{ marginBottom: '0.75rem' }}>Usage Data</li>
        </ul>

        <h3 style={{
          fontSize: '1.35rem',
          fontWeight: 600,
          marginTop: '2rem',
          marginBottom: '1rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Usage Data
        </h3>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          Usage Data is collected automatically when using the Service.
        </p>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          Usage Data includes the date and time of sign-up and the date and time of your last sign-in. We may also collect information that your browser sends whenever you visit our service or when you access the service by or through a mobile device.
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
          Information from Third-Party Social Media Services
        </h3>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          Sessions Studio allows you to create an account through the following third-party services:
        </p>

        <ul style={{
          marginBottom: '2rem',
          paddingLeft: '1.5rem',
          listStyle: 'disc',
          fontWeight: 400
        }}>
          <li style={{ marginBottom: '0.75rem' }}>Apple Authentication</li>
          <li style={{ marginBottom: '0.75rem' }}>Google Authentication</li>
        </ul>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          If you decide to register through or otherwise grant us access to a third-party service, we may collect personal data that is already associated with the service's account, such as your name and your email address.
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
          Tracking Technologies and Cookies
        </h2>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          We use Cookies to track the activity on our service and store certain information. Tracking technologies used are beacons, tags, and scripts to collect and track information and to improve and analyze our service. The technologies we use may include:
        </p>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          <strong>Cookies or Browser Cookies.</strong> A cookie is a small file placed on your device. You can instruct your browser to refuse all Cookies or to indicate when a Cookie is being sent. However, if you do not accept Cookies, you may not be able to use some parts of Sessions Studio. Unless you have adjusted your browser setting so that it will refuse Cookies, Sessions Studio may use Cookies.
        </p>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          Cookies can be "Persistent" or "Session" Cookies. Persistent Cookies remain on your personal computer or mobile device when you go offline, while Session Cookies are deleted as soon as you close your web browser.
        </p>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          We use both Session Cookies for the purposes set out below:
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
          Necessary / Essential Cookies
        </h3>

        <ul style={{
          marginBottom: '2rem',
          paddingLeft: '1.5rem',
          listStyle: 'disc',
          fontWeight: 400
        }}>
          <li style={{ marginBottom: '0.75rem' }}><strong>Type:</strong> Session Cookies</li>
          <li style={{ marginBottom: '0.75rem' }}><strong>Administered by:</strong> Us</li>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>Purpose:</strong> These Cookies are essential to provide you with services available through the website and to enable you to use some of its features. They help to authenticate users and prevent fraudulent use of user accounts. Without these Cookies, the services that you have asked for cannot be provided, and we only use these Cookies to provide you with those services.
          </li>
        </ul>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Use of Your Personal Data
        </h2>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          Sessions Studio may use Personal Data for the following purposes:
        </p>

        <ul style={{
          marginBottom: '2rem',
          paddingLeft: '1.5rem',
          listStyle: 'disc',
          fontWeight: 400
        }}>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>To provide and maintain our service:</strong> including to monitor the usage of our service.
          </li>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>To manage your Account:</strong> to manage your registration as a user of Sessions Studio. The Personal Data you provide can give you access to different functionalities of Sessions Studio that are available to you as a registered user.
          </li>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>To contact you:</strong> To contact you by email regarding updates or informative communications related to the functionalities, products or contracted services, including the security updates, when necessary or reasonable for their implementation.
          </li>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>To manage your requests:</strong> To attend and manage your requests to us.
          </li>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>For other purposes:</strong> We may use your information for other purposes, such as data analysis, identifying usage trends, and improve our services, marketing and your experience.
          </li>
        </ul>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          We may share your personal information in the following situations:
        </p>

        <ul style={{
          marginBottom: '2rem',
          paddingLeft: '1.5rem',
          listStyle: 'disc',
          fontWeight: 400
        }}>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>With other users:</strong> when you share personal information or otherwise interact in the public areas with other users, such information may be viewed by all users and may be publicly distributed outside.
          </li>
          <li style={{ marginBottom: '0.75rem' }}>
            <strong>With your consent:</strong> We may disclose your personal information for any other purpose with your consent.
          </li>
        </ul>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 600,
          marginTop: '3rem',
          marginBottom: '1.5rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Retention of your Personal Data
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          The Company will retain your personal data only for as long as is necessary for the purposes set out in this Privacy Policy.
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
          Delete your Personal Data
        </h2>

        <p style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
          You have the right to delete or request that we assist in deleting your personal data.
        </p>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          You may update, amend, or delete your information at any time by signing in to your account, if you have one, and visiting the account settings section that allows you to manage your personal information. You may also contact us to request access to, correct, or delete any personal information that you have provided to us.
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
          Links to Other Websites
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          Our Service may contain links to other websites that are not operated by us. If you click on a third-party link, you will be directed to that third party's site. We strongly advise you to review the Privacy Policy of every site you visit.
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
          Changes to this Privacy Policy
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.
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
          Contact Us
        </h2>

        <p style={{ marginBottom: '2rem', fontWeight: 400 }}>
          If you have any questions about this Privacy Policy, you can contact us:
        </p>

        <p style={{ marginBottom: '3rem', fontWeight: 400 }}>
          By email: <a href="mailto:support@encoremusic.com" style={{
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

export default Privacy;

