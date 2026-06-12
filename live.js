export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=1800');
  const endpoints = [
    'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard',
    'https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world.cup/scoreboard',
    'https://site.web.api.espn.com/apis/v2/sports/soccer/fifa.world/scoreboard'
  ];
  let raw = null;
  for (const url of endpoints) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (r.ok) { raw = await r.json(); break; }
    } catch (_) {}
  }
  if (!raw) return res.status(200).json({ today: [], tomorrow: [], scorers: [], cardsTable: [], note: 'No data source available yet.' });
  const events = raw.events || [];
  const now = new Date();
  const cdmx = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
  const todayKey = cdmx(now);
  const tomorrowKey = cdmx(new Date(now.getTime() + 86400000));
  const mapGame = ev => {
    const comp = ev.competitions?.[0] || {};
    const competitors = (comp.competitors || []).map(c => ({ team: c.team || {}, score: c.score ?? '-' }));
    return {
      id: ev.id,
      date: ev.date,
      venue: comp.venue?.fullName || comp.venue?.name || '',
      location: [comp.venue?.address?.city, comp.venue?.address?.country].filter(Boolean).join(', '),
      status: ev.status?.type?.description || ev.status?.type?.shortDetail || '',
      competitors,
      scorers: [],
      cards: [],
      stats: {}
    };
  };
  const today = events.filter(e => cdmx(e.date) === todayKey).map(mapGame);
  const tomorrow = events.filter(e => cdmx(e.date) === tomorrowKey).map(e => {
    const g = mapGame(e); return { home: g.competitors[0]?.team?.displayName || 'Por definir', away: g.competitors[1]?.team?.displayName || 'Por definir', date: g.date, venue: g.venue };
  });
  res.status(200).json({ today, tomorrow, scorers: [], cardsTable: [], source: 'ESPN public scoreboard proxy', updatedAt: new Date().toISOString() });
}
