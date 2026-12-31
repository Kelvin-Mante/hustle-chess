import { pieces } from '../theme'

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 }
function getFlag(code) {
  if (!code || code.length !== 2) return ''

  return [...code.toUpperCase()]
    .map(char => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join('')
}
export default function PlayerCard({
  name, rating, color, ms, active, history, place,
  avatarUrl, onAvatarChange, countryCode
}) {
  const taken = history.filter((m) => m.captured && m.color === color).map((m) => m.captured)
  const lost = history.filter((m) => m.captured && m.color !== color).map((m) => m.captured)
  const sum = (list) => list.reduce((total, p) => total + VALUE[p], 0)
  const lead = sum(taken) - sum(lost)
  const enemy = color === 'w' ? 'b' : 'w'

  const total = Math.ceil(ms / 1000)
  const clock =
    ms < 10000
      ? `0:${(Math.ceil(ms / 100) / 10).toFixed(1).padStart(4, '0')}`
      : `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`

  return (
    <div className={`player ${place} ${active ? 'turn' : ''}`}>
      <label className={`avatar ${color} ${onAvatarChange ? 'avatar-editable' : ''}`}>
  {avatarUrl ? (
    <img src={avatarUrl} alt={`${name}'s avatar`} />
  ) : (
    name?.[0]?.toUpperCase() || '?'
  )}

  {onAvatarChange && (
    <input
      type="file"
      accept="image/png,image/jpeg,image/webp"
      hidden
      onChange={e => onAvatarChange(e.target.files?.[0])}
    />
  )}
</label>

{countryCode && (
  <img
    className="player-country-flag"
    src={`https://flagcdn.com/w40/${countryCode.toLowerCase()}.png`}
    alt={countryCode}
    title={countryCode}
  />
)}

<div className="who">
        <div>
          <b>{name}</b> <span>({rating})</span>
        </div>
        <div className="taken">
          {taken
            .sort((a, b) => VALUE[a] - VALUE[b])
            .map((p, i) => (
              <i key={i}>{pieces[enemy + p.toUpperCase()]({})}</i>
            ))}
          {lead > 0 && <em>+{lead}</em>}
        </div>
      </div>
      <div className={`clock ${active ? 'active' : ''} ${ms < 20000 ? 'low' : ''}`}>{clock}</div>
    </div>
  )
}
