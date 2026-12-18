/* KitWorks Lab — Zero-Dependency Bilingual JP/EN Runtime for HTML5 Games & Offline Web Apps */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'kitworks-site-lang';
  var APP_ID = (document.currentScript && document.currentScript.getAttribute('data-kw-app')) || '';

  function detectLang() {
    try {
      var params = new URLSearchParams(global.location.search || '');
      var q = params.get('lang');
      if (q === 'ja' || q === 'en') return q;
      var saved = global.localStorage.getItem(STORAGE_KEY);
      if (saved === 'ja' || saved === 'en') return saved;
    } catch (e) {}
    var nav = (global.navigator && global.navigator.language) || 'ja';
    return nav.toLowerCase().indexOf('ja') === 0 ? 'ja' : 'en';
  }

  var currentLang = detectLang();
  document.documentElement.lang = currentLang;

  // --- Shared & Per-App Exact Phrase Dictionary (EN -> JA) ---
  var COMMON = {
    // General buttons & states
    'PLAY': 'プレイ',
    'PLAY MATCH': '対戦開始',
    'PLAY AGAIN': 'もう一度遊ぶ',
    'PLAY AGAIN [R]': 'もう一度遊ぶ [R]',
    'REMATCH [R]': '再戦 [R]',
    'REMATCH': '再戦',
    'START': 'スタート',
    'START GAME': 'ゲーム開始',
    'BEGIN': '開始',
    'CONTINUE': '続ける',
    'RESUME': '再開',
    'PAUSE': '一時停止',
    'PAUSED': '一時停止中',
    'RESTART': 'やり直し',
    'RESTART (R)': 'やり直し (R)',
    'RETRY': 'リトライ',
    'RULES': 'ルール',
    'HELP': 'ヘルプ',
    'SOUND': '音声',
    'SOUND ON': '音声オン',
    'SOUND OFF': '音声オフ',
    'SOUND: ON (M)': '音声：オン (M)',
    'SOUND: OFF (M)': '音声：オフ (M)',
    'MUTED': '消音',
    'MUTE': '消音',
    'TITLE': 'タイトル',
    'TITLE SCREEN': 'タイトル画面',
    'BACK': '戻る',
    'CLOSE': '閉じる',
    'CANCEL': 'キャンセル',
    'CONFIRM': '決定',
    'RESET': 'リセット',
    'NEXT': '次へ',
    'MENU': 'メニュー',
    'VICTORY': '勝利',
    'DEFEAT': '敗北',
    'GAME OVER': 'ゲームオーバー',
    'SCORE': 'スコア',
    'BEST': 'ベスト',
    'RANK': 'ランク',
    'GRADE': '評価',
    'TIME': '時間',
    'ROUND': 'ラウンド',
    'ROUNDS': 'ラウンド',
    'TURN': 'ターン',
    'END TURN': 'ターン終了',
    'MAP': 'マップ',
    'DECK': '山札',
    'DISCARD': '捨札',
    'EMPTY': '空',
    'READY': '準備完了',
    'ALL': 'すべて',
    'SEARCH': '検索',
    'FILTER': '絞り込み',
    'SORT': '並び替え',
    'SAVE': '保存',
    'DELETE': '削除',
    'OVERVIEW': '概要',
    'TOOLS': 'ツール',
    'LOADING…': '読み込み中…',

    // --- Solstice Court ---
    'OBSERVATORY PARLOR  •  FOUR-HOUSE TACTICAL DUEL': '天文館のサロン ・ 四家の戦略カード対戦',
    'OBSERVATORY PARLOR • FOUR-HOUSE TACTICAL DUEL': '天文館のサロン ・ 四家の戦略カード対戦',
    'CHOOSE YOUR RIVAL AT THE TABLE': '対戦相手を選択',
    'THE APPRENTICE': '見習い占星術師',
    'THE ARCHIVIST': '古文書館の記録官',
    'THE SOVEREIGN': '玉座の統治者',
    'Tier I • Initiate': '初級 ・ 入門者',
    'Tier II • Tactician': '中級 ・ 戦術家',
    'Tier III • Grandmaster': '上級 ・ 達人',
    'Tier I • Initiate  •  26 LIFE': '初級 ・ 入門者 ・ ライフ26',
    'Tier II • Tactician  •  30 LIFE': '中級 ・ 戦術家 ・ ライフ30',
    'Tier III • Grandmaster  •  32 LIFE': '上級 ・ 達人 ・ ライフ32',
    'Direct plays with Solar & Tide basics.': '太陽と潮を軸にした素直な基本戦術。',
    'Balanced counter-compass & Harmony pairs.': '属性相性とハーモニーを狙う均衡型。',
    'Ruthless Pierce, Hex & Equinox combos.': '貫通・弱体・同数共鳴を操る強敵。',
    'PRESS [SPACE] OR CLICK TO DEAL': '[Space] またはクリックで配札',
    'Mouse Click or Drag Cards  •  [1-6] Stage  •  [Space] Resolve Clash  •  [E] Royal Seal Break  •  [H] Rules  •  [M] Sound': 'クリック/ドラッグで場に出す ・ [1-6] 選択 ・ [Space] 勝負 ・ [E] 王印解放 ・ [H] ルール ・ [M] 音声',
    'SOLAR': '太陽',
    'NOCTURNE': '夜',
    'TIDE': '潮',
    'CRIMSON': '紅',
    'FOUR-HOUSE COMPASS': '四家コンパス',
    'CLOCKWISE': '時計回りで',
    'BEATS ▸': '有利 ▸',
    'BEATS': '有利',
    '+3 DMG & CANCEL KEYWORD': '+3ダメージ＆効果無効',
    'YOU • DUELIST': 'あなた ・ 決闘者',
    'RIVAL PILES': '相手の山札',
    'YOUR DECK': 'あなたの山札',
    'RESOLVE CLASH': '勝負を確定',
    '[SPACE] CONFIRM': '[SPACE] で決定',
    'STAGE 1-2 CARDS': 'カードを1〜2枚選択',
    'RECALL CARDS [U]': '手札に戻す [U]',
    'RECALL CARDS  [U]': '手札に戻す [U]',
    'COMBO MELDS': 'コンボ役',
    'HARMONY': 'ハーモニー',
    '2 Same House': '同ハウス2枚',
    'EQUINOX': '同数共鳴',
    '2 Equal Power': '同数値2枚',
    'COUNTER': '属性反撃',
    'Beat Vanguard': '先鋒に有利',
    'PLAY SLOT 1': 'スロット 1',
    'PLAY SLOT 2': 'スロット 2',
    'Click or Drag Card': 'クリック/ドラッグ',
    'YOUR SLOT 1': 'あなたの場 1',
    'YOUR SLOT 2': 'あなたの場 2',
    'CLICK TO RECALL': 'クリックで戻す',
    'VANGUARD (FACE-UP)': '先鋒（公開）',
    'VANGUARD • COUNTERED!': '先鋒 ・ 反撃成立！',
    'RESERVE (HIDDEN)': '伏せ札（非公開）',
    'RESERVE (REVEALED)': '伏せ札（公開）',
    '? RESERVE': '？ 伏せ札',
    'CANCELLED': '効果無効',
    'ROYAL SEAL READY': '王印解放が可能',
    'SEAL ACTIVE!': '王印発動中！',
    'Press [E]': '[E] で発動',
    '[1-6] Play  •  [Space] Clash': '[1-6] 出札 ・ [Space] 勝負',
    '[U] Undo  •  [E] Seal  •  [H] Rules': '[U] 戻す ・ [E] 王印 ・ [H] ルール',
    'VICTORY — COURT CLAIMED': '勝利 — 宮廷制覇',
    'DEFEAT — COURT FALLEN': '敗北 — 玉座陥落',
    'FINAL COURT SCORE': '最終スコア',
    'DECISIVE WINNING CLASH': '決め手となった勝負',
    'RIVAL DECISIVE STRIKE': '相手の決定打',
    'COUNTERS': '反撃回数',
    'COMBOS': 'コンボ数',
    'BEST CLASH': '最大打点',
    'NEXT RIVAL': '次の相手へ',
    'SOLSTICE COURT — QUICK RULES': 'Solstice Court — クイックルール',
    '1. READ THE VANGUARD': '1. 相手の先鋒を読む',
    'Each round, your Rival places 1 Face-Up Vanguard and 1 Hidden Reserve card.': '毎ラウンド、相手は公開の先鋒1枚と伏せ札1枚を場に出します。',
    '2. STAGE 1-2 CARDS (4 ENERGY)': '2. 1〜2枚を場に出す（コスト4）',
    'Click, drag, or press [1-6] to play cards into your 2 Clash Slots.': 'クリック・ドラッグ、または [1-6] キーで最大2枚まで場に出せます。',
    '3. FOUR-HOUSE COMPASS': '3. 四家コンパス相性',
    'SOLAR ▸ NOCTURNE ▸ TIDE ▸ CRIMSON ▸ SOLAR. Countering Vanguard deals +3 DMG & cancels its keyword!': '太陽 ▸ 夜 ▸ 潮 ▸ 紅 ▸ 太陽。有利属性で先鋒を討つと +3ダメージ＆効果無効！',
    '4. HOUSE HARMONY (SAME HOUSE)': '4. ハウス・ハーモニー（同属性2枚）',
    'Solar: +4 DMG • Tide: +5 Ward & Draw • Crimson: +4 Pierce • Nocturne: Drain 3 & Hex -2.': '太陽：+4ダメ ・ 潮：防御+5＆1ドロー ・ 紅：+4貫通 ・ 夜：3吸収＆弱体-2',
    '5. EQUINOX PAIR (EQUAL POWER)': '5. 同数共鳴（同じ数値2枚）',
    'Two cards with the same Power numeral grant +3 DMG, +3 Ward, +1 Seal, +60 Score!': '同じ数値のカード2枚で 攻撃+3・防御+3・王印+1・スコア+60！',
    '6. ROYAL SEAL BREAK [E]': '6. 王印解放 [E]',
    'Fill 3 Seal pips via Counters & Combos, then press [E] for +5 DMG & +4 Ward.': '反撃やコンボで王印を3つ溜め、[E] で次の勝負に攻撃+5＆防御+4を付与。',
    '7. WIN THE COURT': '7. 勝利条件',
    'Drop your Rival to 0 Life (or hold higher Life after Round 10) to claim victory.': '相手のライフを0にするか、第10ラウンド終了時にライフが多い方が勝利です。',
    'CLOSE RULES [H]': 'ルールを閉じる [H]',
    'COUNTER BREAK!': '反撃ブレイク！',
    'PIERCE': '貫通',
    // Solstice Court Card Names
    'Sun Dial': '日時計',
    'Astrolabe': 'アストロラーベ',
    'Sun Lance': '太陽の槍',
    'Solar Crown': '太陽の王冠',
    'Moon Key': '月の鍵',
    'Owl Pendulum': '梟の振り子',
    'Eclipse Mirror': '日食の鏡',
    'Dusk Chalice': '黄昏の聖杯',
    'Pearl Shell': '真珠貝',
    'Harbor Beacon': '港の灯台',
    'Tide Anchor': '潮の錨',
    'Wave Galleon': '波のガレオン',
    'Spark Flint': '火打ち石',
    'Twinblade': '双剣',
    'Ember Lantern': '熾火の提灯',
    'Phoenix Seal': '不死鳥の印章',
    'Tip: Counter Crimson Pierce cards with Tide to cancel Pierce & deal +3 Bonus Damage!': 'ヒント：紅の貫通カードには「潮」を合わせると貫通を無効化し+3ダメージ！',
    'Tip: Pair two cards of the same House for Harmony, or same Power for Equinox Resonance!': 'ヒント：同ハウス2枚でハーモニー、同数値2枚で同数共鳴が発動します！',

    // --- Double Print ---
    'WOODBLOCK MISPRINT INSPECTOR · FIVE SHIN-HANGA PLATES': '木版画の版ズレ検査官 ・ 全5作の新版画プレート',
    'FOUND': '発見',
    'PTS': '点',
    'HINT SPOT': 'ヒント箇所',
    'INK DRYING!': 'インク乾燥間近！',
    'Yokocho Rain Alley': '横丁の雨路地',
    'Crimson Torii Canal': '紅葉と鳥居の堀',
    'Bathhouse Rooftops': '銭湯の夕焼け屋根',
    'Coastal Tram Station': '海辺の路面電車駅',
    'Snowbound Pagoda Market': '雪の五重塔市',
    'Compare the Master Proof and Press Pull side by side. Click either print to stamp every': '原版（左）と刷版（右）を見比べ、版ズレ箇所をクリックして検印しましょう',
    'misprint before the incense burns down. Wrong clicks smudge -5s; 4-streaks recharge a Hint.': 'お香が燃え尽きる前に見抜きましょう。誤クリックは-5秒、4連続正解でヒント回復。',
    'BEGIN INSPECTION': '検版を開始',
    'NEXT PLATE': '次の版画へ',
    'PLATE CERTIFIED': '検版完了',
    'Hint [H]': 'ヒント [H]',
    'Loupe [L]': 'ルーペ [L]',
    'SFX': '効果音',
    'Plates': '版画一覧',
    'Hint': 'ヒント',
    'Loupe': 'ルーペ',
    'INSPECT': '検版中',
    'Yokocho Rain': '横丁の雨',
    'Crimson Torii': '紅葉の堀',
    'Coastal Tram': '海辺の電車',
    'Snowbound Pagoda': '雪の五重塔',
    'Click either print to stamp a misprint · Right-click hold or [L] for twin 2.2× Loupe': '左右いずれかの版ズレをクリックで検印 ・ 右クリック長押しまたは [L] で2.2倍ルーペ',
    'PLATE I': '第一版',
    'PLATE II': '第二版',
    'PLATE III': '第三版',
    'PLATE IV': '第四版',
    'PLATE V': '第五版',

    // --- Glassworks: Kiln & Shard ---
    'GLASSWORKS': '硝子工房',
    'DRAW [D]': '山札 [D]',
    'DISCARD [X]': '捨札 [X]',
    'Blowpipe Strike': '吹き竿の一撃',
    'Anneal Ward': '徐冷の護り',
    'Molten Pour': '熔融流し',
    'Lead-Glass Glaze': '鉛硝子の釉薬',
    'Razor Shard': '鋭利な硝子片',
    'Crucible Lash': '坩堝の鞭打ち',
    'White-Hot Lance': '白熱の槍',
    'Shatter Lance': '破砕の槍',
    'Kiln Surge': '窯の熱波',
    'Bellows Fan': '鞴（ふいご）の送風',
    'Slag Eruption': '鉱滓噴出',
    'Thermal Shock': '熱衝撃',
    'White-Hot Crucible': '白熱坩堝',
    'Quench Cycle': '急冷サイクル',
    'Murano Aegis': 'ムラーノの盾',
    'Prism Mirror': 'プリズム鏡',
    'Kiln Draft': '窯の通風',

    // --- Vale of Brass ---
    'Monolith Cover': '巨石遮蔽',
    'Stone Cover': '石壁遮蔽',
    'Open Ground': '平地',
    'OVERWATCH SET': '警戒射撃セット',
    'VAULT! +15% CRIT': '跳躍！会心+15%',
    'Evasive Dodge': '回避行動',
    'PRIMES OIL': '油膜を付与',
    'IGNITES OIL (+8 BURN)': '油に引火（+8炎上）',

    // --- Calcio Solare ---
    '1-2-1 BALANCED': '1-2-1 バランス',
    'TEAM PRESS': 'チームプレス',
    'HALF TIME': 'ハーフタイム',
    'GOAL!': 'ゴール！',
    'Move': '移動',
    'Aim': '照準',
    'Shoot & Tackle': 'シュート / タックル',
    'Pass & Loft': 'パス / ロブ',
    'Sprint': 'ダッシュ',
    'Switch / Run': '切替 / 走り込み',
    'Tactics': '戦術',
    'Golden-Hour 5v5 Mediterranean Tactical Soccer': '夕陽コートの5人制地中海タクティカルサッカー',
    'Home · You': 'ホーム ・ あなた',
    'KICK OFF': 'キックオフ',
    'FULL TIME': '試合終了',

    // --- Saltwood Cove ---
    'MARITIME ANGLING & FIELD NATURALISM': '港町のフィッシング＆自然観察記録',
    'HOLD SPACE / CLICK': 'Space長押し / クリック',
    'Charge Cast & Reel': 'キャスト＆リール巻き上げ',
    'Twitch Lure': 'ルアーアクション',
    'Counter-Lean & Dip on Leaps': '跳躍時の竿さばき＆引き寄せ',
    'Spots · Ledger & Shop · Journal': '釣り場・釣果＆売店・図鑑',
    'CAST OUT [ENTER]': '釣りに出る [ENTER]',
    'Spots [T]': '釣り場 [T]',
    'Log & Shop [B]': '記録＆売店 [B]',
    'Journal [J]': '魚図鑑 [J]',
    'RARE CATCH': 'レア釣果！',
    'TROPHY': '大物記録',
    'NEW RECORD': '自己新記録',
    'LENGTH': '全長',
    'Purse:': '所持金：',
    'Catch:': '釣果：',
    'Day:': '日数：',

    // --- Mason's Thread ---
    'ARCHITECTURAL CARTOGRAPHY EXPEDITION': '建築製図と迷宮踏破の記録',
    'BEGIN EXPEDITION': '踏破を開始',
    'WASD / Arrows · Shift Sprint · Click to Walk': 'WASD / 矢印移動 ・ Shift走る ・ クリック歩行',
    'EXPEDITION LEDGER': '踏破台帳',
    'WING CLEARED': '翼区画を踏破',
    'NEXT WING →': '次の区画へ →',
    'REPLAY WING': 'この区画を再挑戦',
    'LANTERN EXTINGUISHED': 'ランタン消灯',
    'OUT OF OIL': '灯油切れ',
    '0% OIL REMAINING': '残り灯油 0%',
    'RETRY WING [R]': '区画をやり直す [R]',
    'STEPS': '歩数',
    'WRONG TURNS': '行き止まり',
    'OIL': '灯油',
    'PING': '反響探査',

    // --- Offcut Press (preserve English letter tiles & target words!) ---
    'Morning Edition': '朝刊モード',
    'Fresh 10-press run': '10問の通常ラン',
    'Daily Edition': '日刊モード',
    "Today's shared press": '本日の共通お題',
    'Today\u2019s shared press': '本日の共通お題',
    'Evening Extra': '夕刊エクストラ',
    'Classic seeded run': '固定シード挑戦',
    'FRONT-PAGE LEGEND': '一面トップの伝説',
    'MASTER SETTER': '熟練植字工',
    'JOURNEYMAN': '一人前の職人',
    'APPRENTICE': '見習い植字工',
    'PRESS JAMMED': '印刷機停止',
    'TYPE SET — READY TO PRESS': '植字完了 — 印刷可能',
    'TYPE CASE RECAST': '活字ケース再鋳造',
    'WORKSHOP HINT': '工房ヒント',

    // --- Corsa Solara ---
    'GRAND PRIX MEDITERRANEO · 3 LAPS · 6-CAR FIELD': '地中海グランプリ ・ 3周 ・ 6台出走',
    'Mouse Steer': 'マウス操舵',
    'SELECT CAR CLASS': 'マシン選択',
    'SELECT CIRCUIT': 'コース選択',
    'Throttle & Brake': 'アクセル＆ブレーキ',
    'Steer': 'ステアリング',
    'Drift': 'ドリフト',
    'START GRAND PRIX': 'グランプリ開始',
    'RACE PAUSED': 'レース一時停止',
    'RESUME RACE': 'レース再開',
    'GARAGE & CIRCUITS': 'ガレージ＆コース選択',
    'CHECKERED FLAG': 'チェッカーフラッグ！',
    '1ST PLACE': '優勝（1位）',
    '2ND PLACE': '2位',
    '3RD PLACE': '3位',
    'TOTAL TIME': '総合タイム',
    'BEST LAP': 'ベストラップ',
    'RACE AGAIN': 'もう一度走る',
    'NEXT CIRCUIT': '次のコースへ',
    'GARAGE': 'ガレージ',

    // --- Fulcrum Yard ---
    'MECHANICAL PROVING GROUND': '機械構造・物理実験場',
    'BUILD': '設計',
    'YARD': '実験場',
    'BUDGET · USED / CAP': '予算・使用 / 上限',
    'PARTS': '部品数',
    'PEAK STRESS': '最大応力',
    'Test': 'テスト実行',
    '◉ Stress': '◉ 応力表示',
    '▦ Grid': '▦ グリッド',
    'FIELD NOTE': '実験メモ',
    'OBJECTIVE': '達成目標',
    'FREE SANDBOX': '自由サンドボックス',
    'YARD REPORT · TEST COMPLETE': '実験レポート・試験完了',
    'Crossing secured.': '横断に成功しました。',
    'BUDGET USED': '使用予算',
    'INTACT PARTS': '残存部品',
    'ELAPSED TIME': '所要時間',
    '↶ Rebuild & Improve': '↶ 設計を改良する',
    'Next Challenge': '次の課題へ',
    'STRUCTURE': '構造材',
    'Wood': '木材',
    'Steel': '鋼鉄',
    'Canyon Crossing': '渓谷横断',
    'Span the chasm. Bring the motor rover to the East Pier.': '谷間に橋を架け、電動ローバーを東の桟橋まで届けましょう。',
    'Reach the East Pier flag': '東の桟橋フラッグに到達する',

    // --- Hearth Ledger (Offline Household Budget Desk) ---
    'Household Budget Desk': 'ローカル家計簿＆予算デスク',
    'Overview': 'サマリー',
    'Envelopes': '予算封筒',
    'Ledger': '取引台帳',
    'Bills': '固定費・支払',
    'Goals': '貯蓄目標',
    'Tools': 'データ管理',
    'Budget month': '対象月',
    'November 2026': '2026年11月',
    'October 2026': '2026年10月',
    'December 2026 (plan)': '2026年12月（予算）',
    '+ Add Entry': '+ 取引を追加',
    'Opening the ledger…': '台帳を読み込み中…',
    'New ledger entry': '新規取引の記録',
    'Expense': '支出',
    'Expenses': '支出のみ',
    'Income': '収入',
    'Payee / description': '支払先・メモ',
    'Amount (USD)': '金額',
    'Envelope': 'カテゴリ封筒',
    'Date': '日付',
    'Cancel': 'キャンセル',
    'Save entry': '記録を保存',
    '100% offline · Saved locally in your browser · Zero external requests': '100%オフライン動作・ブラウザ内ローカル保存・外部通信ゼロ',
    'Cashflow summary': 'キャッシュフロー概要',
    'Pace and bills': '支出ペースと固定費',
    'Cumulative spend against the straight-line plan': '日割り予算ラインに対する累計支出の推移',
    'Chart view': 'グラフ表示',
    'Envelope health': '予算封筒の消化状況',
    'All envelopes within cap': 'すべてのカテゴリが予算内です',
    'Mark Paid': '支払済にする',
    'Autopay': '自動引落',
    'Manual': '手動支払',
    'Due today': '本日期限',
    'Month closed': '締め済み',
    'Forecast month': '予測月',
    'No days remaining': '残り日数なし',
    'Search merchant or category': '店舗名やカテゴリを検索',
    'Search transactions': '取引を検索',
    'Category': 'カテゴリ',
    'Type': '種別',
    'Sort': '並び替え',
    'Newest': '新しい順',
    'Largest': '金額が大きい順',
    'Filtered totals': '絞り込み合計',
    'Payee': '支払先',
    'Amount': '金額',
    'Cleared': '精算済',
    'Toggle cleared': '精算状態を切替',
    'Demo data restored': 'デモデータを復元しました',
    'Entry deleted': '取引を削除しました',
    'Category created': 'カテゴリを作成しました',
    'Essentials you must cover': '生活に必須の固定・基礎支出',
    'Lifestyle spending with a cap': '上限を決めて楽しむ裁量支出',
    'Reserves, investing and debt paydown': '予備費・積立投資・返済',
    'Command Desk': '家計コマンドデスク',
    'SAFE-TO-SPEND LEFT': '使用可能残高',
    'TAKE-HOME INCOME': '手取り収入',
    'SPENT VS BUDGET': '支出 / 予算',
    'NET SAVINGS & DEBT PAYDOWN': '純貯蓄・返済',
    'Monthly Spending Pace': '月間支出ペース',
    'Cumulative Spend': '累計支出',
    'Category Variance': 'カテゴリ別乖離',
    'Upcoming Bills & Runway': '今後の固定費＆生活防衛資金',
    'Emergency Runway': '生活防衛資金',
    'Envelope Health Snapshot': '予算封筒の健全性',
    'Open full planner': '予算プランナーを開く',
    'full calendar': 'カレンダー表示',
    'GROUP': '分類',
    'BUDGETED': '予算',
    'SPENT': '支出済',
    'PROGRESS': '進捗',
    'REMAINING': '残額',
    'wants': '裁量',
    'needs': '必須',
    'savings': '貯蓄',
    'View': '詳細',
    'Paid ✓': '支払済 ✓',
    'Dining & Coffee': '外食・カフェ',
    'Groceries': '食料品',
    'Utilities': '光熱費',
    'Housing': '住居費',
    'Transport': '交通費',
    'Actual Spend': '実績支出',
    'Ideal Plan': '標準ペース',
    'Projected': '月末予測',

    // --- KUNI STAT (Offline Japan National Statistics Portal) ---
    '· Japan National Statistics': '・日本の公的統計ポータル',
    'Japan National Statistics': '日本の公的統計ポータル',
    'Japan National Statistics Reference': '日本の公的統計リファレンス',
    'Benchmarked to 2025 Official Releases': '2025年公表値ベース',
    'Data Explorer': 'データ探索',
    '47-Prefecture Map': '47都道府県マップ',
    'Purchasing Power Calculator': '購買力シミュレーター',
    'Search indicators, prefectures and tools': '指標・都道府県・ツールを検索',
    'Search indicators, prefectures, tools': '指標・都道府県・ツールを検索',
    'Macroeconomic Pulse (2000–2025): Real GDP Growth vs. Core CPI': 'マクロ経済動向（2000–2025）：実質GDP成長率 vs コアCPI',
    'Annual % change. Shaded: 2008–09 global financial crisis, 2020 COVID-19.': '前年比変化率（網掛け：2008–09金融危機・2020コロナ禍）',
    'Japan Population Pyramid (2025 vs. 2000)': '日本の人口ピラミッド（2025年 vs 2000年）',
    'Share of total population by age band and sex.': '年齢階級別・男女別の総人口構成比',
    'Topic Domains': '分野別インデックス',
    'National accounts, output, income and corporate activity.': '国民経済計算・生産・所得・企業活動。',
    'Size, age structure, households, births and migration.': '人口規模・年齢構成・世帯・出生・移動。',
    'Consumer prices, inflation, and purchasing power.': '消費者物価・インフレ・購買力の推移。',
    'Health, longevity, and social security systems.': '健康・平均寿命・社会保障制度の動向。',
    'Male': '男性',
    'Female': '女性',
    'Economy': '経済',
    'Population': '人口',
    'Regions': '都道府県',
    'Releases': '公表資料',
    'Loading statistics…': '統計データを読み込み中…',
    'Headline indicators': '主要ヘッドライン指標',
    'Quick links': 'クイックリンク',
    'Range': '表示期間',
    'Total Population': '総人口',
    'Nominal GDP': '名目GDP',
    'Real GDP Growth': '実質GDP成長率',
    'GDP per Capita': '1人当たりGDP',
    'Household Disposable Income': '家計可処分所得',
    'Core CPI (ex-fresh food)': '生鮮除くコアCPI',
    'Headline CPI': '総合CPI（消費者物価）',
    'Yen Purchasing Power': '円の購買力指数',
    'Unemployment Rate': '完全失業率',
    'Nominal Wage Index': '名目賃金指数',
    'Aged 65+ Share': '65歳以上人口比率',
    'Total Fertility Rate': '合計特殊出生率',
    'Median Age': '年齢中央値',
    'Exports of Goods': '財貨輸出額',
    'Trade Balance': '貿易収支',
    'Life Expectancy at Birth': '平均寿命',
    'Social Security Expenditure': '社会保障給付費',
    'Labour': '労働・雇用',
    'Prices': '物価',
    'Trade': '貿易',
    'Society': '社会・福祉',
    'Statistics Bureau of Japan': '総務省統計局',
    'Cabinet Office ESRI': '内閣府 経済社会総合研究所',
    'Ministry of Health, Labour and Welfare': '厚生労働省',
    'Real GDP growth versus core CPI inflation, Japan': '日本の実質GDP成長率とコアCPI物価上昇率',
    'Population pyramid of Japan, 2025 compared with 2000': '日本の人口ピラミッド（2025年 vs 2000年比較）',
    'Employment, wages and working hours.': '雇用・賃金・労働時間の推移。',
    'Trade in goods, annual': '年次の財貨貿易動向。',
    'Prefecture': '都道府県',
    'Indicator': '統計指標',
    'Tokyo': '東京都',
    'Osaka': '大阪府',
    'Hokkaido': '北海道',
    'Akita': '秋田県',
    'Okinawa': '沖縄県',
    'Aichi': '愛知県',
    'Kanagawa': '神奈川県',
    'Fukuoka': '福岡県',
    'Kyoto': '京都府',
    'Miyagi': '宮城県',
    'Hiroshima': '広島県',
  };

  var LOWER_MAP = Object.create(null);
  Object.keys(COMMON).forEach(function (k) {
    LOWER_MAP[k.toLowerCase()] = COMMON[k];
  });

  var HOUSE_JA = {
    SOLAR: '太陽',
    NOCTURNE: '夜',
    TIDE: '潮',
    CRIMSON: '紅',
  };

  var PHASE_JA = {
    'PLAN CLASH': '作戦フェーズ',
    'CLASHING': '勝負解決中',
    'VICTORY': '勝利',
    'DEFEAT': '敗北',
  };

  // Dynamic regex rules for numbers / formatted banners
  var PATTERNS = [
    [/^ROUND\s+(\d+)\s*\/\s*(\d+)\s*[•·]\s*(.+)$/i, function (_, r, max, ph) {
      var p = PHASE_JA[ph.trim().toUpperCase()] || translateString(ph.trim());
      return 'ラウンド ' + r + ' / ' + max + ' ・ ' + p;
    }],
    [/^LIFE\s+(\d+)\s*\/\s*(\d+)$/i, 'ライフ $1 / $2'],
    [/^WARD\s+([+-]?\d+)$/i, '防御 $1'],
    [/^SCORE\s+(\d+)$/i, 'スコア $1'],
    [/^PTS\s+(\d+)$/i, '得点 $1'],
    [/^ENERGY\s+(\d+)\s*\/\s*(\d+)$/i, 'コスト $1/$2'],
    [/^ROYAL SEAL\s+(\d+)\s*\/\s*(\d+)$/i, '王印 $1/$2'],
    [/^SEAL\s+(\d+)\s*\/\s*(\d+)\s*(.*)$/i, '王印 $1/$2 $3'],
    [/^DECK\s+(\d+)$/i, '山札 $1'],
    [/^DISC\s+(\d+)$/i, '捨札 $1'],
    [/^COUNTER BREAK\s*([+-]\d+)$/i, '反撃ブレイク $1'],
    [/^RIVAL COUNTER\s*([+-]\d+)$/i, '相手反撃 $1'],
    [/^COUNTER\s*([+-]\d+)$/i, '反撃 $1'],
    [/^COUNTER:\s*PLAY\s+(SOLAR|NOCTURNE|TIDE|CRIMSON)$/i, function (_, h) {
      return '反撃：' + (HOUSE_JA[h.toUpperCase()] || h) + 'をプレイ';
    }],
    [/^(SOLAR|NOCTURNE|TIDE|CRIMSON)\s+HARMONY(.*)$/i, function (_, h, rest) {
      return (HOUSE_JA[h.toUpperCase()] || h) + 'ハーモニー' + rest.replace(/DMG/gi, 'ダメ').replace(/WARD/gi, '防御').replace(/DRAW/gi, 'ドロー').replace(/PIERCE/gi, '貫通').replace(/DRAIN/gi, '吸収').replace(/HEX/gi, '弱体');
    }],
    [/^EQUINOX\s+(\d+-\d+)$/i, '同数共鳴 $1'],
    [/^STRIKE\s+(\d+)\s*[•·]\s*WARD\s*([+-]?\d+)\s*[•·]\s*RIVAL\s*(.+)$/i, '攻撃 $1 ・ 防御 $2 ・ 相手 $3'],
    [/^DRAW\s*([+-]\d+)$/i, 'ドロー $1'],
    [/^SURGE\s*([+-]\d+)$/i, '増幅 $1'],
    [/^DRAIN\s*(\d+)$/i, '吸収 $1'],
    [/^HEX\s*([+-]?\d+)$/i, '弱体 $1'],
    [/^SEAL\s*([+-]\d+)$/i, '王印 $1'],
    [/^(\d+)\s+DMG$/i, '$1 ダメージ'],
    [/^([+-]\d+)\s+LIFE$/i, '$1 ライフ'],
    [/^([+-]\d+)\s+WARD$/i, '$1 防御'],
    [/^([+-]\d+)\s+DRAIN$/i, '$1 回復'],
    [/^CLICK OR PRESS \[1-6\] TO STAGE 1-2 CARDS\s*[•·]\s*RIVAL VANGUARD:\s*(SOLAR|NOCTURNE|TIDE|CRIMSON)\s+(\d+)\s*\((.+)\)$/i, function (_, h, p, name) {
      return '[1-6]またはクリックで1〜2枚選択 ・ 相手先鋒：' + (HOUSE_JA[h.toUpperCase()] || h) + ' ' + p + '（' + (COMMON[name.trim()] || name.trim()) + '）';
    }],
    [/^(\d+)\s+LEFT$/i, '残り $1'],
    [/^(\d+)\s+Diffs\s*[•·]\s*(\d+)s$/i, '間違い$1箇所・$2秒'],
    [/^START PLATE\s+([IVX]+)\s+INSPECTION$/i, function (_, num) {
      var m = { I: '第一版', II: '第二版', III: '第三版', IV: '第四版', V: '第五版' };
      return (m[num] || num) + 'の検版を開始';
    }],
    [/^(\d+)\s+days left this month$/i, '今月残り $1 日'],
    [/^Due in\s+(\d+)d$/i, 'あと$1日'],
    [/^(\d+)\s+envelopes?\s+over cap$/i, '予算超過：$1カテゴリ'],
    [/^(\d+)\s+indicators$/i, '$1 指標'],
    [/^([+\-\u2212]?\d+(?:\.\d+)?%?)\s+YoY(.*)$/i, '前年比 $1$2'],
    [/^([+\-\u2212]?\d+(?:\.\d+)?pp)\s+YoY$/i, '前年差 $1'],
    [/^([+\-\u2212]?\d+(?:\.\d+)?)\s+YoY$/i, '前年差 $1'],
    [/^Statistics Bureau of Japan\s*[•·]\s*(.+)$/i, '総務省統計局・$1'],
    [/^Cabinet Office ESRI\s*[•·]\s*(.+)$/i, '内閣府ESRI・$1'],
    [/^Labour Force Survey\s*[•·]\s*(.+)$/i, '労働力調査・$1'],
    [/^Population Estimates\s*[•·]\s*(.+)$/i, '人口推計・$1'],
    [/^MHLW Vital Statistics\s*[•·]\s*(.+)$/i, '厚労省人口動態・$1'],
    [/^(.+?)\s+DEFEATED\s*[•·]\s*YOU\s+(\d+\/\d+)\s+LIFE\s+VS\s+(\d+\/\d+)$/i, function (_, rival, p, r) {
      return (COMMON[rival.trim()] || rival.trim()) + ' を撃破 ・ あなた ' + p + ' VS ' + r;
    }],
    [/^(.+?)\s+PREVAILS\s*[•·]\s*YOU\s+(\d+\/\d+)\s+LIFE\s+VS\s+(\d+\/\d+)$/i, function (_, rival, p, r) {
      return (COMMON[rival.trim()] || rival.trim()) + ' の勝利 ・ あなた ' + p + ' VS ' + r;
    }],
    [/^Court Mastery:\s*(\d+)\s*Clashes Won\s*[•·]\s*(\d+)\s*Total Damage Dealt\s*[•·]\s*(\+\d+)\s*Life Bonus$/i, '戦績：$1勝 ・ 累計$2ダメージ ・ ライフボーナス$3'],
    [/^(\d+)\s*\/\s*(\d+)\s+STARS$/i, '$1 / $2 スター'],
    [/^FLOOR\s+(\d+\/\d+)\s*[•·]\s*(.+)$/i, '第$1層 ・ $2'],
    [/^(\d+)\s+FLORINS$/i, '$1 フローリン'],
    [/^(\d+)\/(\d+)\s+Plates Certified$/i, '$1/$2 版を検版済'],
    [/^Day\s+(\d+)\s*[•·]\s*Dawn\s+(.+)$/i, '$1日目 ・ 夜明け $2'],
    [/^Day\s+(\d+)\s*[•·]\s*(.+)$/i, '$1日目 ・ $2'],
    [/^([+-]?\d+(?:\.\d+)?%?)\s+YoY$/i, '前年比 $1'],
    [/^([+-]?\d+(?:\.\d+)?pp)\s+YoY$/i, '前年差 $1'],
  ];

  function translateString(raw) {
    if (currentLang !== 'ja') return raw;
    if (typeof raw !== 'string') return raw;
    var trimmed = raw.trim();
    if (!trimmed) return raw;
    // Never touch purely numeric / symbol strings, or single uppercase letters in word puzzles
    if (/^[0-9+\-*/.,:%$¥€£()[\]•·→←▸▶✕×!?#\s]+$/.test(trimmed)) return raw;
    if (APP_ID === 'offcut-press' && /^[A-Z]{1,6}$/.test(trimmed)) return raw;

    var lead = raw.slice(0, raw.indexOf(trimmed));
    var trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);

    if (Object.prototype.hasOwnProperty.call(COMMON, trimmed)) {
      return lead + COMMON[trimmed] + trail;
    }
    var low = trimmed.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(LOWER_MAP, low)) {
      return lead + LOWER_MAP[low] + trail;
    }
    for (var i = 0; i < PATTERNS.length; i++) {
      var re = PATTERNS[i][0];
      if (re.test(trimmed)) {
        return lead + trimmed.replace(re, PATTERNS[i][1]) + trail;
      }
    }
    return raw;
  }

  // --- 1. HTML5 Canvas 2D Interceptor ---
  function withJaFont(fontStr) {
    if (!fontStr || /Hiragino|Yu Gothic|Meiryo/i.test(fontStr)) return fontStr;
    return fontStr + ', "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", sans-serif';
  }

  if (global.CanvasRenderingContext2D && global.CanvasRenderingContext2D.prototype) {
    var proto = global.CanvasRenderingContext2D.prototype;
    var origFillText = proto.fillText;
    var origStrokeText = proto.strokeText;
    var origMeasureText = proto.measureText;

    function patchDraw(origFn) {
      return function (text, x, y, maxWidth) {
        if (currentLang !== 'ja' || typeof text !== 'string') {
          return maxWidth === undefined ? origFn.call(this, text, x, y) : origFn.call(this, text, x, y, maxWidth);
        }
        var translated = translateString(text);
        if (translated === text) {
          return maxWidth === undefined ? origFn.call(this, text, x, y) : origFn.call(this, text, x, y, maxWidth);
        }
        var prevFont = this.font;
        var origW = origMeasureText.call(this, text).width;
        this.font = withJaFont(prevFont);
        var jaW = origMeasureText.call(this, translated).width;
        var effectiveMax = maxWidth;
        if (effectiveMax === undefined && origW > 20 && jaW > origW * 1.14) {
          effectiveMax = Math.max(origW * 1.14, origW + 12);
        }
        try {
          return effectiveMax === undefined
            ? origFn.call(this, translated, x, y)
            : origFn.call(this, translated, x, y, effectiveMax);
        } finally {
          this.font = prevFont;
        }
      };
    }

    proto.fillText = patchDraw(origFillText);
    proto.strokeText = patchDraw(origStrokeText);
    proto.measureText = function (text) {
      if (currentLang !== 'ja' || typeof text !== 'string') {
        return origMeasureText.call(this, text);
      }
      var translated = translateString(text);
      if (translated === text) return origMeasureText.call(this, text);
      var prevFont = this.font;
      this.font = withJaFont(prevFont);
      try {
        return origMeasureText.call(this, translated);
      } finally {
        this.font = prevFont;
      }
    };
  }

  // --- 2. DOM Text & Attribute Translator (reversible via WeakMap) ---
  var origTextMap = new WeakMap();
  var origAttrMap = new WeakMap();
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  var isApplyingDom = false;

  function processTextNode(node) {
    if (!node || !node.parentElement) return;
    var tag = node.parentElement.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return;
    if (!origTextMap.has(node)) {
      origTextMap.set(node, node.nodeValue);
    } else if (currentLang === 'ja') {
      // If app updated the node to a brand-new English string, capture it as new original
      var prevTranslated = translateString(origTextMap.get(node));
      if (node.nodeValue !== prevTranslated && node.nodeValue !== origTextMap.get(node)) {
        origTextMap.set(node, node.nodeValue);
      }
    } else {
      // In EN mode, keep latest app text as original
      origTextMap.set(node, node.nodeValue);
    }
    var orig = origTextMap.get(node);
    var desired = currentLang === 'ja' ? translateString(orig) : orig;
    if (node.nodeValue !== desired) {
      node.nodeValue = desired;
    }
  }

  function processElementAttrs(el) {
    if (!el || el.nodeType !== 1) return;
    var stored = origAttrMap.get(el);
    if (!stored) {
      stored = {};
      origAttrMap.set(el, stored);
    }
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var val = el.getAttribute(a);
      if (stored[a] === undefined) {
        stored[a] = val;
      }
      var desired = currentLang === 'ja' ? translateString(stored[a]) : stored[a];
      if (val !== desired) {
        el.setAttribute(a, desired);
      }
    }
  }

  function walkDom(root) {
    if (!root) return;
    isApplyingDom = true;
    try {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      var cur = root;
      while (cur) {
        if (cur.nodeType === 3) processTextNode(cur);
        else if (cur.nodeType === 1) processElementAttrs(cur);
        cur = walker.nextNode();
      }
    } finally {
      isApplyingDom = false;
    }
  }

  function setLanguage(lang) {
    var next = lang === 'en' ? 'en' : 'ja';
    currentLang = next;
    document.documentElement.lang = next;
    try { global.localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
    if (document.body) walkDom(document.body);
    // Trigger synthetic resize so non-rAF static canvases redraw immediately
    try { global.dispatchEvent(new Event('resize')); } catch (e) {}
    try { global.dispatchEvent(new CustomEvent('kitworks:langchange', { detail: { lang: next } })); } catch (e) {}
  }

  global.addEventListener('message', function (ev) {
    if (ev && ev.data && ev.data.type === 'kw-set-lang') {
      setLanguage(ev.data.lang);
    }
  });

  global.addEventListener('storage', function (ev) {
    if (ev && ev.key === STORAGE_KEY && (ev.newValue === 'ja' || ev.newValue === 'en')) {
      setLanguage(ev.newValue);
    }
  });

  function startObserver() {
    if (!document.body) return;
    walkDom(document.body);
    var obs = new MutationObserver(function (mutations) {
      if (isApplyingDom) return;
      isApplyingDom = true;
      try {
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (m.type === 'characterData') {
            processTextNode(m.target);
          } else if (m.type === 'childList') {
            for (var j = 0; j < m.addedNodes.length; j++) {
              var n = m.addedNodes[j];
              if (n.nodeType === 3) processTextNode(n);
              else if (n.nodeType === 1) walkDom(n);
            }
          }
        }
      } finally {
        isApplyingDom = false;
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
  }

  global.KitWorksI18n = {
    getLang: function () { return currentLang; },
    setLang: setLanguage,
    t: translateString,
  };
})(window);
