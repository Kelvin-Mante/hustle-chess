import { useEffect, useRef, useState } from 'react'
import { useGame, TIME_CONTROLS } from './useGame'
import { setMuted, unlockSounds } from './sounds'
import Board from './components/Board'
import PlayerCard from './components/PlayerCard'
import Modal from './components/Modal'
import Finisher from './components/Finisher'
import SignUp from './components/auth/SignUp'
import Login from './components/auth/Login'
import { supabase } from './supabaseClient'
import { Chess } from 'chess.js'
import countries from 'i18n-iso-countries'
import enLocale from 'i18n-iso-countries/langs/en.json'
countries.registerLocale(enLocale)

const countryList = Object.entries(countries.getNames('en'))
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name))
const avatarStyle = {
  width: 72,
  height: 72,
  margin: '0 auto 12px',
  padding: 0,
  borderRadius: '50%',
  overflow: 'hidden',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
}
const avatarImageStyle = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  display: 'block',
}

async function compressImage(file) {
  const image = await createImageBitmap(file)

  const canvas = document.createElement('canvas')
  const maxSize = 512

  const scale = Math.min(
    maxSize / image.width,
    maxSize / image.height,
    1
  )

  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)

  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (!blob) {
          reject(new Error('Image compression failed'))
          return
        }

        resolve(new File([blob], 'avatar.jpg', {
          type: 'image/jpeg',
        }))
      },
      'image/jpeg',
      0.8
    )
  })
}
export default function App() {
  const game = useGame()
  const handleMove = async (from, to, promotion) => {
  if (!onlineGameId) {
    return game.move(from, to, promotion)
  }

  setOnlineLoading(true)

  try {
    const { data, error } = await supabase.functions.invoke('make-move', {
      body: {
        gameId: onlineGameId,
        from,
        to,
        promotion,
      },
    })

    if (error) throw error

    if (!data?.success) {
      throw new Error(data?.error || 'Move rejected')
    }

    game.syncPosition(data.fen, data.moves)
  } catch (error) {
    console.error('Online move failed:', error)
    setPopup('move-error')
  } finally {
    setOnlineLoading(false)
  }
}
  const { chess, history, turn, times, result, tc } = game

  // Interface
const [view, setView] = useState(null)
const [showPlayers, setShowPlayers] = useState(false)
const [playerSearch, setPlayerSearch] = useState('')
const [playerResults, setPlayerResults] = useState([])
const [searchingPlayers, setSearchingPlayers] = useState(false)
const [selectedPlayer, setSelectedPlayer] = useState(null)
const [profilePlayer, setProfilePlayer] = useState(null)
const [profileAvatarUrl, setProfileAvatarUrl] = useState(null)
const [selectedPlayerAvatarUrl, setSelectedPlayerAvatarUrl] = useState(null)
const [sendingInvite, setSendingInvite] = useState(false)
const [selectedTimeControl, setSelectedTimeControl] = useState(TIME_CONTROLS[0])
  const [popup, setPopup] = useState(null)
  const [drawOffer, setDrawOffer] = useState(null)
  const [finisher, setFinisher] = useState(false)
  const [sound, setSound] = useState(true)
  const [flipped, setFlipped] = useState(false)
  const [playerColor, setPlayerColor] = useState('w')
  const [preferredColor, setPreferredColor] = useState('random')
  const [autoFlip, setAutoFlip] = useState(false)
const [incomingInvite, setIncomingInvite] = useState(null)
const [inviteFeedback, setInviteFeedback] = useState(null)
// Authentication
  const [screen, setScreen] = useState('signup')
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
// Online multiplayer
const [onlineGameId, setOnlineGameId] = useState(null)
const [onlineColor, setOnlineColor] = useState(null)
const [onlineLoading, setOnlineLoading] = useState(false)
  // Profile
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [editUsername, setEditUsername] = useState('')
  const [editAge, setEditAge] = useState('')
const [editCountry, setEditCountry] = useState('')
  const [editAvatar, setEditAvatar] = useState(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')

  // Player statistics
  const [games, setGames] = useState([])
  const [loadingGames, setLoadingGames] = useState(false)

  // References
  const strip = useRef(null)
  const gameSaved = useRef(false)
  const searchId = useRef(0)

  // Authentication listener
  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        setSession(session)
        setAuthLoading(false)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Board calculations
  const live = view === null || view >= history.length
  const ply = live ? history.length : view
  const shownMove = history[ply - 1]

  const fen = live
    ? chess.fen()
    : (shownMove?.after ?? history[0].before)

  const bottomIsBlack = autoFlip
    ? turn === 'b' && !result
    : flipped

  const bottom = bottomIsBlack ? 'b' : 'w'
  const top = bottomIsBlack ? 'w' : 'b'
  async function sendInvite() {
  if (!selectedPlayer || !session) return

  setSendingInvite(true)

  const { error } = await supabase
    .from('game_invites')
    .insert({
      sender_id: session.user.id,
      receiver_id: selectedPlayer.id,
      preferred_color: preferredColor,
      time_control: {
        label: selectedTimeControl.label,
        base: selectedTimeControl.base,
        inc: selectedTimeControl.inc,
      },
    })

  setSendingInvite(false)

  if (error) {
    console.error('Invitation failed:', error.message)
    setPopup('invite-error')
    return
  }

  setPopup('invite-sent')
}
function startOnlineGame(gameSession) {
  console.log('START ONLINE GAME CALLED')
  const color = gameSession.white_player === session.user.id ? 'w' : 'b'

  gameSaved.current = false
  console.log('STARTING ONLINE GAME:', gameSession)
  setOnlineGameId(gameSession.id)
  setOnlineColor(color)
  setPlayerColor(color)
  setFlipped(color === 'b')
  setView(null)
  setPopup(null)
  setFinisher(false)
  setShowPlayers(false)

  game.newGame(gameSession.time_control)
  game.syncPosition(
    gameSession.fen === 'start' ? new Chess().fen() : gameSession.fen,
    gameSession.moves || []
  )
}
async function respondToInvite(response) {
  if (!incomingInvite) return

  const { data, error } = await supabase.rpc(
    'respond_game_invite',
    {
      invite_id: incomingInvite.id,
      response,
    }
  )

  if (error) {
    console.error('Could not respond to invitation:', error.message)
    return
  }

  if (data.status === 'accepted') {
    const { data: gameSession, error: gameError } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('id', data.game_id)
      .single()

    if (gameError) {
      console.error('Could not load game:', gameError.message)
      return
    }

    startOnlineGame(gameSession)
  }

  setIncomingInvite(null)
}
async function searchPlayers() {
  const query = playerSearch.trim()

  if (!query || !session) {
    setPlayerResults([])
    return
  }

  const id = ++searchId.current
  setSearchingPlayers(true)

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, avatar_path, nationality, country_code')
    .ilike('username', `%${query}%`)
    .neq('id', session.user.id)
    .limit(10)
  if (id !== searchId.current) return

  if (error) {
    console.error('Player search failed:', error.message)
    setPlayerResults([])
  } else {
    setPlayerResults(data || [])
  }

  setSearchingPlayers(false)
}
useEffect(() => {
  const query = playerSearch.trim()

  if (!query) {
    searchId.current++
    setPlayerResults([])
    setSearchingPlayers(false)
    return
  }

  const timer = setTimeout(() => {
    searchPlayers()
  }, 300)

  return () => clearTimeout(timer)
}, [playerSearch])
  // Load player games
  async function loadGames() {
    if (!session) return

    setLoadingGames(true)

    const { data, error } = await supabase
      .from('games')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Could not load games:', error.message)
    } else {
      setGames(data || [])
    }

    setLoadingGames(false)
  }

  useEffect(() => {
    if (session) {
      loadGames()
    } else {
      setGames([])
    }
  }, [session])
  // Listen for incoming challenges
useEffect(() => {
  if (!session) {
    setIncomingInvite(null)
    return
  }

  async function loadIncomingInvite() {
    const { data, error } = await supabase
      .from('game_invites')
      .select('id, sender_id, time_control, preferred_color, created_at')
      .eq('receiver_id', session.user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)

    if (error) {
      console.error('Could not load invitations:', error.message)
      return
    }

    if (!data?.length) {
      setIncomingInvite(null)
      return
    }

    const invite = data[0]

    const { data: sender } = await supabase
      .from('profiles')
      .select('username, nationality, country_code')
      .eq('id', invite.sender_id)
      .single()

    setIncomingInvite({
      ...invite,
      sender
    })
  }

  loadIncomingInvite()

  const channel = supabase
    .channel('incoming-challenges')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'game_invites',
        filter: `receiver_id=eq.${session.user.id}`
      },
      loadIncomingInvite
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [session])
// Listen for responses to challenges we sent
useEffect(() => {
  if (!session) return

  const channel = supabase
    .channel('sent-challenge-responses')
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'game_invites',
        filter: `sender_id=eq.${session.user.id}`,
      },
      async (payload) => {
        const invite = payload.new

        if (!['accepted', 'declined'].includes(invite.status)) return
if (invite.status === 'accepted' && invite.game_id) {
  const { data: gameSession, error: gameError } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('id', invite.game_id)
    .single()

  if (gameError) {
    console.error('Could not load accepted game:', gameError.message)
    return
  }

  startOnlineGame(gameSession)
}
        const { data: player } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', invite.receiver_id)
          .single()

        setInviteFeedback({
          status: invite.status,
          username: player?.username || 'Your opponent',
        })

        setTimeout(() => setInviteFeedback(null), 5000)
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [session])
// Synchronize online game moves
useEffect(() => {
  if (!onlineGameId || !session) return

  const channel = supabase
    .channel(`game-session-${onlineGameId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'game_sessions',
        filter: `id=eq.${onlineGameId}`,
      },
      (payload) => {
        const updatedGame = payload.new

        game.syncPosition(
          updatedGame.fen === 'start'
            ? new Chess().fen()
            : updatedGame.fen,
          updatedGame.moves || []
        )
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [onlineGameId, session])
  // Game completion
  useEffect(() => {
    if (!result) return

    setView(null)

    if (result.mate) {
      setFinisher(true)
    } else {
      setPopup('over')
    }
  }, [result])

  // Save completed games
  useEffect(() => {
    if (!result || !session || gameSaved.current) return

    async function saveGame() {
      gameSaved.current = true

      const outcome = !result.winner
        ? 'draw'
        : result.winner === playerColor
          ? 'win'
          : 'loss'

      const { error } = await supabase
        .from('games')
        .insert({
          user_id: session.user.id,
          result: outcome,
          reason: result.reason,
          player_color: playerColor,
          opponent_name: 'Guest',
          time_control: tc.label,
          pgn: chess.pgn(),
          moves: history.map(move => move.san),
        })

      if (error) {
        gameSaved.current = false
        console.error('Could not save game:', error.message)
      } else {
        loadGames()
      }
    }

    saveGame()
  }, [result, session])

  // Load profile picture
  useEffect(() => {
    let active = true

    async function loadAvatar() {
      const path = session?.user?.user_metadata?.avatar_path

      if (!path) {
        setAvatarUrl(null)
        return
      }

      const { data, error } = await supabase
        .storage
        .from('Avatars')
        .createSignedUrl(path, 3600)

      if (active) {
        setAvatarUrl(error ? null : data.signedUrl)
      }
    }

    if (session) {
      loadAvatar()
    } else {
      setAvatarUrl(null)
    }

    return () => {
      active = false
    }
  }, [session])

  // Load the viewed player's avatar
  useEffect(() => {
    let active = true
    setProfileAvatarUrl(null)

    async function loadProfileAvatar() {
      const { data, error } = await supabase
        .storage
        .from('Avatars')
        .createSignedUrl(profilePlayer.avatar_path, 3600)

      if (error) {
        console.error('Could not load player avatar:', error.message)
      } else if (active) {
        setProfileAvatarUrl(data.signedUrl)
      }
    }

    if (profilePlayer?.avatar_path) loadProfileAvatar()

    return () => {
      active = false
    }
  }, [profilePlayer])

  // Automatically scroll move history
  useEffect(() => {
    strip.current?.scrollTo({
      left: strip.current.scrollWidth,
      top: strip.current.scrollHeight,
    })
  }, [history.length])

  // Authentication loading
  if (authLoading) {
    return <main className="auth-page">Loading...</main>
  }

  // Authentication screens
  if (!session) {
    return screen === 'signup'
      ? <SignUp onLogin={() => setScreen('login')} />
      : <Login onSignUp={() => setScreen('signup')} />
  }

  // Save profile
async function saveProfile() {
  setSavingProfile(true)
  setProfileError('')

  try {
    let avatarPath = session.user.user_metadata?.avatar_path

   if (editAvatar) {
  const compressedAvatar = await compressImage(editAvatar)

  const newAvatarPath =
    `${session.user.id}/avatar-${Date.now()}.jpg`

  const { error: uploadError } = await supabase.storage
    .from('Avatars')
    .upload(newAvatarPath, compressedAvatar, {
      contentType: 'image/jpeg',
    })

  if (uploadError) throw uploadError

  avatarPath = newAvatarPath
}

    const { error } = await supabase.auth.updateUser({
    data: {
  username: editUsername.trim(),
  age: editAge ? Number(editAge) : null,
  nationality: countryList.find(country => country.code === editCountry)?.name || '',
  countryCode: editCountry,
  avatar_path: avatarPath,
},
    })

    if (error) throw error

    const { data: { session: updatedSession } } =
      await supabase.auth.getSession()

    setSession(updatedSession)
    setPopup('account')
    setEditAvatar(null)

  } catch (err) {
    console.error('Profile update failed:', err)
    setProfileError(err.message)
  } finally {
    setSavingProfile(false)
  }
}
  // Restart game
  function restart(next) {
    gameSaved.current = false

    // leave any online game so new moves stay local
    setOnlineGameId(null)
    setOnlineColor(null)
    setPlayerColor('w')
    setFlipped(false)

    game.newGame(next)

    setView(null)
    setPopup(null)
    setFinisher(false)
  }

  // Move navigation
  const go = (n) => {
    setView(n >= history.length ? null : Math.max(0, n))
  }

  // Player card
  const card = (color, place) => {
    const isYou = color === playerColor

    const playerName = isYou
      ? session.user.user_metadata?.username || 'Player'
      : 'Guest'

    return (
      <PlayerCard
        place={place}
        name={playerName}
        rating={isYou ? 'You' : 'Local player'}
        avatarUrl={isYou ? avatarUrl : null}
        color={color}
        ms={times[color]}
        history={history}
        active={turn === color && !result}
        countryCode={isYou ? metadata.countryCode : null}
      />
    )
  }

  // Calculate statistics
  const totalGames = games.length

  const wins = games.filter(g => g.result === 'win').length
  const losses = games.filter(g => g.result === 'loss').length
  const draws = games.filter(g => g.result === 'draw').length

  const winRate = totalGames > 0
    ? Math.round((wins / totalGames) * 100)
    : 0

  const metadata = session.user.user_metadata || {}

if (showPlayers) {
  return (
    <main className="players-page">
      <header>
        <b>HUSTLE<span>CHESS</span></b>

        <button onClick={() => {
          setProfilePlayer(null)
          setShowPlayers(false)
        }}>
          ← Back to Chess
        </button>
      </header>

      {profilePlayer ? (
      <section className="players-panel public-profile">
        <button className="public-profile-back" onClick={() => setProfilePlayer(null)}>
          ← Back to search
        </button>

        <div className="profile-banner">
          <span className="banner-label">HUSTLE CHESS</span>
          <span className="banner-piece">♛</span>
        </div>

        <div className="profile-identity">
          <div className="profile-avatar">
            {profileAvatarUrl ? (
              <img src={profileAvatarUrl} alt={`${profilePlayer.username}'s avatar`} />
            ) : (
              <span>♟</span>
            )}
          </div>

          <h2>{profilePlayer.username}</h2>
          <span className="player-badge">♟ MEMBER</span>
        </div>

        <div className="profile-info-card">
          <small>NATIONALITY</small>
          <strong>
            {profilePlayer.country_code && (
              <img
                className="public-profile-flag"
                src={`https://flagcdn.com/w40/${profilePlayer.country_code.toLowerCase()}.png`}
                alt=""
              />
            )}
            {profilePlayer.nationality || 'Not set'}
          </strong>
        </div>

        <button
          className="challenge-accept"
          onClick={() => {
            setSelectedPlayer(profilePlayer)
            setSelectedPlayerAvatarUrl(profileAvatarUrl)
            setPopup('invite')
            setProfilePlayer(null)
            setShowPlayers(false)
          }}
        >
          Challenge
        </button>
      </section>
      ) : (
      <section className="players-panel">
        <h2>Find Players</h2>
        <p>Search the Hustle Chess community by username.</p>

        <div className="player-search">
          <input
            value={playerSearch}
            onChange={e => setPlayerSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && searchPlayers()}
            placeholder="Enter a username..."
          />

          <button onClick={searchPlayers}>
            Search
          </button>
        </div>

        {searchingPlayers && <p>Searching...</p>}

        {!searchingPlayers && playerResults.length === 0 && playerSearch && (
          <p>No players found yet.</p>
        )}

        {playerResults.map(player => (
          <div
            className="player-result"
            key={player.id}
            role="button"
            tabIndex={0}
            onClick={() => setProfilePlayer(player)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setProfilePlayer(player)
              }
            }}
          >
            <div>
              <strong>{player.username}</strong>
              <small>{player.nationality || 'Nationality not set'}</small>
            </div>
            <span aria-hidden="true">›</span>
          </div>
        ))}
      </section>
      )}
    </main>
  )
}

  return (
    <main onPointerDown={unlockSounds}>

      {/* Chess gradients */}
      <svg
        width="0"
        height="0"
        style={{ position: 'absolute' }}
        aria-hidden="true"
      >
        <linearGradient id="ivory" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffdf6" />
          <stop offset="0.55" stopColor="#f1e2c6" />
          <stop offset="1" stopColor="#b9a079" />
        </linearGradient>

        <linearGradient id="ebony" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8d8781" />
          <stop offset="0.45" stopColor="#4a4542" />
          <stop offset="1" stopColor="#1f1c1b" />
        </linearGradient>
      </svg>

      {/* Header */}
      <header>
        <b>HUSTLE<span>CHESS</span></b>

        <small>{tc.label}</small>
<button
  className="account-button"
  onClick={() => setShowPlayers(true)}
>
  <span className="account-icon">♟</span>
  <span>Find Players</span>
  <span className="account-arrow">⌕</span>
</button>
        <button
  className="account-button"
  onClick={() => setPopup('account')}
>
  <span className="account-icon">♟</span>
  <span>My Account</span>
  <span className="account-arrow">↗</span>
</button>
      </header>

      {/* Move history */}
      <div className="moves" ref={strip}>
        {history.length === 0 && (
          <span className="hint">White to start</span>
        )}

        {history.map((m, i) => (
          <span key={i}>
            {i % 2 === 0 && <small>{i / 2 + 1}.</small>}

            <button
              className={i === ply - 1 ? 'on' : ''}
              onClick={() => go(i + 1)}
            >
              {m.san}
            </button>
          </span>
        ))}
      </div>

      {/* Opponent */}
      {card(top, 'top')}

      {/* Chessboard */}
      <div className="arena">
        <Board
          chess={chess}
          fen={fen}
          shownMove={shownMove}
          live={live}
          over={!!result}
          flipped={bottomIsBlack}
          onMove={handleMove}
        />

        {finisher && (
          <Finisher
            move={result.mate}
            onDone={() => {
              setFinisher(false)
              setPopup('over')
            }}
          />
        )}
      </div>

      {/* Player */}
      {card(bottom, 'bottom')}

      {/* Game controls */}
      <nav>
        <button onClick={() => setPopup('options')}>
          <i>☰</i>Options
        </button>

        <button
          onClick={() => setFlipped(!flipped)}
          disabled={autoFlip}
        >
          <i>⇅</i>Flip
        </button>

        <button className="main" onClick={() => restart()}>
          <i>★</i>New
        </button>

        <button
          onClick={() => go(ply - 1)}
          disabled={ply === 0}
        >
          <i>‹</i>Back
        </button>

        <button
          onClick={() => go(ply + 1)}
          disabled={live}
        >
          <i>›</i>Forward
        </button>
      </nav>

   {/* ACCOUNT MODAL */}
{popup === 'account' && (
  <Modal
    title="PLAYER PROFILE"
    onClose={() => setPopup(null)}
  >
    <div className="player-profile">

      <div className="profile-banner">
        <span className="banner-label">HUSTLE CHESS</span>
        <span className="banner-piece">♛</span>
      </div>

      <div className="profile-identity">
        <div className="profile-avatar">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Player avatar" />
          ) : (
            <span>♟</span>
          )}
        </div>

        <h2>{metadata.username || 'Player'}</h2>
        <p>{session.user.email}</p>

        <span className="player-badge">
          ♟ MEMBER
        </span>
      </div>

      <div className="profile-info">
        <div className="profile-info-card">
          <small>AGE</small>
          <strong>{metadata.age || 'Not set'}</strong>
        </div>

        <div className="profile-info-card">
          <small>NATIONALITY</small>
          <strong>{metadata.nationality || 'Not set'}</strong>
        </div>
      </div>

      <div className="profile-section">
        <h3>PLAYER STATISTICS</h3>

        <div className="profile-stats">
          <div>
            <strong>{totalGames}</strong>
            <small>Games</small>
          </div>

          <div>
            <strong>{wins}</strong>
            <small>Wins</small>
          </div>

          <div>
            <strong>{losses}</strong>
            <small>Losses</small>
          </div>

          <div>
            <strong>{draws}</strong>
            <small>Draws</small>
          </div>
        </div>

        <div className="winrate">
          <div>
            <span>Win rate</span>
            <strong>{winRate}%</strong>
          </div>

          <div className="winrate-track">
            <div style={{ width: `${winRate}%` }} />
          </div>
        </div>
      </div>

      <div className="profile-section">
        <h3>RECENT MATCHES</h3>

        {loadingGames ? (
          <p>Loading games...</p>
        ) : games.length === 0 ? (
          <p className="empty-history">
            Your chess journey starts here.
          </p>
        ) : (
          <div className="game-history">
            {games.slice(0, 10).map(g => (
              <div key={g.id} className="history-item">
                <div>
                  <strong>{g.opponent_name || 'Guest'}</strong>
                  <small>
                    {new Date(g.created_at).toLocaleDateString()}
                  </small>
                </div>

                <span className={`result-badge ${g.result}`}>
                  {g.result.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
  type="button"
  className="edit-profile-button"
  onClick={() => {
  setEditUsername(metadata.username || '')
  setEditAge(metadata.age || '')
  setEditCountry(metadata.countryCode || '')
  setEditAvatar(null)
    setProfileError('')
    setPopup('profile')
  }}
>
  Edit Profile <span>↗</span>
</button>
<button
  type="button"
  className="profile-signout-button"
  onClick={async () => {
    await supabase.auth.signOut()
    setPopup(null)
  }}
>
  Sign Out ↗
</button>

    </div>
  </Modal>
)}
{/* INVITATION FEEDBACK */}
{popup === 'invite-sent' && (
  <Modal
    title="INVITATION SENT"
    onClose={() => setPopup(null)}
  >
    <div className="profile-editor">
      <h3>Challenge sent!</h3>
      <p>Your invitation has been sent to {selectedPlayer?.username}.</p>

      <button
        className="edit-profile-button"
        onClick={() => setPopup(null)}
      >
        Got it
      </button>
    </div>
  </Modal>
)}

{popup === 'move-error' && (
  <Modal
    title="MOVE FAILED"
    onClose={() => setPopup(null)}
  >
    <p>That move couldn't be sent. Please try again.</p>
    <button onClick={() => setPopup(null)}>Close</button>
  </Modal>
)}

{popup === 'invite-error' && (
  <Modal
    title="INVITATION FAILED"
    onClose={() => setPopup(null)}
  >
    <div className="invite-error-card">
      <div className="invite-error-icon">!</div>

      <h3>Something went wrong</h3>

      <p>
        We couldn't send your challenge.
        Please check your connection and try again.
      </p>

      <button onClick={() => setPopup(null)}>
        Got it
      </button>
    </div>
  </Modal>
)}
{/* INCOMING CHALLENGE MODAL */}
{incomingInvite && !popup && (
  <Modal
    title="INCOMING CHALLENGE"
    onClose={() => respondToInvite('declined')}
  >
    <div className="challenge-card">
      <div className="challenger-avatar" style={avatarStyle}>
        {(incomingInvite.sender?.username || '?')[0].toUpperCase()}
      </div>

      <h2>{incomingInvite.sender?.username || 'Unknown Player'}</h2>

      <p className="challenge-subtitle">wants to play you.</p>

      <div className="challenge-format">
        <span>Time control</span>
        <strong>{incomingInvite.time_control?.label || '10 min'}</strong>
        <small>
          {incomingInvite.time_control?.base <= 60
            ? 'Bullet'
            : incomingInvite.time_control?.base <= 300
              ? 'Blitz'
              : 'Rapid'}
        </small>
      </div>

      <div className="challenge-format">
        <span>They asked to play</span>
        <strong>
          {incomingInvite.preferred_color === 'white'
            ? '♔ White'
            : incomingInvite.preferred_color === 'black'
              ? '♚ Black'
              : 'Random colour'}
        </strong>
      </div>

      <div className="challenge-actions">
        <button
          className="challenge-accept"
          onClick={() => respondToInvite('accepted')}
        >
          Accept
        </button>

        <button
          className="challenge-decline"
          onClick={() => respondToInvite('declined')}
        >
          Decline
        </button>
      </div>
    </div>
  </Modal>
)}
{/* CHALLENGE RESPONSE FEEDBACK */}
{inviteFeedback && (
  <div className={`invite-feedback ${inviteFeedback.status}`}>
    <div className="feedback-icon">
      {inviteFeedback.status === 'accepted' ? '✓' : '✕'}
    </div>

    <div>
      <strong>
        {inviteFeedback.status === 'accepted'
          ? 'Challenge Accepted!'
          : 'Challenge Declined'}
      </strong>

      <p>
        {inviteFeedback.username}
        {inviteFeedback.status === 'accepted'
          ? ' accepted your challenge.'
          : ' declined your challenge.'}
      </p>
    </div>
  </div>
)}
{/* SEND CHALLENGE MODAL */}
{popup === 'invite' && selectedPlayer && (
  <Modal
    title="CHALLENGE PLAYER"
    onClose={() => setPopup(null)}
  >
    <div className="challenge-card">
      <div className="challenger-avatar" style={avatarStyle}>
        {selectedPlayerAvatarUrl ? (
          <img
            src={selectedPlayerAvatarUrl}
            alt={`${selectedPlayer.username}'s avatar`}
            style={avatarImageStyle}
          />
        ) : (
          (selectedPlayer.username || '?')[0].toUpperCase()
        )}
      </div>

      <h2>{selectedPlayer.username}</h2>

      <p className="challenge-subtitle">
        Pick a time control and colour.
      </p>

      <div className="time-category">
        <h4>Bullet</h4>
        <button
          className={selectedTimeControl === TIME_CONTROLS[0] ? 'time-option active' : 'time-option'}
          onClick={() => setSelectedTimeControl(TIME_CONTROLS[0])}
        >
          1+0
        </button>
      </div>

      <div className="time-category">
        <h4>Blitz</h4>
        {[1, 2].map(index => (
          <button
            key={index}
            className={selectedTimeControl === TIME_CONTROLS[index] ? 'time-option active' : 'time-option'}
            onClick={() => setSelectedTimeControl(TIME_CONTROLS[index])}
          >
            {TIME_CONTROLS[index].label}
          </button>
        ))}
      </div>

      <div className="time-category">
        <h4>Rapid</h4>
        <button
          className={selectedTimeControl === TIME_CONTROLS[3] ? 'time-option active' : 'time-option'}
          onClick={() => setSelectedTimeControl(TIME_CONTROLS[3])}
        >
          10+0
        </button>
      </div>

      <div className="time-category">
        <h4>Your colour</h4>

        <div className="color-options">
          {[
            { value: 'white', label: '♔ White' },
            { value: 'black', label: '♚ Black' },
            { value: 'random', label: 'Random' },
          ].map(option => (
            <button
              key={option.value}
              className={
                preferredColor === option.value
                  ? 'time-option active'
                  : 'time-option'
              }
              onClick={() => setPreferredColor(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <button
        className="challenge-accept"
        onClick={sendInvite}
        disabled={sendingInvite}
      >
        {sendingInvite ? 'Sending...' : 'Send challenge'}
      </button>

      <button
        className="challenge-decline"
        onClick={() => setPopup(null)}
        disabled={sendingInvite}
      >
        Cancel
      </button>
    </div>
  </Modal>
)}
{/* EDIT PROFILE MODAL */}
{popup === 'profile' && (
  <Modal
    title="EDIT PROFILE"
    onClose={() => setPopup('account')}
  >
    <div className="profile-editor">
      <div className="editor-avatar">
        {editAvatar ? (
          <img
            src={URL.createObjectURL(editAvatar)}
            alt="New profile preview"
          />
        ) : avatarUrl ? (
          <img src={avatarUrl} alt="Current profile" />
        ) : (
          <span>♟</span>
        )}
      </div>

      <label htmlFor="profile-picture" className="upload-picture-button">
        + Add Profile Picture
      </label>

      <input
        id="profile-picture"
        className="hidden-file-input"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={e => setEditAvatar(e.target.files?.[0] || null)}
      />

      {editAvatar && (
        <p className="selected-file">{editAvatar.name}</p>
      )}

      <div className="editor-field">
        <label>Username</label>
        <input
          type="text"
          value={editUsername}
          onChange={e => setEditUsername(e.target.value)}
          placeholder="Enter your username"
        />
      </div>
      <div className="editor-field">
  <label>Age</label>
  <input
    type="number"
    min="1"
    max="120"
    value={editAge}
    onChange={e => setEditAge(e.target.value)}
    placeholder="Enter your age"
  />
</div>

<div className="editor-field">
  <label>Nationality</label>
  <select
    value={editCountry}
    onChange={e => setEditCountry(e.target.value)}
  >
    <option value="">Select your country</option>
    {countryList.map(country => (
      <option key={country.code} value={country.code}>
        {country.name}
      </option>
    ))}
  </select>
</div>

      {profileError && (
        <p className="auth-error">{profileError}</p>
      )}

      <div className="editor-actions">
        <button
          className="cancel-edit"
          onClick={() => setPopup('account')}
        >
          Cancel
        </button>

        <button
          className="save-edit"
          disabled={savingProfile || !editUsername.trim()}
          onClick={saveProfile}
        >
          {savingProfile ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  </Modal>
)}

      {/* OPTIONS MODAL */}
      {popup === 'options' && (
        <Modal
          title="Options"
          onClose={() => setPopup(null)}
        >
          <label>Time (starts a new game)</label>

          <div className="row">
            {TIME_CONTROLS.map(t => (
              <button
                key={t.label}
                className={t === tc ? 'on' : ''}
                onClick={() => restart(t)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="row">
            <button
              onClick={() => {
                setMuted(sound)
                setSound(!sound)
              }}
            >
              Sound: {sound ? 'on' : 'off'}
            </button>

            <button onClick={() => setAutoFlip(!autoFlip)}>
              Auto flip: {autoFlip ? 'on' : 'off'}
            </button>
          </div>

          <div className="row">
            <button
              disabled={!!result || !!drawOffer}
              onClick={() => {
                setDrawOffer(turn)
                setPopup('draw-response')
              }}
            >
              ½ Draw
            </button>

            <button
              disabled={!!result}
              onClick={() => setPopup('resign')}
            >
              ⚑ Resign
            </button>
          </div>
        </Modal>
      )}

      {/* RESIGN MODAL */}
      {popup === 'resign' && (
        <Modal
          title={`${turn === 'w' ? 'White' : 'Black'} resigns?`}
          onClose={() => setPopup(null)}
        >
          <div className="row">
            <button onClick={() => setPopup(null)}>
              Cancel
            </button>

            <button
              className="go"
              onClick={() => {
                setPopup(null)
                game.resign()
              }}
            >
              Yes
            </button>
          </div>
        </Modal>
      )}

      {/* DRAW RESPONSE */}
      {popup === 'draw-response' && drawOffer && (
        <Modal
          title={`${drawOffer === 'w' ? 'White' : 'Black'} offers a draw`}
          subtitle="Does the opponent accept?"
          onClose={() => {
            setPopup(null)
            setDrawOffer(null)
          }}
        >
          <div className="row">
            <button
              onClick={() => {
                setPopup(null)
                setDrawOffer(null)
              }}
            >
              Decline
            </button>

            <button
              className="go"
              onClick={() => {
                setPopup(null)
                setDrawOffer(null)
                game.agreeDraw()
              }}
            >
              Accept
            </button>
          </div>
        </Modal>
      )}

      {/* GAME OVER */}
      {popup === 'over' && result && (
        <Modal
          title={result.title}
          subtitle={result.reason}
          onClose={() => setPopup(null)}
        >
          <div className="row">
            <button
              className="go"
              onClick={() => restart()}
            >
              New Game
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}