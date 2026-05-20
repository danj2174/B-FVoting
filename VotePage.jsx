import { useState, useEffect } from 'react'
import supabase from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Button, Card, Badge, LoadingSpinner, EmptyState } from '../components/UI'
import { Trophy, Medal, Star, Check, User } from 'lucide-react'
import TigerLogo from '../components/TigerLogo'

const VOTE_LABELS = {
  3: { label: 'Best Player', icon: Trophy, color: 'text-yellow-400', bg: 'bg-yellow-400/10 border-yellow-400/40' },
  2: { label: 'Second Best', icon: Medal, color: 'text-gray-300', bg: 'bg-gray-400/10 border-gray-400/30' },
  1: { label: 'Third Best', icon: Star, color: 'text-amber-700', bg: 'bg-amber-900/20 border-amber-700/30' },
}

function getVoterToken() {
  let token = localStorage.getItem('tiger_voter_token')
  if (!token) {
    token = crypto.randomUUID()
    localStorage.setItem('tiger_voter_token', token)
  }
  return token
}

function getVoterDisplayName() {
  let name = localStorage.getItem('tiger_voter_name')
  return name || ''
}

export default function VotePage() {
  const { teamName } = useAuth()
  const [players, setPlayers] = useState([])
  const [activeGame, setActiveGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [votes, setVotes] = useState({ 3: null, 2: null, 1: null })
  const [voterName, setVoterName] = useState(getVoterDisplayName())
  const [nameSet, setNameSet] = useState(!!getVoterDisplayName())
  const [nameInput, setNameInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [alreadyVoted, setAlreadyVoted] = useState(false)
  const [activePoints, setActivePoints] = useState(3)
  const [error, setError] = useState('')

  const voterToken = getVoterToken()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      // Get active game (voting open)
      const { data: games } = await supabase
        .from('games')
        .select('*, seasons(year)')
        .eq('voting_open', true)
        .eq('voting_closed', false)
        .limit(1)
        .maybeSingle()

      if (games) {
        setActiveGame(games)
        // Check if already voted
        const { data: existingVotes } = await supabase
          .from('votes')
          .select('points, player_id')
          .eq('game_id', games.id)
          .eq('voter_token', voterToken)
        if (existingVotes && existingVotes.length > 0) {
          setAlreadyVoted(true)
        }
      }

      // Get active players
      const { data: playerData } = await supabase
        .from('players')
        .select('*')
        .eq('active', true)
        .order('last_name')
      setPlayers(playerData || [])
    } finally {
      setLoading(false)
    }
  }

  function selectPlayer(playerId, points) {
    setVotes(prev => {
      const newVotes = { ...prev }
      // Remove player from other slots
      Object.keys(newVotes).forEach(k => {
        if (newVotes[k] === playerId) newVotes[k] = null
      })
      newVotes[points] = playerId
      // Auto advance to next unselected
      return newVotes
    })
    // Auto advance
    const nextPoints = [3, 2, 1].find(p => p !== points && !votes[p])
    if (nextPoints) setActivePoints(nextPoints)
  }

  function handleSetName() {
    if (!nameInput.trim()) return
    const name = nameInput.trim()
    localStorage.setItem('tiger_voter_name', name)
    setVoterName(name)
    setNameSet(true)
  }

  async function handleSubmit() {
    if (!votes[3] || !votes[2] || !votes[1]) {
      setError('Please select all three votes before submitting.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const voteRows = [3, 2, 1].map(points => ({
        game_id: activeGame.id,
        voter_token: voterToken,
        player_id: votes[points],
        points,
        voter_name: voterName || 'Anonymous'
      }))
      const { error: insertError } = await supabase.from('votes').insert(voteRows)
      if (insertError) {
        if (insertError.code === '23505') {
          setAlreadyVoted(true)
        } else {
          setError('Error submitting votes: ' + insertError.message)
        }
      } else {
        setSubmitted(true)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!nameSet) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 space-y-8 animate-fade-in">
        <div className="text-center space-y-3">
          <TigerLogo size={64} className="mx-auto" />
          <h1 className="font-display text-4xl text-tiger-yellow tracking-widest">IDENTIFY YOURSELF</h1>
          <p className="text-gray-400 font-body">Enter your name to cast votes. This is stored locally on your device only.</p>
        </div>
        <Card className="p-6 space-y-4">
          <input
            type="text"
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSetName()}
            placeholder="Your first name"
            className="w-full bg-tiger-black border border-tiger-yellow/20 text-white font-body px-4 py-3 focus:outline-none focus:border-tiger-yellow/60 placeholder-gray-600 text-base"
            autoFocus
          />
          <Button onClick={handleSetName} disabled={!nameInput.trim()} size="lg" className="w-full">
            Continue →
          </Button>
        </Card>
      </div>
    )
  }

  if (!activeGame) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 animate-fade-in">
        <div className="text-center space-y-4 mb-8">
          <TigerLogo size={64} className="mx-auto opacity-40" />
          <h1 className="font-display text-4xl text-tiger-yellow tracking-widest">{teamName}</h1>
        </div>
        <EmptyState icon="🔒" title="NO ACTIVE VOTE" message="Voting is not currently open. Check back after your next game." />
      </div>
    )
  }

  if (alreadyVoted) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6 animate-fade-in">
        <div className="text-7xl">✅</div>
        <h2 className="font-display text-4xl text-tiger-yellow tracking-widest">VOTE CAST</h2>
        <p className="text-gray-400 font-body">You've already voted for Round {activeGame.round_number}. Results will be posted when admin closes voting.</p>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6 animate-fade-in">
        <div className="text-7xl animate-bounce">🐯</div>
        <h2 className="font-display text-4xl text-tiger-yellow tracking-widest">VOTES SUBMITTED!</h2>
        <p className="text-gray-400 font-body text-lg">Thanks {voterName}! Your votes for Round {activeGame.round_number} have been recorded.</p>
        <div className="space-y-3">
          {[3, 2, 1].map(pts => {
            const p = players.find(pl => pl.id === votes[pts])
            const cfg = VOTE_LABELS[pts]
            const Icon = cfg.icon
            return p ? (
              <div key={pts} className={`flex items-center gap-3 px-5 py-3 border ${cfg.bg}`}>
                <Icon size={18} className={cfg.color} />
                <span className="font-body text-sm text-gray-300 uppercase tracking-wider">{cfg.label}</span>
                <span className="ml-auto font-body font-600 text-white">{p.first_name} {p.last_name}</span>
              </div>
            ) : null
          })}
        </div>
      </div>
    )
  }

  const allSelected = votes[3] && votes[2] && votes[1]

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="text-center space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl text-tiger-yellow tracking-widest">{teamName}</h1>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Badge variant="success">Voting Open</Badge>
          <span className="text-gray-400 font-body text-sm">Round {activeGame.round_number}{activeGame.opponent ? ` vs ${activeGame.opponent}` : ''}</span>
          {activeGame.match_date && <span className="text-gray-500 font-body text-xs">{new Date(activeGame.match_date).toLocaleDateString()}</span>}
        </div>
        <p className="text-gray-500 font-body text-xs mt-1">Voting as: <span className="text-tiger-yellow">{voterName}</span></p>
      </div>

      {/* Vote slot selector */}
      <div className="grid grid-cols-3 gap-2">
        {[3, 2, 1].map(pts => {
          const cfg = VOTE_LABELS[pts]
          const Icon = cfg.icon
          const selected = votes[pts]
          const player = players.find(p => p.id === selected)
          const isActive = activePoints === pts
          return (
            <button
              key={pts}
              onClick={() => setActivePoints(pts)}
              className={`p-3 sm:p-4 border transition-all duration-200 text-center ${
                isActive ? `${cfg.bg} scale-105 shadow-lg` :
                selected ? 'bg-tiger-gray/50 border-tiger-yellow/20' :
                'bg-tiger-gray/20 border-white/5 hover:border-tiger-yellow/20'
              }`}
            >
              <Icon size={20} className={`mx-auto mb-1 ${selected ? cfg.color : 'text-gray-600'}`} />
              <div className={`font-body text-xs uppercase tracking-wider ${selected ? 'text-gray-300' : 'text-gray-600'}`}>{cfg.label}</div>
              {player && (
                <div className="mt-1.5 font-body text-xs font-600 text-white truncate">
                  {player.first_name} {player.last_name}
                </div>
              )}
              {!player && (
                <div className="mt-1.5 font-body text-xs text-gray-600">— Select —</div>
              )}
              <div className={`font-display text-2xl mt-0.5 ${selected ? cfg.color : 'text-gray-700'}`}>{pts} pts</div>
            </button>
          )
        })}
      </div>

      {/* Player list */}
      <Card className="overflow-hidden">
        <div className="p-3 border-b border-tiger-yellow/10 flex items-center justify-between">
          <span className="font-body text-xs uppercase tracking-widest text-gray-500">
            Select for: <span className={VOTE_LABELS[activePoints].color}>{VOTE_LABELS[activePoints].label}</span>
          </span>
          <span className="font-body text-xs text-gray-600">{players.length} players</span>
        </div>
        <div className="divide-y divide-tiger-yellow/5 max-h-[50vh] overflow-y-auto">
          {players.map(player => {
            const isSelected = Object.values(votes).includes(player.id)
            const isCurrentSlot = votes[activePoints] === player.id
            return (
              <button
                key={player.id}
                onClick={() => selectPlayer(player.id, activePoints)}
                className={`w-full flex items-center gap-3 px-4 py-3 sm:py-4 transition-all duration-150 text-left
                  ${isCurrentSlot ? 'bg-tiger-yellow/15 border-l-4 border-tiger-yellow' :
                    isSelected ? 'bg-tiger-yellow/5 border-l-4 border-transparent opacity-60' :
                    'hover:bg-tiger-yellow/5 border-l-4 border-transparent'
                  }`}
              >
                <div className={`w-8 h-8 flex items-center justify-center flex-shrink-0 ${isCurrentSlot ? 'bg-tiger-yellow text-tiger-black' : isSelected ? 'bg-tiger-yellow/20 text-tiger-yellow' : 'bg-white/5 text-gray-600'}`}>
                  {isCurrentSlot ? <Check size={16} /> : <User size={14} />}
                </div>
                <div>
                  <div className="font-body font-600 text-white text-sm">{player.first_name} {player.last_name}</div>
                </div>
                {isSelected && !isCurrentSlot && (
                  <div className="ml-auto">
                    {[3, 2, 1].map(pts => votes[pts] === player.id ? (
                      <Badge key={pts} variant="default">{pts} pts</Badge>
                    ) : null)}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </Card>

      {error && (
        <div className="bg-red-900/20 border border-red-700/30 px-4 py-3">
          <p className="text-red-400 font-body text-sm">{error}</p>
        </div>
      )}

      <Button
        onClick={handleSubmit}
        disabled={!allSelected || submitting}
        size="xl"
        className="w-full"
      >
        {submitting ? 'Submitting...' : allSelected ? '🐯 Submit Votes' : `Select ${[3,2,1].filter(p => !votes[p]).length} more player(s)`}
      </Button>
    </div>
  )
}
