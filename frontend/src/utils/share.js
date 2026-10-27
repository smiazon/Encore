// Share utility functions

export const shareComparison = (itemA, itemB, winner, itemType) => {
  const itemAName = itemType === 'album' 
    ? `${itemA.name} by ${itemA.artist} (${itemA.release_year})`
    : `${itemA.name} by ${itemA.artist} (${itemA.year_start})`;
  
  const itemBName = itemType === 'album'
    ? `${itemB.name} by ${itemB.artist} (${itemB.release_year})`
    : `${itemB.name} by ${itemB.artist} (${itemB.year_start})`;

  const winnerName = itemType === 'album'
    ? `${winner.name} by ${winner.artist} (${winner.release_year})`
    : `${winner.name} by ${winner.artist} (${winner.year_start})`;

  const text = `I compared ${itemAName} vs ${itemBName} on Sessions Studio and chose ${winnerName}! 🎵\n\nCheck it out: ${window.location.origin}/compare`;

  if (navigator.share) {
    navigator.share({
      title: 'My Sessions Studio Comparison',
      text: text,
      url: `${window.location.origin}/compare`
    }).catch(err => {
      console.log('Error sharing:', err);
      copyToClipboard(text);
    });
  } else {
    copyToClipboard(text);
  }
};

export const shareItem = (item, itemType) => {
  const itemName = itemType === 'album'
    ? `${item.name} by ${item.artist} (${item.release_year})`
    : `${item.name} by ${item.artist} (${item.year_start})`;

  const slug = item.slug || `${item.artist.toLowerCase().replace(/\s+/g, '-')}-${item.name.toLowerCase().replace(/\s+/g, '-')}`;
  const url = `${window.location.origin}/${itemType}s/${slug}`;
  const text = `Check out ${itemName} on Sessions Studio! 🎵\n\n${url}`;

  if (navigator.share) {
    navigator.share({
      title: itemName,
      text: text,
      url: url
    }).catch(err => {
      console.log('Error sharing:', err);
      copyToClipboard(text);
    });
  } else {
    copyToClipboard(text);
  }
};

export const shareProfile = (username, userId) => {
  const url = `${window.location.origin}/profile/${userId}`;
  const text = `Check out ${username}'s profile on Sessions Studio! 🎵\n\n${url}`;

  if (navigator.share) {
    navigator.share({
      title: `${username}'s Sessions Studio Profile`,
      text: text,
      url: url
    }).catch(err => {
      console.log('Error sharing:', err);
      copyToClipboard(text);
    });
  } else {
    copyToClipboard(text);
  }
};

const copyToClipboard = (text) => {
  navigator.clipboard.writeText(text).then(() => {
    // Show a toast notification
    const toast = document.createElement('div');
    toast.textContent = 'Link copied to clipboard!';
    toast.style.cssText = `
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      background: var(--gradient-green);
      color: var(--text-primary);
      padding: 1rem 1.5rem;
      border-radius: var(--radius-full);
      box-shadow: var(--shadow-lg);
      z-index: 10000;
      font-weight: 600;
      animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => document.body.removeChild(toast), 300);
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy:', err);
    alert('Failed to copy to clipboard');
  });
};

