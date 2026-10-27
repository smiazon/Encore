const REACTIONS = [
  { key: 'sad', emoji: '😔', label: 'Sad' },
  { key: 'neutral', emoji: '😐', label: 'Okay' },
  { key: 'happy', emoji: '😃', label: 'Happy' }
];

// Setlist grouped by set, with inline 😔 / 😐 / 😃 micro-notes on every song.
function ShowSetlist({ songs = [], loggedIn, onReact, busySongId }) {
  if (!songs.length) {
    return (
      <div className="ec-empty">
        <div className="ec-empty-icon" aria-hidden="true">🎶</div>
        <div className="ec-empty-title">Setlist not available yet</div>
        <div className="ec-empty-text">We couldn't find the setlist for this show. Check back later.</div>
      </div>
    );
  }

  const groups = [];
  songs.forEach((song) => {
    const last = groups[groups.length - 1];
    if (!last || last.name !== song.set_name) groups.push({ name: song.set_name, songs: [song] });
    else last.songs.push(song);
  });

  return (
    <div className="ec-list">
      {groups.map((group, groupIndex) => (
        <div key={`${group.name || 'set'}-${groupIndex}`}>
          {(groups.length > 1 || group.name) && <div className="ec-set-name">{group.name || 'Setlist'}</div>}
          {group.songs.map((song) => (
            <div key={song.id} className="ec-song">
              <div className="ec-song-num">{song.position}</div>
              <div className="ec-song-name">
                <div className="ec-song-title">
                  {song.name}
                  {song.is_tape && <span className="ec-tag" style={{ marginLeft: '0.5rem' }}>Tape</span>}
                  {song.cover_artist && (
                    <span className="ec-tag" style={{ marginLeft: '0.5rem' }}>{song.cover_artist} cover</span>
                  )}
                </div>
                {song.info && <div className="ec-song-info">{song.info}</div>}
              </div>
              <div className="ec-reactions" role="group" aria-label={`Reactions to ${song.name}`}>
                {REACTIONS.map((reaction) => {
                  const count = (song.reactions && song.reactions[reaction.key]) || 0;
                  const active = song.user_reaction === reaction.key;
                  return (
                    <button
                      key={reaction.key}
                      type="button"
                      className={`ec-reaction${active ? ' is-active' : ''}`}
                      title={loggedIn ? reaction.label : `${reaction.label} · log in to react`}
                      aria-pressed={active}
                      disabled={!loggedIn || busySongId === song.id}
                      onClick={() => onReact && onReact(song, active ? null : reaction.key)}
                    >
                      <span aria-hidden="true">{reaction.emoji}</span>
                      {count > 0 && <span className="ec-reaction-count">{count}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default ShowSetlist;
