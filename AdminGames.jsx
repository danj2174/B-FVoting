import { useState, useEffect } from 'react'
import supabase from '../../lib/supabase'
import { Button, Card, Input, Modal, Select, ConfirmModal, Badge, EmptyState, LoadingSpinner } from '../../components/UI'
import { Plus, Lock, Unlock, Eye, Trash2, Users, ChevronDown, ChevronUp } from 'lucide-react'

export default function AdminGames() {
  const [seasons, setSeasons] = useState([])
  const [selectedSeason, setSelectedSeason] = useState('')
  const [games, setGames] = useState([])
  const [loading, setLoading] = useState(true)
  const [addModal, setAddModal] = useState(false)
  const [round, setRound] = useState('')
  const [opponent, setOpponent] = useState('')
  const [matchDate, setMatchDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [expandedGame, setExpandedGame] = useState(null)
  const [gameVoters, setGameVoters] = useState({})

  useEffect(() => { loadSeasons() }, [])
  useEffect(() => { if (selectedSeason) loadGames(selectedSeason) }, [selectedSeason])

  async function loadSeasons() {
    const { data } = await supabase.from('seasons').select('*').order('year', { ascending: false })
    setSeasons(data || [])
    if (data?.length) setSelectedSeason(data[0].id)
  }

  async function loadGames(seasonId) {
    setLoading(true)
    const { data } = await supabase
      .from('games')
      .select('*')
      .eq('season_id', seasonId)
      .order('round_number')
    setGames(data || [])
    setLoading(false)
  }

  async function loadVotersForGame(gameId) {
    if (gameVoters[gameId]) return
    const { data } = await supabase
      .from('votes')
      .select('voter_token, voter_name, points, player_id, players(first_name, last_name)')
      .eq('game_id', gameId)
    
    // Group by voter token
    const byVoter = {}
    data?.forEach(v => {
      if (!byVoter[v.voter_token]) byVoter[v.voter_token] = { name: v.voter_name || 'Anonymous', votes: [] }
      byVoter[v.voter_token].votes.push({ points: v.points, player: v.players })
    })
    setGameVoters(prev => ({ ...prev, [gameId]: Object.values(byVoter) }))
  }

  async function createGame() {
    if (!round) return
    setSaving(true)
    const { error } = await supabase.from('games').insert({
      season_id: selectedSeason,
      round_number: parseInt(round),
      opponent: opponent.trim() || null,
      match_date: matchDate || null,
    })
    setSaving(false)
    if (error) { alert('Error: ' + error.message); return }
    setRound(''); setOpponent(''); setMatchDate('')
    setAddModal(false)
    await loadGames(selectedSeason)
  }

  async function updateGame(id, fields) {
    await supabase.from('games').update(fields).eq('id', id)
    await loadGames(selectedSeason)
  }

  async function deleteGame() {
    await supabase.from('games').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null)
    await loadGames(selectedSeason)
  }

  function getGameStatus(game) {
    if (game.results_posted) return { label: 'Results Posted', variant: 'success' }
    if (game.voting_closed) return { label: 'Voting Closed', variant: 'warning' }
    if (game.voting_open) return { label: 'Voting Open', variant: 'success' }
    return { label: 'Setup', variant: 'gray' }
  }

  const nextRound = games.length ? Math.max(...games.map(g => g.round_number)) + 1 : 1

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-4xl text-tiger-yellow tracking-widest">GAMES</h1>
          <p className="text-gray-500 font-body text-sm">Manage rounds and voting</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Select
            value={selectedSeason}
            onChange={setSelectedSeason}
            options={seasons.map(s => ({ value: s.id, label: `${s.year} Season` }))}
          />
          <Button onClick={() => { setRound(String(nextRound)); setAddModal(true) }} disabled={!selectedSeason}>
            <Plus size={16} /> New Game
          </Button>
        </div>
      </div>

      {loading ? <LoadingSpinner /> : games.length === 0 ? (
        <EmptyState icon="🏆" title="NO GAMES YET" message="Create your first game to open voting." />
      ) : (
        <div className="space-y-3">
          {[...games].reverse().map(game => {
            const status = getGameStatus(game)
            const isExpanded = expandedGame === game.id
            return (
              <Card key={game.id} className={game.voting_open && !game.voting_closed ? 'border-green-700/40 shadow-lg shadow-green-900/10' : ''}>
                <div className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-display text-xl text-white tracking-widest">
                          ROUND {game.round_number}
                          {game.opponent && <span className="text-tiger-yellow"> vs {game.opponent.toUpperCase()}</span>}
                        </h3>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                      {game.match_date && (
                        <p className="text-gray-500 font-body text-xs mt-1">{new Date(game.match_date).toLocaleDateString()}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Voting controls */}
                      {!game.voting_open && !game.voting_closed && (
                        <Button size="sm" onClick={() => updateGame(game.id, { voting_open: true })}>
                          <Unlock size={12} /> Open Voting
                        </Button>
                      )}
                      {game.voting_open && !game.voting_closed && (
                        <Button size="sm" variant="secondary" onClick={() => updateGame(game.id, { voting_open: false, voting_closed: true })}>
                          <Lock size={12} /> Close Voting
                        </Button>
                      )}
                      {game.voting_closed && !game.results_posted && (
                        <Button size="sm" onClick={() => updateGame(game.id, { results_posted: true })}>
                          <Eye size={12} /> Post Results
                        </Button>
                      )}
                      {game.results_posted && (
                        <Button size="sm" variant="secondary" onClick={() => updateGame(game.id, { results_posted: false })}>
                          Unpublish
                        </Button>
                      )}
                      {/* View voters */}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          if (isExpanded) { setExpandedGame(null) }
                          else { await loadVotersForGame(game.id); setExpandedGame(game.id) }
                        }}
                      >
                        <Users size={12} />
                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(game)}
                        className="text-red-500 hover:text-red-400 hover:bg-red-900/20"
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Expanded voter view - admin only */}
                {isExpanded && (
                  <div className="border-t border-tiger-yellow/10 p-4 animate-slide-in">
                    <h4 className="font-body text-xs uppercase tracking-widest text-gray-500 mb-3">
                      Votes Cast — {gameVoters[game.id]?.length || 0} voter(s)
                    </h4>
                    {!gameVoters[game.id]?.length ? (
                      <p className="text-gray-600 font-body text-sm">No votes recorded yet.</p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {gameVoters[game.id].map((voter, idx) => (
                          <div key={idx} className="bg-tiger-black/50 px-3 py-2 flex items-center gap-4 flex-wrap">
                            <span className="font-body text-sm text-tiger-yellow min-w-[100px]">{voter.name}</span>
                            <div className="flex gap-3 flex-wrap">
                              {voter.votes.sort((a,b) => b.points - a.points).map((v, vi) => (
                                <span key={vi} className="font-body text-xs text-gray-300">
                                  <span className="text-tiger-yellow font-600">{v.points}pt</span> → {v.player?.first_name} {v.player?.last_name}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* Add Game Modal */}
      <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Create New Game" size="sm">
        <div className="space-y-4">
          <Input label="Round Number" type="number" value={round} onChange={setRound} placeholder="e.g. 1" required />
          <Input label="Opponent (optional)" value={opponent} onChange={setOpponent} placeholder="e.g. City FC" />
          <Input label="Match Date (optional)" type="date" value={matchDate} onChange={setMatchDate} />
          <Button onClick={createGame} disabled={saving || !round} className="w-full" size="lg">
            {saving ? 'Creating...' : 'Create Game'}
          </Button>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteGame}
        title="Delete Game"
        message={`Delete Round ${deleteTarget?.round_number}${deleteTarget?.opponent ? ` vs ${deleteTarget.opponent}` : ''}? All votes will be permanently deleted.`}
        danger
        doubleConfirm
      />
    </div>
  )
}
