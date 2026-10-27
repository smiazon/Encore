import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

function FAQ() {
  const appleFontFamily = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';
  const [openIndex, setOpenIndex] = useState(null);
  const [visibleItems, setVisibleItems] = useState([]);
  const itemRefs = useRef([]);

  const faqs = [
    {
      question: "What is Sessions Studio?",
      answer: "Welcome to Sessions Studio! Sessions Studio is an interactive music ranking platform that allows you to vote on head-to-head comparisons between albums and tours. Your votes help shape global rankings through our Elo rating system. You can discover personalized recommendations, see how your favorites rank, and share your music taste with the community. Sessions Studio is where music legends collide and rankings decide."
    },
    {
      question: "Why was Sessions Studio created?",
      answer: "Sessions Studio was created to build a central platform where music lovers can collectively determine the greatest albums and tours through community voting. Our pairwise comparison system allows users to vote on which albums or tours are better, creating dynamic rankings that evolve with the community's opinions. Sessions Studio was designed to be a fun, engaging way to discover great music and see how your tastes compare with music fans around the world!"
    },
    {
      question: "Do I need an account to use Sessions Studio?",
      answer: "Anyone is free to browse albums, tours, and global rankings. To vote on comparisons and contribute to the rankings, please sign in with either Apple or Google to create your Sessions Studio account. From here, you can vote on comparisons, see personalized recommendations, build your collection, and share your rankings!"
    },
    {
      question: "How do the rankings work?",
      answer: "Sessions Studio uses an Elo rating system similar to chess rankings. When you vote on a head-to-head comparison between two albums or tours, the winner gains points and the loser loses points based on their current ratings. This creates dynamic, real-time rankings that reflect the community's collective opinion. The more votes an item receives, the more accurate its ranking becomes."
    },
    {
      question: "What is the 'Global Ranking'?",
      answer: "The global ranking is the community's collective ranking for albums and tours based on all users' votes. Each item has a score that updates in real-time as users vote on comparisons. You can see top-ranked albums and tours, compare them with your favorites, and discover new music through our curated lists and recommendations."
    },
    {
      question: "What data do you collect and how is it used?",
      answer: "We collect basic account info (email, name), your votes and preferences, and anonymous usage data (e.g. sign-in timestamps) for performance and analytics. We use this data to provide personalized recommendations, improve the service, and maintain rankings. We never sell your data—see our Privacy Policy for full details."
    },
    {
      question: "How do I delete my account?",
      answer: "Go to your profile settings, click \"Delete Account,\" and follow the prompts. Your personal data will immediately be removed from our system. However, your past votes will remain in the ranking system (anonymized) as they contribute to the global rankings. You may remove your sign-in provider's connection to Sessions Studio through their privacy settings."
    },
    {
      question: "Why can't I find some albums or tours?",
      answer: "We're constantly adding new albums and tours to our database. If you can't find a specific album or tour, it might not have been added yet. You can contact us at support@encoremusic.com to request additions. We also welcome community suggestions to help expand our catalog!"
    },
    {
      question: "Is Sessions Studio free? Will you add paid features?",
      answer: "Sessions Studio is 100% free. All core features including voting, browsing rankings, seeing recommendations, and building your collection are completely free. We may introduce optional premium features or ads in the future to support development costs, but voting and browsing will always remain free."
    },
    {
      question: "How can I give feedback or report a bug?",
      answer: "Reach out via our email support@encoremusic.com. We welcome your suggestions and feedback! Whether you have ideas for new features, found a bug, or want to share your experience, we'd love to hear from you."
    }
  ];

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  useEffect(() => {
    // Staggered entrance animation for FAQ items
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, idx) => {
          if (entry.isIntersecting) {
            setTimeout(() => {
              setVisibleItems((prev) => [...prev, entry.target.dataset.index]);
            }, idx * 50);
          }
        });
      },
      { threshold: 0.1 }
    );

    itemRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => {
      itemRefs.current.forEach((ref) => {
        if (ref) observer.unobserve(ref);
      });
    };
  }, []);

  return (
    <div style={{
      padding: '6rem 2rem',
      maxWidth: '980px',
      margin: '0 auto',
      minHeight: 'calc(100vh - 80px)',
      fontFamily: appleFontFamily
    }}>
      <h1 style={{
        fontSize: '4rem',
        fontWeight: 600,
        marginBottom: '0.5rem',
        color: 'var(--text-primary)',
        letterSpacing: '-0.03em',
        fontFamily: appleFontFamily,
        lineHeight: 1.1
      }}>
        FAQ
      </h1>
      
      <p style={{
        color: 'var(--text-secondary)',
        fontSize: '1.25rem',
        marginBottom: '4rem',
        fontFamily: appleFontFamily,
        fontWeight: 400,
        letterSpacing: '-0.01em',
        marginTop: '1rem'
      }}>
        Frequently asked questions about Sessions Studio
      </p>

      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
      }}>
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          const isVisible = visibleItems.includes(String(index));
          
          return (
            <div
              key={index}
              ref={(el) => (itemRefs.current[index] = el)}
              data-index={index}
              style={{
                borderTop: index === 0 ? 'none' : '1px solid rgba(255,255,255,0.08)',
                paddingTop: index === 0 ? '0' : '1.5rem',
                paddingBottom: '1.5rem',
                opacity: isVisible ? 1 : 0,
                transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
                transition: `opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.05}s, transform 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.05}s`,
                position: 'relative'
              }}
            >
              <button
                onClick={() => toggleFAQ(index)}
                style={{
                  width: '100%',
                  padding: '1rem 1.5rem',
                  background: isOpen ? 'rgba(255,255,255,0.03)' : 'transparent',
                  border: 'none',
                  borderRadius: '12px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1.5rem',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onMouseEnter={(e) => {
                  if (!isOpen) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                    e.currentTarget.style.transform = 'translateX(4px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isOpen) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }
                }}
              >
                <div style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: '3px',
                  background: isOpen ? 'linear-gradient(180deg, var(--accent-green), var(--accent-purple))' : 'transparent',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                }} />
                <span style={{
                  color: isOpen ? 'var(--text-primary)' : 'var(--text-primary)',
                  fontFamily: appleFontFamily,
                  fontSize: '1.25rem',
                  fontWeight: 600,
                  letterSpacing: '-0.01em',
                  lineHeight: 1.5,
                  flex: 1,
                  transition: 'color 0.3s ease, transform 0.2s ease',
                  paddingLeft: '1rem',
                  transform: isOpen ? 'translateX(4px)' : 'translateX(0)'
                }}
                onMouseEnter={(e) => {
                  if (!isOpen) {
                    e.target.style.color = 'var(--accent-green)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isOpen) {
                    e.target.style.color = 'var(--text-primary)';
                  }
                }}
                >
                  {faq.question}
                </span>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: isOpen ? 'rgba(29, 185, 84, 0.15)' : 'rgba(255,255,255,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  border: isOpen ? '1px solid rgba(29, 185, 84, 0.3)' : '1px solid rgba(255,255,255,0.1)'
                }}>
                  <span style={{
                    fontSize: '1.25rem',
                    color: isOpen ? 'var(--accent-green)' : 'var(--text-secondary)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: isOpen ? 'rotate(45deg) scale(1.1)' : 'rotate(0deg) scale(1)',
                    fontWeight: 300,
                    lineHeight: 1
                  }}>
                    +
                  </span>
                </div>
              </button>
              <div style={{
                maxHeight: isOpen ? '1000px' : '0',
                overflow: 'hidden',
                transition: 'max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease, padding 0.3s ease',
                opacity: isOpen ? 1 : 0,
                paddingLeft: '1rem',
                paddingRight: '4rem'
              }}>
                <div style={{
                  paddingTop: isOpen ? '1.5rem' : '0',
                  color: 'var(--text-secondary)',
                  fontSize: '1rem',
                  lineHeight: '1.8',
                  fontFamily: appleFontFamily,
                  fontWeight: 400,
                  letterSpacing: '-0.01em',
                  transform: isOpen ? 'translateY(0)' : 'translateY(-10px)',
                  transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1) 0.1s'
                }}>
                  {faq.answer}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        marginTop: '6rem',
        paddingTop: '3rem',
        borderTop: '1px solid rgba(255,255,255,0.1)'
      }}>
        <h2 style={{
          fontSize: '1.5rem',
          fontWeight: 600,
          marginBottom: '1rem',
          color: 'var(--text-primary)',
          letterSpacing: '-0.01em',
          fontFamily: appleFontFamily
        }}>
          Still have questions?
        </h2>
        <p style={{
          color: 'var(--text-secondary)',
          fontSize: '1rem',
          marginBottom: '2rem',
          fontFamily: appleFontFamily,
          fontWeight: 400,
          lineHeight: '1.6'
        }}>
          Contact us at <a href="mailto:support@encoremusic.com" style={{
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
        <Link 
          to="/home"
          style={{
            color: 'var(--accent-green)',
            textDecoration: 'none',
            fontSize: '1rem',
            fontFamily: appleFontFamily,
            fontWeight: 400,
            transition: 'var(--transition)',
            display: 'inline-block'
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
  );
}

export default FAQ;

