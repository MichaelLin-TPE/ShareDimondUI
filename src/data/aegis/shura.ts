// 修羅職業頁(/shura)的內容。數字全部對 L1Server ShuraRules / KatanaRules / ClassGrowthRules(2026-12-01 16:54 HEAD 933abf80)。
// ⚠️ 修羅還沒開放:OPEN = false 時全部標「即將登場」。正式開放改 true,數字重新對一次。
export const SHURA_OPEN = false

export type ShuraSchool = 'brand' | 'soul' | 'chaos' | 'shura'

export interface ShuraSkill {
  /** 也是水晶圖檔名 public/shura/crystal/<id>.webp */
  id: string
  name: string
  school: ShuraSchool
  kind: '主動' | '被動' | '增益' | '開關'
  lv: number
  /** 一句話:這招在幹嘛 */
  hook: string
  effect: string[]
  /** 影片下面的一行說明(遊戲裡沒有施放特效的被動) */
  fxNote?: string
  cost: string
  cd: string
  /** 水晶從哪裡來 */
  from: string
  /** 重要六式:小怪 0.01% / 世界王 5%,掉落全服廣播 */
  rare?: boolean
}

export const SHURA_SCHOOLS: { key: ShuraSchool; name: string; line: string }[] = [
  { key: 'brand', name: '烙印', line: '把每一刀的殺意烙在自己身上,疊滿了,再一刀一刀還給敵人。' },
  { key: 'soul', name: '靈魂', line: '砍得越多,身邊的魂越多。擋刀、連斬,或燒成自己的血。' },
  { key: 'chaos', name: '渾沌', line: '穿過敵人、鎖住敵人。敵人的血越少,刀越狠。' },
  { key: 'shura', name: '修羅', line: '一刀三人。正與邪,兩條路都走得到頂。' },
]

export const SHURA_SKILLS: ShuraSkill[] = [
  { id: 'mark', name: '印記', school: 'brand', kind: '被動', lv: 25, cost: '無', cd: '無', from: '地獄犬 1%', hook: '每一刀都可能烙下印記',
    effect: ['普通攻擊 10% 機率打出 2 倍傷害,並獲得 1 層烙印。', '烙印疊在自己身上,最多 5 層;10 秒沒有再獲得就消失。'] },
  { id: 'brandblade', name: '烙印之刃', school: 'brand', kind: '主動', lv: 20, cost: '4 MP、靈魂 2 顆', cd: '1 秒', from: '食人妖精 1%', hook: '燒兩顆魂,斬出一道赤紅劍氣',
    effect: ['射程 5 格,斬出劍氣造成 1.5 倍傷害。', '打中必定獲得 1 層烙印:把靈魂換成烙印。'] },
  { id: 'guillotine', name: '斷頭台', school: 'brand', kind: '主動', lv: 40, cost: '3 MP、烙印 1 層', cd: '5 秒', rare: true, from: '思克巴女皇、死亡的骷髏斧手、深海奎斯坦修 0.01%;世界王 死亡騎士、反王肯恩 5%', hook: '有幾層烙印,就能斬幾次',
    effect: ['射程 4 格,消耗 1 層烙印。身上 1 層時 1.9 倍傷害,每多 1 層 +0.1,滿 5 層 2.3 倍。', '目標定身 2 ~ 4 秒(不能移動);首領不受定身。', '它轉它的 5 秒,別的招照出不誤。'] },
  { id: 'reap', name: '靈魂收割', school: 'soul', kind: '被動', lv: 15, cost: '無', cd: '無', from: '15 級試煉;骷髏弓箭手 1%', hook: '砍中,就把魂帶走',
    effect: ['普通攻擊 25% 機率吸取 1 顆靈魂,並回復 4 魔力。', '擊倒敵人再吸 2 顆,並回復 3 魔力。', '最多 20 顆;下線或死亡歸零。'] },
  { id: 'burn', name: '靈魂灼燒', school: 'soul', kind: '主動', lv: 30, cost: '身上全部靈魂', cd: '15 秒', from: '30 級試煉;奇岩地獄犬 1%', hook: '一口氣燒掉,換回一條命',
    effect: ['燒光身上的靈魂,每顆回復 1% 最大體力,滿魂 20 顆就是 20%。', '至少要 3 顆靈魂。保命用的一招,冷卻 15 秒。'] },
  { id: 'shield', name: '靈魂之盾', school: 'soul', kind: '被動', lv: 35, cost: '靈魂 1 顆', cd: '每秒最多 1 次', from: '45 級試煉;受詛咒的蜥蜴人 1%', hook: '魂替她挨那一下',
    effect: ['身上有靈魂時,受到物理傷害自動消耗 1 顆,那一下傷害 −15%。'] },
  { id: 'break', name: '靈魂破壞', school: 'soul', kind: '主動', lv: 45, cost: '靈魂 2 顆', cd: '無', from: '骷髏警衛 1%', hook: '一口氣,砍兩刀',
    effect: ['對面前一格的目標連砍 2 下,每下 1.3 倍傷害。', '沒有冷卻,靈魂夠就能一直放。'] },
  { id: 'arm', name: '靈魂武裝', school: 'soul', kind: '增益', lv: 55, cost: '20 MP', cd: '無', from: '活鎧甲 1%', hook: '魂纏在身上,越挨打越有魂',
    effect: ['持續 300 秒,近距離迴避 +10%。', '被打到時 20% 機率回 1 顆靈魂(每秒最多 1 顆)。'] },
  { id: 'grace', name: '靈魂加護', school: 'soul', kind: '被動', lv: 60, cost: '無', cd: '無', rare: true, from: '地獄的靈魂(紅)、墮落的司祭、鬼火 0.01%;世界王 不死鳥、古代巨人 5%', hook: '有些刀,根本碰不到她',
    effect: ['被近距離或遠距離攻擊時,1% 機率那一下完全無效,並回 1 顆靈魂。'] },
  { id: 'cshield', name: '渾沌護盾', school: 'chaos', kind: '被動', lv: 45, fxNote: '常駐被動,遊戲裡沒有施放特效', cost: '無', cd: '無', from: '50 級試煉;雪怪 1%', hook: '近身戰裡站得更久',
    effect: ['受到的近距離傷害 −5%。'] },
  { id: 'mirage', name: '渾沌蜃景', school: 'chaos', kind: '主動', lv: 50, cost: '10 MP', cd: '5 秒', from: '思克巴 1%', hook: '看見她的時候,她已經在你身後',
    effect: ['衝到 3 格內的目標身後,造成 1.5 倍傷害。', '目標每少 10% 體力再 +10%,最高 2.5 倍;打中回 1 顆靈魂。', '之後 2 秒,自己受到的物理傷害 −30%。'] },
  { id: 'power', name: '渾沌之力', school: 'chaos', kind: '增益', lv: 58, cost: '25 MP', cd: '無', from: '冰人 1%', hook: '赤紅的氣,常駐在身上',
    effect: ['持續 300 秒,近距離傷害 +10%。'] },
  { id: 'domain', name: '渾沌領域', school: 'chaos', kind: '主動', lv: 60, cost: '30 MP、靈魂 5 顆', cd: '10 秒', rare: true, from: '恐怖的伊弗利特、炎魔的分身、深海伊萊克頓 0.01%;世界王 惡魔、賽尼斯 5%', hook: '踏進來,就別想走',
    effect: ['周圍 2 格內的敵人各自定身 2 ~ 4 秒(不能移動);首領不受定身。'] },
  { id: 'chaosblade', name: '渾沌之刃', school: 'chaos', kind: '增益', lv: 60, cost: '25 MP', cd: '無', rare: true, from: '地獄的鋼鐵高崙、鋼鐵高侖、火蜥蜴 0.01%;世界王 變形怪首領、巴風特 5%', hook: '刀上點火,順手帶回一顆魂',
    effect: ['持續 60 秒,近距離傷害 +10%,並立刻回 1 顆靈魂。', '效果還在的時候補放,只延長時間,不再給魂。'] },
  { id: 'cleave', name: '特殊攻擊:修羅', school: 'shura', kind: '開關', lv: 52, cost: '每刀 2 MP', cd: '無', rare: true, from: '不幸的死亡之劍、骷髏鬥士、巨大強化白螞蟻 0.01%;世界王 克特、黑長者 5%', hook: '一刀,三個人',
    effect: ['開啟後,普通攻擊同時砍面前三格,兩側的目標受到 50% 傷害。', '再放一次關閉。'] },
  { id: 'mind', name: '精通心靈', school: 'shura', kind: '被動', lv: 60, fxNote: '強化靈魂收割:吸魂機率 25% → 40%', cost: '無', cd: '無', rare: true, from: '不幸的思克巴、歐姆裝甲兵、阿魯巴 0.01%;世界王 冰之女王、巨蟻女皇 5%', hook: '刀與心合一',
    effect: ['靈魂收割的機率提高到 40%,近距離傷害 +5%。'] },
  { id: 'loss', name: '心靈喪失', school: 'shura', kind: '被動', lv: 60, fxNote: '常駐被動,遊戲裡沒有施放特效', cost: '無', cd: '無', from: '歪曲的亞力安 1%', hook: '成佛或成魔,都算數',
    effect: ['邪惡值越高,對玩家的傷害越高(最多 +10%)。', '正義值越高,對怪物的傷害越高(最多 +10%)。'] },
]

export interface ShuraKatana {
  name: string
  line: string
  small: number
  large: number
  hit: number
  dmg: number
  str: number
  /** 無視迴避機率 % */
  ignore: number
  /** 強化哪一招、從哪裡來 */
  perk?: string
  from?: string
  /** 武器魔法:名稱、發動機率 %、短片 public/shura/clip/<clip>.mp4 */
  proc?: { name: string; pct: number; clip: string; line: string }
  /** 畫刀用的顏色:柄、柄卷、鍔、刀背、刀光 */
  c: { grip: string; wrap: string; guard: string; spine: string; glow: string }
}

export const SHURA_KATANAS: ShuraKatana[] = [
  { name: '修練者太刀', line: '第一把刀,磨的是手。', small: 15, large: 15, hit: 2, dmg: 0, str: 0, ignore: 5, from: '創角就有一把,15 級試煉再送,也能找龍神工匠製作', c: { grip: '#684626', wrap: '#b08652', guard: '#77777f', spine: '#585c68', glow: 'rgba(255,255,255,.12)' } },
  { name: '無銘太刀', line: '沒有名字的刀,記得每一場仗。', small: 17, large: 20, hit: 4, dmg: 3, str: 0, ignore: 10, from: '30 級試煉送,也能找龍神工匠製作', c: { grip: '#1a1a20', wrap: '#d6d4c6', guard: '#c4a060', spine: '#788092', glow: 'rgba(255,255,255,.2)' } },
  { name: '鍛鋼太刀', line: '千錘百鍊,刃口泛青。', small: 19, large: 22, hit: 6, dmg: 5, str: 0, ignore: 15, from: '45 級試煉送,也能找龍神工匠製作', c: { grip: '#182c78', wrap: '#78aaeb', guard: '#ced4e0', spine: '#2868e0', glow: 'rgba(60,120,255,.6)' } },
  { name: '血櫻太刀', line: '斬過的地方,落下花瓣。', small: 20, large: 24, hit: 8, dmg: 5, str: 0, ignore: 20, from: '龍神工匠製作:+7 鍛鋼太刀,必定成功', proc: { name: '千櫻亂舞', pct: 6, clip: 'proc4', line: '一刀無聲,血霧綻成滿天櫻花。' }, c: { grip: '#b01428', wrap: '#3c0c12', guard: '#e8b842', spine: '#ec84aa', glow: 'rgba(255,110,160,.65)' } },
  { name: '鬼切太刀', line: '鬼都斬過,何況是人。', small: 23, large: 26, hit: 10, dmg: 8, str: 1, ignore: 30, from: '龍神工匠製作:+7 血櫻太刀,必定成功', proc: { name: '百鬼夜行', pct: 8, clip: 'proc5', line: '一刀切開陰陽,鬼面張口噬下。' }, perk: '靈魂破壞多連砍 1 下', c: { grip: '#3c1460', wrap: '#b67eff', guard: '#5c4878', spine: '#966ef0', glow: 'rgba(150,70,255,.8)' } },
  { name: '修羅太刀', line: '紅穗紅得像血的那一天,它才會出鞘。', small: 31, large: 31, hit: 13, dmg: 17, str: 1, ignore: 50, from: '龍神工匠製作:+8 鬼切太刀,必定成功', proc: { name: '業火三斬', pct: 10, clip: 'proc6', line: '左、右、天,三刀落下,業火順著刀痕燒。' }, perk: '斷頭台傷害 +40%、定身 +1 秒,擊倒目標返還 1 層烙印', c: { grip: '#8c0808', wrap: '#f6c440', guard: '#f4c23a', spine: '#ff963c', glow: 'rgba(255,72,14,.9)' } },
]

/** 升級路線裡不是技能的里程碑;技能照 SHURA_SKILLS 的 lv 排進去 */
export const SHURA_MILESTONES: { lv: number; name: string; note: string }[] = [
  { lv: 12, name: '一般魔法 1 級', note: '修羅也學得了一般魔法' },
  { lv: 24, name: '一般魔法 2 級', note: '' },
  { lv: 36, name: '一般魔法 3 級', note: '' },
  { lv: 51, name: '職業本能 尖銳之刃', note: '拿太刀時近戰傷害每級 +0.75%,70 級滿 15%' },
]

/** 序章五章。文字來自遊戲內修羅的職業介紹(dragonknight-c.tbl);clip = public/shura/clip/<clip>.mp4 */
export const SHURA_STORY: { clip: string; no: string; title: string; lines: string[]; /** 直式畫面要對準的位置 */ focus: string }[] = [
  { clip: 'moon', no: '壹', title: '戰火', lines: ['生於戰火,長於戰火。', '修羅是在無數次生死之間,把揮刀磨成本能的人。'], focus: '42%' },
  { clip: 'field', no: '貳', title: '無神', lines: ['她們不向神祈禱,也不借龍的力量,', '只相信握在手中的那把刀。'], focus: '60%' },
  { clip: 'tassel', no: '參', title: '紅穗', lines: ['刀柄上繫著一縷紅穗。', '每斬下一名強敵,紅穗的顏色就更深一分。'], focus: '40%' },
  { clip: 'back', no: '肆', title: '境界', lines: ['傳說當它紅得像血的那一天,', '持刀之人將踏入無人到過的境界。'], focus: '14%' },
  { clip: 'face', no: '伍', title: '拔刀', lines: ['對同伴來說,她是最可靠的一把刀。', '對敵人來說,她是最後看見的那道紅光。'], focus: '56%' },
]

/** 序章短片 film.mp4 的時間軸(秒):每一章幾秒、標題什麼時候出現(跟 tools 剪片腳本同一組) */
export const SHURA_FILM = { shot: 5, title: 28.4 }

/** 職業試煉四關(AegisQuest 9351~9354) */
export const SHURA_TRIALS: { lv: number; name: string; get: string }[] = [
  { lv: 15, name: '初染', get: '修練者太刀、靈魂收割' },
  { lv: 30, name: '亡者之聲', get: '無銘太刀、靈魂灼燒' },
  { lv: 45, name: '斷鎖', get: '鍛鋼太刀、靈魂之盾' },
  { lv: 50, name: '修羅的試煉', get: '渾沌護盾' },
]

/** 連招主片的時間軸(秒、靈魂、烙印、招式名、一句話);產影片那支 combo.py 一起輸出,重做影片要跟著換 */
export const SHURA_COMBO: { t: number; souls: number; brand: number; label: string; note: string }[] = [
  { t: 0.0, souls: 8, brand: 0, label: '', note: '' },
  { t: 0.52, souls: 9, brand: 0, label: '靈魂收割', note: '普攻 25% 收 1 顆魂、回 4 魔力' },
  { t: 1.48, souls: 10, brand: 0, label: '靈魂收割', note: '普攻 25% 收 1 顆魂、回 4 魔力' },
  { t: 2.64, souls: 8, brand: 1, label: '烙印之刃', note: '2 顆魂換 1 層烙印' },
  { t: 2.96, souls: 6, brand: 1, label: '靈魂破壞', note: '一口氣連砍兩下,沒有冷卻' },
  { t: 3.28, souls: 6, brand: 0, label: '斷頭台', note: '燒 1 層烙印,定身' },
  { t: 3.64, souls: 7, brand: 0, label: '渾沌蜃景', note: '穿到身後,再收 1 顆魂' },
  { t: 4.48, souls: 5, brand: 1, label: '烙印之刃', note: '自己的 1 秒轉完,就能再出' },
  { t: 5.64, souls: 6, brand: 1, label: '靈魂收割', note: '普攻 25% 收 1 顆魂、回 4 魔力' },
  { t: 6.4, souls: 4, brand: 1, label: '靈魂破壞', note: '斷頭台還在轉,照樣能出' },
  { t: 6.72, souls: 2, brand: 2, label: '烙印之刃', note: '再疊一層,留給下一次斷頭台' },
  { t: 7.68, souls: 4, brand: 2, label: '擊倒回魂', note: '倒下的那一刻,收回 2 顆魂、3 魔力' },
  { t: 9.2, souls: 4, brand: 2, label: '', note: '' },
  { t: 9.64, souls: 5, brand: 2, label: '靈魂收割', note: '普攻 25% 收 1 顆魂、回 4 魔力' },
  { t: 10.6, souls: 6, brand: 2, label: '靈魂收割', note: '普攻 25% 收 1 顆魂、回 4 魔力' },
  { t: 11.68, souls: 1, brand: 2, label: '渾沌領域', note: '5 顆魂,鎖住整圈' },
  { t: 12.0, souls: 1, brand: 2, label: '特殊攻擊:修羅', note: '領域還在轉,0.3 秒後就接下一招' },
  { t: 12.32, souls: 1, brand: 1, label: '斷頭台', note: '領域、特殊攻擊、斷頭台,三招 0.6 秒' },
  { t: 15.56, souls: 5, brand: 1, label: '擊倒回魂', note: '倒兩個,收 4 顆' },
  { t: 16.52, souls: 7, brand: 1, label: '擊倒回魂', note: '再倒一個,收 2 顆' },
  { t: 16.72, souls: 7, brand: 0, label: '', note: '' },
  { t: 17.52, souls: 7, brand: 0, label: '渾沌之力', note: '增益沒有冷卻,隨時補' },
  { t: 17.84, souls: 8, brand: 0, label: '渾沌蜃景', note: '5 秒早就轉好了' },
  { t: 18.16, souls: 0, brand: 0, label: '靈魂灼燒', note: '剩下的魂全部燒成血' },
]
