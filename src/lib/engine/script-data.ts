/**
 * THE SCRIPT — "Owning a Piece of a Sports Team" (The Institutional
 * Investor's Playbook · Episode 7). The complete premium script
 * (_Owning_a_Piece_of_a_Sports_Team_SCRIPT.md), structured as
 * chapters → beats. Every beat carries the exact voiceover text plus the
 * on-screen scene direction from the script's [VISUAL], [BEAT], [TONE]
 * and [SRC] notes.
 *
 * Spine question: what do you actually own when you own a piece of a
 * sports team — and what did institutional capital take before you
 * arrived? Cold open + six acts, two full case arcs (Diamond Sports; the
 * New York Liberty), one artifact (the Five Doors Matrix).
 *
 * IIP scene families (scenes-playbook.ts / scenes-playbook-2.ts):
 *   clauseDoc · dealWave · rulebookTable · keys · yearbook · methodology ·
 *   appraisal · controlSplit · threeClauses · twoPrices · clocks ·
 *   exitLock · liberty · womens · land · engine · diamond · fence ·
 *   bullLedger · fiveDoors
 * Reused generic scenes: host · bigText · statCards · chartTwin ·
 *   chartJourney · pieChart · quoteCard · commentPrompt · endScreen
 */

export interface BeatSpec {
  /** Voiceover text (verbatim from the script) */
  vo: string;
  /** ms of silence after this beat */
  pauseAfter?: number;
  /** scene props; `sceneKey` groups consecutive beats into one continuous scene */
  scene: { type: string; sceneKey: string; [k: string]: unknown };
  /** per-beat vocal direction → TTS rate/pitch offsets */
  voStyle?: 'calm' | 'neutral' | 'urgent' | 'reveal' | 'quote';
  /** a completely different Edge voice for this beat */
  voice?: string;
  /** duck the BGM to near-silence just before this beat's payoff line */
  dropOut?: boolean;
}

export interface ChapterSpec {
  id: string;
  title: string;
  beats: BeatSpec[];
  /** U7: the VO-cache key namespace this chapter occupies (defaults to
   *  its cut-array position). The reorder keeps every cached mp3/sidecar
   *  key stable. */
  voiceKeyCi?: number;
}

const P = (type: string, sceneKey: string, props: Record<string, unknown> = {}) => ({
  type,
  sceneKey,
  ...props,
});

export const SCRIPT: ChapterSpec[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 01 | COLD OPEN — THE CLAUSE — 00:00–00:52
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch1',
    title: 'The rulebook paragraph',
    beats: [
      {
        vo: 'In August 2024, the owners of the National Football League added a new paragraph to their rulebook.',
        pauseAfter: 420,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('clauseDoc', 'c1-clause', {
          opening: true,
          mode: 'read',
        }),
      },
      {
        vo: 'Read it the way you would read any contract someone wants you to sign. An approved fund may buy up to ten percent of a team.',
        pauseAfter: 360,
        voStyle: 'reveal',
        scene: P('clauseDoc', 'c1-clause', {
          highlight: 'ten',
        }),
      },
      {
        vo: 'It must hold for at least six years. It receives no voting rights.',
        pauseAfter: 380,
        scene: P('clauseDoc', 'c1-clause', {
          highlight: 'vote',
        }),
      },
      {
        vo: 'And the list of funds permitted to do this is approved by three-quarters of the owners — the same owners whose asking prices those funds will help set.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('clauseDoc', 'c1-clause', {
          highlight: 'approve',
        }),
      },
      {
        vo: 'If you run a family office, this is the most interesting document in American finance. It is a price of admission, written by the sellers.',
        pauseAfter: 520,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c1-admission', {
          lines: ['A PRICE OF ADMISSION', 'WRITTEN BY THE SELLERS'],
          opening: true,
        }),
      },
      {
        vo: 'This episode is about what that paragraph does to your money — and about the four other doors it leaves open.',
        pauseAfter: 700,
        voStyle: 'calm',
        scene: P('host', 'c1-host', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'heroPresent',
          entrance: 'walk',
          headline: 'What that paragraph does\nto your money.',
          sub: 'And the four other doors it leaves open.',
          kicker: 'THE INSTITUTIONAL INVESTOR\u2019S PLAYBOOK \u00b7 EP. 7',
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 02 | ACT I — THE GATE — 00:52–05:01
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch2',
    title: 'The gate — who gets to buy',
    beats: [
      {
        vo: 'The paragraph did not appear in a vacuum. In 2018, private-equity deals in sports ran at roughly fifty a year. In 2025, the count was one hundred ninety-two.',
        pauseAfter: 420,
        scene: P('dealWave', 'c2-wave', {
          opening: true,
        }),
      },
      {
        vo: 'By the latest industry tally, seventy-four North American teams now carry private-equity involvement somewhere in their ownership chain. The money did not arrive team by team. It arrived as an industry.',
        pauseAfter: 520,
        scene: P('dealWave', 'c2-wave', {
          teams: true,
        }),
      },
      {
        vo: 'And here is the part that stings for this audience specifically. American wealth exploded over the same window — two hundred forty-three billionaires in 2000, nine hundred two by 2025. The number of people who could write a nine-figure cheque grew nearly fourfold.',
        pauseAfter: 460,
        scene: P('dealWave', 'c2-curves', {
          opening: true,
          curves: true,
        }),
      },
      {
        vo: 'Yet J.P. Morgan estimates franchise values compounded at roughly twelve percent a year since 2000 — faster than the wealth chasing them. Six of the eight largest team sales in history have occurred since 2022.',
        pauseAfter: 500,
        scene: P('dealWave', 'c2-curves', {
          faster: true,
        }),
      },
      {
        vo: 'In plain terms: if you sold your company in 2019 and allowed yourself the fantasy of a team, the fantasy repriced while you were reading the pitch deck. You got richer. The asset got scarcer relative to your money.',
        pauseAfter: 420,
        voStyle: 'calm',
        scene: P('host', 'c2-pricedout', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'The fantasy repriced\nwhile you read the deck.',
          sub: 'Not by a crash \u2014 by a queue.',
          kicker: 'THE GATE \u00b7 ACT I',
        }),
      },
      {
        vo: 'That is what it means to be priced out of control ownership — not by a crash, but by a queue. A fund arrives with committed capital and a mandate to deploy it. You arrive with one cheque and a dream. The seller can tell the difference.',
        pauseAfter: 620,
        voStyle: 'reveal',
        scene: P('host', 'c2-pricedout', {
          punch: true,
        }),
      },
      {
        vo: 'So here is the first thing the brochures leave out. What you can buy is decided by the sellers\u2019 rulebook — and no two leagues write the same one.',
        pauseAfter: 460,
        dropOut: true,
        scene: P('rulebookTable', 'c2-rulebook', {
          opening: true,
          row: 'nfl',
        }),
      },
      {
        vo: 'The NFL: ten percent per team, six-year minimum, no votes, seven approved firms — Arctos, Ares and Sixth Street among them, alongside a consortium that includes Blackstone and Carlyle.',
        pauseAfter: 380,
        scene: P('rulebookTable', 'c2-rulebook', {
          row: 'nfl',
        }),
      },
      {
        vo: 'Baseball opened its door at fifteen percent per fund — and uniquely, no limit on how many clubs a single fund may hold. The NBA allows twenty percent, the NHL thirty, but both typically cap a fund at five teams.',
        pauseAfter: 380,
        scene: P('rulebookTable', 'c2-rulebook', {
          row: 'nbanhl',
        }),
      },
      {
        vo: 'And the NWSL — women\u2019s soccer — will let a fund own a club outright. One hundred percent. Europe is another continent in every sense: France\u2019s Ligue 1 and Italy\u2019s Serie A permit majority, even total ownership.',
        pauseAfter: 520,
        scene: P('rulebookTable', 'c2-rulebook', {
          row: 'nwsl',
        }),
      },
      {
        vo: 'Strip the jargon and the map is simple. In America, you are a passenger. In Europe, you can drive.',
        pauseAfter: 300,
        voStyle: 'reveal',
        scene: P('bigText', 'c2-map', {
          lines: ['AMERICA: A PASSENGER', 'EUROPE: THE DRIVER', 'WOMEN\u2019S SOCCER: OWN THE CAR'],
          opening: true,
        }),
      },
      {
        vo: 'In women\u2019s soccer, you can own the car. The cheque can be the same size in all three places. The rights are not.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('bigText', 'c2-map', {
          rights: true,
        }),
      },
      {
        vo: 'Which is why the smartest money stopped shopping for teams and started shopping for keys. This February, KKR agreed to acquire Arctos Partners — the Dallas firm whose approvals reach into all five major American leagues — for an initial consideration of one point four billion dollars.',
        pauseAfter: 460,
        scene: P('keys', 'c2-keys', {
          opening: true,
        }),
      },
      {
        vo: 'Look at what that cheque actually buys. Not a portfolio of stakes. A set of permissions: regulatory status that took years to accumulate, now convertible into permanent access.',
        pauseAfter: 460,
        scene: P('keys', 'c2-keys', {
          permissions: true,
        }),
      },
      {
        vo: 'The same logic runs abroad — American firms now account for roughly a third of top-division European club takeovers. Control where the rules allow it; a passenger seat where they don\u2019t.',
        pauseAfter: 420,
        scene: P('keys', 'c2-keys', {
          europe: true,
        }),
      },
      {
        vo: 'Europe even permits the structure America forbids: multi-club ownership. City Football Group and the Red Bull network run portfolios of clubs across different competitions, sharing scouting, data and commercial machinery.',
        pauseAfter: 380,
        scene: P('keys', 'c2-keys', {
          mco: true,
        }),
      },
      {
        vo: 'UEFA draws the line where common ownership compromises a competition\u2019s integrity — so the shares go into blind trusts, and the paperwork learns to dance.',
        pauseAfter: 360,
        scene: P('keys', 'c2-keys', {
          mco: true,
          trusts: true,
        }),
      },
      {
        vo: 'Los Angeles FC\u2019s ownership group bought ninety-six point five percent of Grasshopper Club Zurich. An American MLS club, owning a Swiss one, outright. Try writing that sentence under NFL rules.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('keys', 'c2-keys', {
          lafc: true,
        }),
      },
      {
        vo: 'So the first question changes. Forget what a team costs — ask which rulebook will admit you, and as what. Because that answer decides what the famous returns actually mean — for you.',
        pauseAfter: 700,
        voStyle: 'calm',
        scene: P('host', 'c2-close', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'count2',
          headline: 'Which rulebook admits you\n— and as what?',
          sub: 'That answer decides what the famous returns mean \u2014 for you.',
          kicker: 'THE GATE \u00b7 ACT I',
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 03 | ACT II — THE YEARBOOK — 05:01–09:07
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch3',
    title: 'The yearbook — the returns, honestly',
    beats: [
      {
        vo: 'The number that sells all of this is sixteen percent. The Ross-Arctos Sports Franchise Index reports a sixteen percent annualized return over the ten years ending in the first quarter of 2026. Over the long haul, thirteen point zero nine percent a year since 1961.',
        pauseAfter: 440,
        scene: P('yearbook', 'c3-index', {
          opening: true,
        }),
      },
      {
        vo: 'J.P. Morgan\u2019s independent estimate lands near twelve percent since 2000. And the risk column looks better still: volatility of eight point four seven percent, against the S&P 500\u2019s eighteen point eight two, with a correlation to equities near zero.',
        pauseAfter: 420,
        scene: P('yearbook', 'c3-index', {
          vol: true,
        }),
      },
      {
        vo: 'In 2008, franchise values rose seven point three percent while the S&P fell thirty-eight point five. They held up again in 2022.',
        pauseAfter: 460,
        scene: P('yearbook', 'c3-index', {
          s2008: true,
        }),
      },
      {
        vo: 'And Bloomberg\u2019s twenty-year comparison adds the final polish: twelve percent a year for franchises, ten for the S&P 500 — and nearly fifteen for private equity as a whole. Notice the third column.',
        pauseAfter: 480,
        scene: P('yearbook', 'c3-index', {
          bloomberg: true,
        }),
      },
      {
        vo: 'The asset class beat the index it is sold against, and trailed the industry selling it. That column rarely makes the slide.',
        pauseAfter: 520,
        voStyle: 'reveal',
        scene: P('bigText', 'c3-third', {
          lines: ['THE THIRD COLUMN', 'RARELY MAKES THE SLIDE'],
          opening: true,
        }),
      },
      {
        vo: 'If you allocate capital for a living, you know what the first two columns do to an investment committee. They end the meeting.',
        pauseAfter: 620,
        voStyle: 'calm',
        scene: P('host', 'c3-committee', {
          stage: 'spot',
          expression: 'wry',
          gesture: 'present',
          headline: 'The first two columns\nend the meeting.',
          sub: 'If you allocate capital for a living, you know.',
          kicker: 'THE YEARBOOK \u00b7 ACT II',
        }),
      },
      {
        vo: 'Now read the methodology, because the index is honest about what it is. It is built from transactions — sales, stakes, marks. Which means it photographs the teams that sold, at the prices buyers chose to pay.',
        pauseAfter: 420,
        scene: P('methodology', 'c3-method', {
          opening: true,
        }),
      },
      {
        vo: 'The franchise that failed, the sale at a loss, the owner who held through a lost decade — they are not in the frame. An index constructed from sales data is a record of survivors. The mark you are shown is the mark someone chose to transact at.',
        pauseAfter: 440,
        scene: P('methodology', 'c3-method', {
          survivors: true,
        }),
      },
      {
        vo: 'The methodology itself concedes that its models carry sources of error, and that the results are not indicative of future performance. That sentence is in the document. It is rarely in the pitch.',
        pauseAfter: 520,
        scene: P('methodology', 'c3-method', {
          concede: true,
        }),
      },
      {
        vo: 'And here is the claim that circulates in every sports-fund presentation, with the correction it deserves. \u201cSports teams are a low-volatility asset.\u201d',
        pauseAfter: 420,
        voStyle: 'quote',
        scene: P('appraisal', 'c3-claim', {
          opening: true,
        }),
      },
      {
        vo: 'The eight point four seven is real arithmetic — computed from valuations that update only when a team actually sells. Between sales, the price does not move because there is no price.',
        pauseAfter: 400,
        scene: P('appraisal', 'c3-claim', {
          arithmetic: true,
        }),
      },
      {
        vo: 'A house appraised once a decade will show remarkably stable returns. The stability is manufactured by the absence of quotations, not by the absence of risk.',
        pauseAfter: 480,
        scene: P('appraisal', 'c3-claim', {
          house: true,
        }),
      },
      {
        vo: 'The eight point four seven is not the volatility of the asset. It is the volatility of the appraisal.',
        pauseAfter: 700,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c3-appraisal', {
          lines: ['NOT THE VOLATILITY OF THE ASSET', 'THE VOLATILITY OF THE APPRAISAL'],
          opening: true,
        }),
      },
      {
        vo: 'If your statement ever shows a sports stake \u201cunchanged\u201d for three years, nothing has been tested. The market has simply not been asked.',
        pauseAfter: 620,
        voStyle: 'calm',
        scene: P('host', 'c3-untested', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'Nothing has been tested.',
          sub: 'The market has simply not been asked.',
          kicker: 'THE YEARBOOK \u00b7 ACT II',
        }),
      },
      {
        vo: 'And part of the return itself is the new capital. Only four franchises were added across the four major leagues in twenty-five years. The scarcity is real — closed leagues, no relegation, expansion on a leash.',
        pauseAfter: 420,
        scene: P('methodology', 'c3-supply', {
          opening: true,
          supply: true,
        }),
      },
      {
        vo: 'But the buyer pool changed shape. Funds with billions of committed capital now bid against those nine hundred two billionaires, and six of the eight largest sales in history came after 2022.',
        pauseAfter: 400,
        scene: P('methodology', 'c3-supply', {
          pool: true,
        }),
      },
      {
        vo: 'When abundant capital chases a fixed supply, some of what looks like appreciation is simply the buyers outbidding each other — the door fee rising, not the building growing.',
        pauseAfter: 460,
        voStyle: 'reveal',
        scene: P('methodology', 'c3-supply', {
          doorfee: true,
        }),
      },
      {
        vo: 'And the famous independence is conditional. The record shows this asset\u2019s cycle runs on two recurring \u201cone-time\u201d events: media-rights renewals and collective bargaining negotiations. Those are regime changes — the whole league reprices at once, on a calendar you do not control. Low correlation with the stock market means a different calendar, not immunity from events.',
        pauseAfter: 560,
        scene: P('methodology', 'c3-supply', {
          calendar: true,
        }),
      },
      {
        vo: 'The index tells you what the survivors earned, in a market that marks its prices at the door. It cannot tell you what your stake will earn. Your stake is a contract — so let us read one.',
        pauseAfter: 700,
        voStyle: 'reveal',
        scene: P('host', 'c3-close', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'heroPresent',
          headline: 'Your stake is a contract.',
          sub: 'So let us read one.',
          kicker: 'THE YEARBOOK \u00b7 ACT II',
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 04 | ACT III — THE CLAUSE — 09:07–14:05
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch4',
    title: 'The clause — what you actually own',
    beats: [
      {
        vo: 'Every sports investment is one of two animals: control, or a slice. Control means what it says — the board, the management, the strategy — subject to the league\u2019s fitness-for-ownership rules, and usually billions of dollars, often with debt.',
        pauseAfter: 440,
        scene: P('controlSplit', 'c4-control', {
          opening: true,
        }),
      },
      {
        vo: 'When Michael Andlauer bought the Ottawa Senators for a figure near a billion, he bought a job. Control is a fitness test, a debt package, and an operating responsibility — the league vets your character, your capital structure, and your plans for the building.',
        pauseAfter: 420,
        scene: P('controlSplit', 'c4-control', {
          job: true,
        }),
      },
      {
        vo: 'A minority stake is the opposite arrangement. The funds take common shares without voting rights. Influence arrives indirectly — board representation, contractual protections — but never a veto.',
        pauseAfter: 460,
        scene: P('controlSplit', 'c4-control', {
          minority: true,
        }),
      },
      {
        vo: 'David Samson, who ran the Miami Marlins, put it plainly: the funds have no seat at the table on trades, signings, or payroll. You can be ten percent of a football team and have less say over its future than a season-ticket holder with a loud voice.',
        pauseAfter: 480,
        voStyle: 'quote',
        scene: P('quoteCard', 'c4-samson', {
          kicker: 'DAVID SAMSON \u00b7 FORMER PRESIDENT, MIAMI MARLINS',
          lines: ['The funds have no seat at the table on trades, signings, or payroll.'],
        }),
      },
      {
        vo: 'What you own is economics, not agency. And your risk, in a slice, is the league\u2019s risk — the media deal, the labor agreement — not the general manager\u2019s draft. You have bought the league\u2019s weather, not the team\u2019s decisions.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('host', 'c4-weather', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'You bought the league\u2019s\nweather.',
          sub: 'Not the team\u2019s decisions.',
          kicker: 'THE CLAUSE \u00b7 ACT III',
        }),
      },
      {
        vo: 'Three clauses do the quiet work. Drag-along rights: when the controlling owner sells, you sell — your timing, your tax year, your plans, subordinated to theirs.',
        pauseAfter: 420,
        scene: P('threeClauses', 'c4-clauses', {
          opening: true,
          clause: 'drag',
        }),
      },
      {
        vo: 'Look-through provisions: the league may examine your entire ownership chain — affiliates, co-investors, the people behind your people.',
        pauseAfter: 380,
        scene: P('threeClauses', 'c4-clauses', {
          clause: 'look',
        }),
      },
      {
        vo: 'And suitability: investment documents can permit a forced transfer if an investor is deemed unsuitable.',
        pauseAfter: 440,
        scene: P('threeClauses', 'c4-clauses', {
          clause: 'suit',
        }),
      },
      {
        vo: 'In plain English: they can make you sell, they can inspect your partners, and they can show you the door.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('bigText', 'c4-plain', {
          lines: ['THEY CAN MAKE YOU SELL', 'THEY CAN INSPECT YOUR PARTNERS', 'THEY CAN SHOW YOU THE DOOR'],
          opening: true,
        }),
      },
      {
        vo: 'If your family\u2019s name sits on that cap table, your family\u2019s conduct is now a financial asset — or a liability.',
        pauseAfter: 620,
        voStyle: 'calm',
        scene: P('host', 'c4-conduct', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'Your family\u2019s conduct is\nnow a financial asset.',
          sub: 'Or a liability.',
          kicker: 'THE CLAUSE \u00b7 ACT III',
        }),
      },
      {
        vo: 'And the price of a slice is not the price of the whole. A recent minority sale in the Miami Dolphins was struck at a valuation implying twelve and a half billion dollars for the enterprise — against a standalone franchise estimate near eleven billion.',
        pauseAfter: 460,
        scene: P('twoPrices', 'c4-prices', {
          opening: true,
        }),
      },
      {
        vo: 'Textbooks say minority stakes trade at a discount to control. When seven approved funds compete for ten percent of a scarce asset, the discount can invert. The slice and the whole are priced in different rooms, by different buyers, for different rights.',
        pauseAfter: 520,
        scene: P('twoPrices', 'c4-prices', {
          invert: true,
        }),
      },
      {
        vo: 'For a patient holder, that gap is the trade: buy the slice at the minority mark, wait for a control sale at a control multiple. The catch is the wait — and the drag-along decides when it ends.',
        pauseAfter: 560,
        voStyle: 'calm',
        scene: P('host', 'c4-gap', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'The gap is the trade.',
          sub: 'The catch is the wait \u2014 and the drag-along decides when it ends.',
          kicker: 'THE CLAUSE \u00b7 ACT III',
        }),
      },
      {
        vo: 'Which is why most private capital arrives through funds. Arctos has raised over seven billion dollars and committed more than four billion across thirty-eight investments. Ares closed its sports fund at three point seven billion. Apollo is raising permanent-capital structures of five to six billion.',
        pauseAfter: 440,
        scene: P('statCards', 'c4-funds', {
          sceneTitle: 'The fund machines, plainly',
          source: 'Arctos \u00b7 Ares \u00b7 Apollo \u2014 fund disclosures, 2024\u20132026',
          cards: [
            { big: '$7B+', label: 'Arctos raised', tone: 'gold' },
            { big: '$3.7B', label: 'Ares sports fund', tone: 'up' },
            { big: '$5\u20136B', label: 'Apollo permanent', tone: 'up' },
          ],
        }),
      },
      {
        vo: 'A fund buys you diversification across teams and leagues — and a seat far from the field. What the fee layer does to that return is its own audit; we have done that episode. The most sophisticated families run a hybrid: funds for breadth, direct capital only where they can add something the league cannot buy.',
        pauseAfter: 560,
        scene: P('host', 'c4-funds2', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'A seat far from the field.',
          sub: 'Funds for breadth \u2014 direct capital only where you add what the league cannot buy.',
          kicker: 'THE CLAUSE \u00b7 ACT III',
        }),
      },
      {
        vo: 'But notice the clocks. A standard private-equity fund lives five to seven years. The NFL requires a six-year hold. Media deals — the engine of value — run seven to ten. The asset outlives the vehicle.',
        pauseAfter: 440,
        scene: P('clocks', 'c4-clocks', {
          opening: true,
        }),
      },
      {
        vo: 'Arctos answered with evergreen structures that never end; Apollo with permanent capital; KKR\u2019s acquisition aligns the fund\u2019s duration with the asset\u2019s. We took evergreen mechanics apart in the semi-liquidity episode.',
        pauseAfter: 400,
        scene: P('clocks', 'c4-clocks', {
          evergreen: true,
        }),
      },
      {
        vo: 'The short version: \u201cno end date\u201d is a feature for the manager and a question for you.',
        pauseAfter: 480,
        voStyle: 'reveal',
        scene: P('clocks', 'c4-clocks', {
          shortVersion: true,
        }),
      },
      {
        vo: 'And the exit? There is virtually no established secondary market for franchise stakes. Every sale needs approval from the league and the commissioner, and the buyer pool is narrow.',
        pauseAfter: 420,
        scene: P('exitLock', 'c4-exit', {
          opening: true,
        }),
      },
      {
        vo: 'Venture capital built itself a pressure valve — by one industry estimate, secondaries carried seventy-one percent of exit dollars in 2024. Sports has no such valve. You leave when the league, the owner, and the drag-along agree you leave. For a family balance sheet, that lock is a planning input, not a footnote.',
        pauseAfter: 640,
        scene: P('exitLock', 'c4-exit', {
          vc: true,
        }),
      },
      {
        vo: 'You are not buying a team. You are buying a clause.',
        pauseAfter: 700,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c4-buyaclause', {
          lines: ['NOT A TEAM', 'A CLAUSE'],
          opening: true,
        }),
      },
      {
        vo: 'Which sharpens the investor\u2019s question. If the terms are the asset, where are the terms still generous? Where does a private buyer still get control, cash flow, and an exit they can choose? There is an answer. It is not where the trophies are.',
        pauseAfter: 700,
        voStyle: 'calm',
        scene: P('host', 'c4-tease', {
          stage: 'spot',
          expression: 'curious',
          gesture: 'heroPresent',
          headline: 'Where are the terms\nstill generous?',
          sub: 'There is an answer. It is not where the trophies are.',
          kicker: 'THE CLAUSE \u00b7 ACT III',
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 05 | ACT IV — THE CHEAP SEATS ARE GONE — 14:05–18:30
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch5',
    title: 'The cheap seats are gone',
    beats: [
      {
        vo: 'In 2019, James Dolan sold the New York Liberty. He had, by his own admission, lost over one hundred million dollars on the team. The buyers — an investment group led by Clara Wu Tsai and Joseph Tsai — paid a reported twelve to fourteen million. A franchise in the world\u2019s richest media market, priced below a good apartment.',
        pauseAfter: 520,
        scene: P('liberty', 'c5-liberty', {
          opening: true,
        }),
      },
      {
        vo: 'Six years later, a minority stake in the same franchise was reportedly sold at a valuation of four hundred fifty million dollars.',
        pauseAfter: 640,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('liberty', 'c5-liberty', {
          now: true,
        }),
      },
      {
        vo: 'The team did not change. The contract did.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('bigText', 'c5-spine', {
          lines: ['THE TEAM DID NOT CHANGE', 'THE CONTRACT DID'],
          opening: true,
        }),
      },
      {
        vo: 'The WNBA signed an eleven-year, two point two billion dollar national media deal with Disney, Amazon and NBCUniversal. The 2024 season drew its highest attendance in twenty-two years, with record merchandise sales. Valuations across the league now exceed two hundred million dollars, and industry analysts project at least one franchise reaching a billion by 2030.',
        pauseAfter: 520,
        scene: P('liberty', 'c5-liberty', {
          wnba: true,
        }),
      },
      {
        vo: 'That is the lesson of the reversal, and it is the spine of this entire episode: the media contract repriced the asset. Not new seats. Not a new arena. A signature on a distribution deal.',
        pauseAfter: 480,
        voStyle: 'reveal',
        scene: P('host', 'c5-spine2', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'heroPresent',
          headline: 'The media contract repriced\nthe asset.',
          sub: 'Not new seats. Not a new arena. A signature on a distribution deal.',
          kicker: 'THE CHEAP SEATS ARE GONE \u00b7 ACT IV',
        }),
      },
      {
        vo: 'Hold that thought — we are going to meet the same engine running in the opposite direction.',
        pauseAfter: 620,
        voStyle: 'calm',
        scene: P('host', 'c5-hold', {
          stage: 'spot',
          expression: 'curious',
          gesture: 'present',
          headline: 'Hold that thought.',
          sub: 'The same engine, running in the opposite direction.',
          kicker: 'THE CHEAP SEATS ARE GONE \u00b7 ACT IV',
        }),
      },
      {
        vo: 'And here the rulebook bends. Since 2024, the NWSL has permitted majority — even hundred-percent — ownership of a single club. Sixth Street put one hundred twenty-five million dollars into launching Bay FC, then built the Bay Collective, a multi-club women\u2019s soccer platform. Carlyle owns Seattle\u2019s Reign. Monarch Collective holds Angel City, San Diego\u2019s Wave, and Boston\u2019s BOS Nation.',
        pauseAfter: 460,
        scene: P('womens', 'c5-womens', {
          opening: true,
        }),
      },
      {
        vo: 'Ariel Investments raised a two-hundred-fifty-million-dollar fund for women\u2019s sports. Global revenue from women\u2019s elite sport reached an estimated two point three five billion dollars in 2025. The cheap seats in the men\u2019s majors are gone; the growth now sits at the edges, where control is still for sale.',
        pauseAfter: 480,
        scene: P('womens', 'c5-womens', {
          growth: true,
        }),
      },
      {
        vo: 'The supply is being monetized on a schedule: the NWSL plans two new franchises by 2026 and is weighing a second division; the WNBA plans five new teams by 2030. Expansion fees are revenue. Even scarcity now has a product roadmap.',
        pauseAfter: 460,
        scene: P('womens', 'c5-womens', {
          supply: true,
        }),
      },
      {
        vo: 'The other side, because there is one. WNBA players currently share nine point three percent of league revenue; the NBA\u2019s arrangement is fifty percent. That gap is a negotiation waiting to happen — and a collective bargaining agreement is exactly the kind of event that reprices a league overnight.',
        pauseAfter: 440,
        scene: P('womens', 'c5-womens', {
          risk: true,
        }),
      },
      {
        vo: 'Women\u2019s sport also leans more on star power than on team loyalty. Interest that arrives with a star can leave with one.',
        pauseAfter: 560,
        scene: P('womens', 'c5-womens', {
          star: true,
        }),
      },
      {
        vo: 'The second edge is land. The Atlanta Braves built The Battery — two million square feet of mixed-use district around their park. Gabelli estimated it added six hundred thirty-six million dollars to the team\u2019s value.',
        pauseAfter: 440,
        scene: P('land', 'c5-land', {
          opening: true,
        }),
      },
      {
        vo: 'The Warriors privately funded Chase Center with Thrive City\u2019s retail and two office towers — five hundred eighty-six thousand square feet, leased to Uber — which is how a billion-dollar arena got built without public money.',
        pauseAfter: 440,
        scene: P('land', 'c5-land', {
          chase: true,
        }),
      },
      {
        vo: 'The team is the anchor tenant. The district is the business. Control of the land turns a venue from a cost into a portfolio — and it is the one piece of the sports economy where an operator\u2019s decisions, not a league\u2019s vote, still compound.',
        pauseAfter: 500,
        voStyle: 'reveal',
        scene: P('host', 'c5-anchorten', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'The team is the anchor tenant.\nThe district is the business.',
          sub: 'The one piece of the sports economy where operator decisions still compound.',
          kicker: 'THE CHEAP SEATS ARE GONE \u00b7 ACT IV',
        }),
      },
      {
        vo: 'The pipeline is not subtle. Shad Khan\u2019s Shipyards proposal in Jacksonville: apartments and a medical-tourism hub. A two-point-one-million-square-foot project by the Boston Red Sox. Eight million square feet planned by Arte Moreno around the Angels. Fans now want the evening, not just the event — and the landlord captures the evening.',
        pauseAfter: 560,
        scene: P('land', 'c5-land', {
          pipeline: true,
        }),
      },
      {
        vo: 'Control is still for sale — in women\u2019s leagues, in European football, in the land around the stadium. But every one of those doors rides the same engine as the men\u2019s majors. So before you choose a door, inspect the engine.',
        pauseAfter: 700,
        voStyle: 'calm',
        scene: P('host', 'c5-close', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'heroPresent',
          headline: 'Before you choose a door,\ninspect the engine.',
          sub: 'Control is still for sale \u2014 at the edges.',
          kicker: 'THE CHEAP SEATS ARE GONE \u00b7 ACT IV',
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 06 | ACT V — THE ENGINE ROOM — 18:30–23:11
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch6',
    title: 'The engine room',
    beats: [
      {
        vo: 'Media rights are forty to sixty percent of revenue across the major leagues. In the NFL, roughly two-thirds. Each club collects about two hundred eighty-one million dollars a year from national deals worth roughly nine billion annually through 2033 — before a single ticket is sold.',
        pauseAfter: 480,
        scene: P('engine', 'c6-engine', {
          opening: true,
        }),
      },
      {
        vo: 'This is why a franchise is valued like a bond with a logo. The contract is the coupon.',
        pauseAfter: 620,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c6-bond', {
          lines: ['A BOND', 'WITH A LOGO'],
          opening: true,
        }),
      },
      {
        vo: 'The scale is worth sitting with. The NFL\u2019s domestic deals total more than a hundred ten billion dollars across their terms. The Premier League\u2019s UK rights alone sold for about six point seven billion pounds over three seasons. This is the asset underneath the asset.',
        pauseAfter: 560,
        scene: P('engine', 'c6-engine', {
          scale: true,
        }),
      },
      {
        vo: 'For decades, the local half of that money looked guaranteed. Regional sports networks — the cable channels carrying your local teams — paid fixed rights fees, year after year, whether anyone watched or not.',
        pauseAfter: 420,
        scene: P('diamond', 'c6-diamond', {
          opening: true,
        }),
      },
      {
        vo: 'Then the cable bundle began to dissolve. Carriage fees shrank; the rights payments did not. In March 2023, Diamond Sports Group, the largest owner of those networks, filed for Chapter 11 — unable to meet nearly a billion dollars of upcoming rights payments. Numerous NBA, MLB and NHL teams were left without a local distribution partner.',
        pauseAfter: 480,
        scene: P('diamond', 'c6-diamond', {
          chapter11: true,
        }),
      },
      {
        vo: 'The resolution, when it came, was a haircut. NBA teams accepted cuts of thirty to forty percent. Seven NHL partners took about twenty. Across the affected teams, local rights revenue landed thirty to sixty percent below pre-bankruptcy levels.',
        pauseAfter: 440,
        scene: P('diamond', 'c6-diamond', {
          haircuts: true,
        }),
      },
      {
        vo: 'The \u201cguaranteed\u201d line in the model turned out to be a negotiation with a bankrupt counterparty. If you owned a mid-market team — or a slice of one — your cash flow was repriced by a courtroom, not by anything that happened on the field.',
        pauseAfter: 520,
        voStyle: 'reveal',
        scene: P('diamond', 'c6-diamond', {
          courtroom: true,
        }),
      },
      {
        vo: 'What replaces it is a fragmented market: baseball producing its own local broadcasts, Scripps putting games on free over-the-air television, teams running their own streaming services, and ad-supported channels.',
        pauseAfter: 400,
        scene: P('diamond', 'c6-diamond', {
          future: true,
        }),
      },
      {
        vo: 'The money shifts from guaranteed cash to participation in advertising. Connected-TV ad spend is growing fourteen percent in 2025 while linear contracts decline fourteen and a half percent; programmatic buying now handles eighty-four percent of connected-TV ads.',
        pauseAfter: 480,
        scene: P('diamond', 'c6-diamond', {
          ctv: true,
        }),
      },
      {
        vo: 'The rent became a royalty. A royalty can grow faster than rent — and it can fall. Your stake now carries media-execution risk it never used to carry, and the teams that pivot well will separate from the teams that don\u2019t.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('host', 'c6-royalty', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'The rent became a royalty.',
          sub: 'A royalty can grow faster than rent \u2014 and it can fall.',
          kicker: 'THE ENGINE ROOM \u00b7 ACT V',
        }),
      },
      {
        vo: 'And underneath the market risk sits a legal one. The Sports Broadcasting Act of 1961 lets the big four leagues sell broadcast rights collectively — a narrow antitrust exemption that does not extend to pay television or streaming. In 2010, American Needle versus the NFL established that a league is not a single entity immune from antitrust scrutiny.',
        pauseAfter: 460,
        scene: P('fence', 'c6-fence', {
          opening: true,
        }),
      },
      {
        vo: 'In plain terms: the pooling arrangement is legal only inside a fence built for 1961 television, and most of the money now lives outside the fence.',
        pauseAfter: 480,
        voStyle: 'reveal',
        scene: P('fence', 'c6-fence', {
          plain: true,
        }),
      },
      {
        vo: 'If the pooling breaks, the revenue share your valuation rests on breaks with it — every team, every door, at once.',
        pauseAfter: 560,
        voStyle: 'urgent',
        scene: P('host', 'c6-poolbreak', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'If the pooling breaks,\neverything breaks with it.',
          sub: 'Every team. Every door. At once.',
          kicker: 'THE ENGINE ROOM \u00b7 ACT V',
        }),
      },
      {
        vo: 'The fence is being tested. The NFL\u2019s Sunday Ticket package — about two billion dollars a year from YouTube — drew a class action. The claim, in plain terms: fans were overcharged by a bundle they were not allowed to unbundle.',
        pauseAfter: 420,
        scene: P('fence', 'c6-fence', {
          sunday: true,
        }),
      },
      {
        vo: 'In June 2024, a jury awarded nearly four point seven billion dollars. That August, the trial judge threw the verdict out. The litigation is still alive, and the Justice Department is reportedly examining the league\u2019s pooled television arrangements.',
        pauseAfter: 420,
        scene: P('fence', 'c6-fence', {
          verdict: true,
        }),
      },
      {
        vo: 'In October 2026, the appeals court reinstated the liability finding — and ordered a new trial on the damages.',
        pauseAfter: 460,
        voStyle: 'reveal',
        scene: P('fence', 'c6-fence', {
          appeal: true,
        }),
      },
      {
        vo: 'Meanwhile, the NFL\u2019s current media deals carry opt-outs after the 2029 season. The league may rebuild its entire media landscape — and analysts doubt the new deals get signed before then.',
        pauseAfter: 480,
        scene: P('fence', 'c6-fence', {
          optout: true,
        }),
      },
      {
        vo: 'And the era of effortless appreciation is ending. A two-tier sports economy is emerging: a handful of global brands command premium multiples; everyone else will be judged the way normal businesses are judged — on cash flow. The tide that lifted every franchise is becoming a current that sorts them.',
        pauseAfter: 560,
        scene: P('splitNumbers', 'c6-tiers', {
          mode: 'vs',
          cornerNote: 'The tide is becoming a current that sorts.',
          stats: [
            { big: 'A few', label: 'global brands \u00b7 premium multiples', tone: 'gold' },
            { big: 'The rest', label: 'judged on cash flow, like any business', tone: 'down' },
          ],
        }),
      },
      {
        vo: 'Whatever door you chose, your valuation is a derivative on these contracts. A remote control in a living room, and a judge in a courtroom, now mark your asset to market. Which brings us to the decision — and to the strongest argument against everything this episode has implied.',
        pauseAfter: 700,
        voStyle: 'calm',
        scene: P('host', 'c6-close', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'heroPresent',
          headline: 'Your valuation is a\nderivative on these contracts.',
          sub: 'A remote control in a living room. A judge in a courtroom.',
          kicker: 'THE ENGINE ROOM \u00b7 ACT V',
        }),
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 07 | ACT VI — THE CASE AGAINST SITTING THIS OUT — 23:11–27:32
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'ch7',
    title: 'The case against sitting this out',
    beats: [
      {
        vo: 'The case against sitting this out. Start with supply. Four new franchises in twenty-five years, no relegation, expansion on a leash — supply cannot respond to demand, which is the one condition every commodity investor prays for. A closed shop with a scoreboard is a wonderful thing to own a piece of.',
        pauseAfter: 480,
        scene: P('bullLedger', 'c7-bullcase', {
          opening: true,
        }),
      },
      {
        vo: 'The cash flows have genuinely changed: Arctos\u2019s argument is that teams reversed a negative cost of carry. They used to lose money structurally; now they are structurally profitable, and the multiples rose for a reason.',
        pauseAfter: 420,
        scene: P('bullLedger', 'c7-bullcase', {
          carry: true,
        }),
      },
      {
        vo: 'In 2008, franchise values rose while the S&P fell by more than a third. Global media rights hit a record sixty-five point eight billion dollars in 2026. And the most disciplined capital allocator in the room — KKR — just paid one point four billion for permanent access, with equity vesting through 2033.',
        pauseAfter: 460,
        scene: P('bullLedger', 'c7-bullcase', {
          record: true,
        }),
      },
      {
        vo: 'That cheque is a verdict, not a souvenir. And the growth has not stopped at the men\u2019s majors — women\u2019s leagues are repricing from a standing start, and the land around stadiums is throwing off real cash flow.',
        pauseAfter: 440,
        scene: P('bullLedger', 'c7-bullcase', {
          edges: true,
        }),
      },
      {
        vo: 'If you wait for sports to look cheap, you will wait forever. The asset class has outrun public equities for two decades, and every year of waiting was a year of compounding you donated to someone else.',
        pauseAfter: 560,
        voStyle: 'urgent',
        scene: P('bullLedger', 'c7-bullcase', {
          wait: true,
        }),
      },
      {
        vo: 'Every word of that is defensible. And it can all be true while your stake disappoints — because the bull case is about the asset class, and your return is about your clause.',
        pauseAfter: 480,
        voStyle: 'reveal',
        scene: P('host', 'c7-turn', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'present',
          headline: 'Every word of that\nis defensible.',
          sub: 'The bull case is about the asset class. Your return is about your clause.',
          kicker: 'THE VERDICT \u00b7 ACT VI',
        }),
      },
      {
        vo: 'KKR earns the control premium, the permanent duration, the approved status. A passive investor earns what the terms leave: a minority mark, a drag-along exit, a fee layer, and a media contract a court can reprice.',
        pauseAfter: 480,
        scene: P('host', 'c7-turn', {
          passive: true,
        }),
      },
      {
        vo: 'The bull case is not wrong. It is written for someone else.',
        pauseAfter: 700,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('bigText', 'c7-someoneelse', {
          lines: ['THE BULL CASE IS NOT WRONG', 'IT IS WRITTEN FOR SOMEONE ELSE'],
          opening: true,
        }),
      },
      {
        vo: 'Your job is to find the door where it is written for you. Patient capital, a welcome name, an exit you control — three conditions. Count how many your current offer meets.',
        pauseAfter: 560,
        scene: P('host', 'c7-threecond', {
          stage: 'spot',
          expression: 'serious',
          gesture: 'count2',
          headline: 'Three conditions.',
          sub: 'Patient capital. A welcome name. An exit you control. Count how many your offer meets.',
          kicker: 'THE VERDICT \u00b7 ACT VI',
        }),
      },
      {
        vo: 'So here is the page to keep beside the term sheet. We built the Five Doors Matrix. Five rows: North American control. European control. A single-team minority. A diversified sports fund. And the emerging verticals — women\u2019s leagues and stadium land.',
        pauseAfter: 480,
        voStyle: 'reveal',
        dropOut: true,
        scene: P('fiveDoors', 'c7-matrix', {
          opening: true,
          build: 'rows',
        }),
      },
      {
        vo: 'Five columns: the ticket. What you govern. What pays you. How you exit. And what can force you out. Every cell is sourced in the description.',
        pauseAfter: 460,
        scene: P('fiveDoors', 'c7-matrix', {
          build: 'cols',
        }),
      },
      {
        vo: 'Use it in ten minutes. Find the row you are actually being offered — not the row the brochure photographs. Read across. Circle the one column you cannot live with. Cross out every door that contains it. Most families finish with one or two doors, not five. That shortlist is the entire decision.',
        pauseAfter: 520,
        scene: P('fiveDoors', 'c7-matrix', {
          build: 'protocol',
        }),
      },
      {
        vo: 'Run one row with me. The fund row: the ticket is a commitment, not a team. Governance: none at team level. What pays you: a portfolio of minority marks. The exit: evergreen, with no established secondary market. And the forced-exit column: look-through and suitability.',
        pauseAfter: 460,
        scene: P('fiveDoors', 'c7-matrix', {
          build: 'row',
        }),
      },
      {
        vo: 'If \u201cno vote\u201d is the column you circled, two doors just closed — and you saved yourself a decade of polite disappointment.',
        pauseAfter: 560,
        voStyle: 'reveal',
        scene: P('fiveDoors', 'c7-matrix', {
          build: 'close',
        }),
      },
      {
        vo: 'Which returns us to the paragraph we read at the start. Ten percent. Six years. No vote. Read it again, slowly. It is a price, written by the sellers — and now you know what the other ninety percent bought, and what the paragraph is worth.',
        pauseAfter: 640,
        voStyle: 'reveal',
        scene: P('clauseDoc', 'c7-callback', {
          mode: 'callback',
        }),
      },
      {
        vo: 'Two questions before you go. First: a passive ten percent of an NFL franchise — no vote, six-year lock — or outright control of an NWSL club, where you set the payroll and choose the exit. Which do you sign, and what does your answer cost you?',
        pauseAfter: 520,
        scene: P('commentPrompt', 'c7-prompt', {
          question: 'A passive 10% of an NFL franchise — or outright control of an NWSL club?',
          sub: 'Which do you sign \u2014 and what does your answer cost you?'
        }),
      },
      {
        vo: 'Second: open your last alternatives statement and find the line that says what your stake is worth if it sold tomorrow, to whom, and who must approve it. If that line does not exist, tell us which number is missing. We suspect you already know.',
        pauseAfter: 400,
        scene: P('commentPrompt', 'c7-prompt', {
          question: 'Find the line that says what your stake is worth if it sold tomorrow.',
          sub: 'If that line does not exist \u2014 which number is missing?'
        }),
      },
      {
        vo: 'The Institutional Investor\u2019s Playbook. One clause, one artifact, one decision at a time.',
        pauseAfter: 300,
        voStyle: 'calm',
        scene: P('endScreen', 'c7-end', {}),
      },
    ],
  },
];

// ── Upload kit metadata (from the script's packaging notes) ──────────────────
export const TITLE_OPTIONS = [
  'Owning a Piece of a Sports Team: The Institutional Investor\u2019s Playbook \u2014 Ep. 7',
  'What You Actually Own When You Own a Piece of a Sports Team',
  'The Five Doors of Sports Ownership \u2014 A Term-Sheet Reading for Family Offices',
];

export const DESCRIPTION_BODY =
  'In August 2024 the NFL opened its rulebook to approved private-equity funds: up to 10% per team, a six-year hold, no voting rights, funds approved by the very owners whose asking prices those funds will help set. This episode reads that paragraph the way you would read any contract someone wants you to sign \u2014 and then maps the four other doors it leaves open.\n\nAlong the way: the 50 \u2192 192 deal wave and the 74 teams already carrying PE; the league-by-league rulebook table (NFL 10% \u00b7 MLB 15% \u00b7 NBA 20% \u00b7 NHL 30% \u00b7 NWSL 100%); KKR\u2019s $1.4B purchase of Arctos \u2014 keys, not teams; the Ross-Arctos 16% and the volatility of the appraisal (8.47 vs 18.82); control vs minority; drag-along, look-through and suitability; the Miami Dolphins\u2019 two prices ($12.5B implied vs ~$11B); the New York Liberty\u2019s $12\u201314M \u2192 $450M reversal; Diamond Sports\u2019 Chapter 11 haircuts; the Sports Broadcasting Act fence and Sunday Ticket; and the artifact \u2014 the Five Doors Matrix, with the ten-minute use protocol.\n\nEvery number carries its source on screen. Spoken words: 4,131. Runtime: ~27:30.';

export const DESCRIPTION_TAIL =
  'Educational content only; not investment, legal or tax advice. League rules, ownership structures and suitability standards depend on the league, the jurisdiction and the investor \u2014 consult qualified professionals. Sources and important qualifications are listed below.\n\nFull evidence register (E01\u2013E55): NFL ownership policy (August 2024) \u00b7 J.P. Morgan franchise-value research \u00b7 Ross-Arctos Sports Franchise Index (RASFI) \u00b7 Bloomberg 20-year comparison \u00b7 Sports Business Journal deal tally \u00b7 league PE policy summaries (NFL/MLB/NBA/NHL/NWSL) \u00b7 KKR\u2013Arctos announcement \u00b7 City Football Group \u00b7 UEFA MCO rules \u00b7 Liberty sale reports (2019; 2025 minority mark) \u00b7 WNBA media deal \u00b7 NWSL/WNBA expansion plans \u00b7 The Battery / Chase Center disclosures \u00b7 Diamond Sports Group Chapter 11 docket \u00b7 Sports Broadcasting Act of 1961 \u00b7 American Needle v. NFL (2010) \u00b7 Sunday Ticket class action (2024\u20132026) \u00b7 Global Media Rights record (2026).\n\nSubscribe for measured, source-linked breakdowns of how institutional capital actually works \u2192\n\n#SportsOwnership #PrivateEquity #FamilyOffice';

export const KEY_SOURCES_LINE =
  'NFL ownership policy (Aug 2024) \u00b7 Sports Business Journal \u00b7 J.P. Morgan \u00b7 Ross-Arctos Sports Franchise Index \u00b7 Bloomberg \u00b7 league rulebook summaries \u00b7 KKR\u2013Arctos \u00b7 UEFA \u00b7 WNBA/NWSL disclosures \u00b7 Gabelli (The Battery) \u00b7 Diamond Sports Group docket \u00b7 Sports Broadcasting Act 1961 \u00b7 American Needle v. NFL \u00b7 Sunday Ticket litigation';

export const TAGS = [
  'sports ownership', 'private equity sports', 'NFL ownership rules', 'family office',
  'institutional investing', 'sports franchise valuation', 'Arctos', 'KKR',
  'minority stake', 'control premium', 'drag-along rights', 'WNBA valuation',
  'New York Liberty', 'Diamond Sports', 'media rights', 'Sunday Ticket',
  'sports broadcasting act', 'NWSL', 'multi-club ownership', 'five doors matrix',
];

export const PINNED_COMMENT =
  'Without revealing positions or balances: which door are you actually being offered \u2014 and which of the five columns could you not live with? If you sit on an investment committee, which column killed the deal?\n\nThe Five Doors Matrix (full-resolution, every cell sourced) and the complete evidence register: [link]';

export const NEXT_VIDEO_DEFAULT =
  'The Semi-Liquid Decade: What Evergreen Structures Really Sell You';

export const VIDEO_TITLE = 'Owning a Piece of a Sports Team \u2014 The Institutional Investor\u2019s Playbook, Ep. 7';

export function totalBeats(): number {
  return SCRIPT.reduce((n, c) => n + c.beats.length, 0);
}

/**
 * IIP: the first-upload cut — the shorter 9-12 minute edit for the
 * channel's first uploads (cold open + the clause act + the five doors),
 * built from the same beats. The default render is always the FULL script.
 */
export const FIRST_UPLOAD_CUT: ChapterSpec[] = [
  SCRIPT[0],                       // the cold open (the clause, read line by line)
  {
    ...SCRIPT[3],                  // the clause act
    voiceKeyCi: 1,
  },
  {
    ...SCRIPT[6],                  // the verdict act + the five doors matrix
    voiceKeyCi: 2,
  },
];

