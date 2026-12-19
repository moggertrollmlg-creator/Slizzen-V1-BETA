// Конфигурация: иконки, темы, каталоги, награды, параметры баланса

const ICONS = {
  record: '🏆', coin: '🪙', length: '📏', bonus: '✨', combo: '🔥', food: '🍎',
  games: '🎮', portal: '🌀', time: '⏱', clean: '🧼', gold: '🟡', pollen: '🌿',
  shrink: '📉', debuff: '⚠', life: '❤', shield: '🛡', magnet: '🧲', lava: '🌋', speed: '⚡',
  maps: '🗺', shop: '🛒', play: '▶', goals: '🎯', profile: '🐛', pause: '⏸',
  skins: '🎨', upgrades: '⚙',
  trailNone: '—', trailSparks: '✧', trailBubbles: '◦', trailGhost: '👻', trailStars: '⭐', trailFire: '🔥'
};
function applyIcons(){
  document.querySelectorAll('[data-ico]').forEach(el => { const k = el.dataset.ico; if (ICONS[k] != null) el.textContent = ICONS[k]; });
}

const THEMES = [
  { id: 'white', name: 'Белый',  c: '#ffffff' },
  { id: 'teal',  name: 'Бирюза', c: '#4cc9c0' },
  { id: 'amber', name: 'Янтарь', c: '#f2b43a' },
  { id: 'violet',name: 'Фиолет', c: '#a78bfa' },
  { id: 'rose',  name: 'Роза',   c: '#ff6b9d' },
  { id: 'lime',  name: 'Лайм',   c: '#a3e635' }
];

// ---------- настройки игры ----------
const RUSH = 2.6;
const SPEEDUP_EVERY = 10, SPEEDUP_FACTOR = 0.88;
const BONUS_LIFE = 9000;
const LAVA_FALL = 7;
const LAVA_MAX_DROPS = 4;
const LAVA_WARN = 380;
const LAVA_EVERY = 10000;
const LAVA_ROCK_LIFE = 10000;
const MINT_POLLEN_MAX = 3;
const MINT_POLLEN_LIFE = 7000;
const PORTAL_COOLDOWN = 6;
const BONUS = {
  shield: { name: 'Неуязвимость', color: '#4cc9f0', dur: 6000 },
  slow:   { name: 'Замедление',   color: '#a78bfa', dur: 6000 },
  x2:     { name: 'Очки ×2',      color: '#ffd23f', dur: 8000 },
  shrink: { name: 'Сжатие',       color: '#ff6b9d', dur: 0 },
};
const BONUS_TYPES = Object.keys(BONUS);
const MAPS = [
  {id:'sewer',name:'Канализация',desc:'Классическая тёмная карта',about:'Стартовая карта без особых ловушек: только еда, бонусы и дебафы. С ростом скорости на поле появляются стены — не врезайся в них и в собственный хвост. Событие «Смыв»: каждые 3 хода поток сдвигает еду и бонусы на клетку по течению.',price:0,bg:'#0c0c0c',dot:'rgba(255,255,255,.07)',preview:'linear-gradient(135deg,#101820,#050608)'},
  {id:'space',name:'Космос',desc:'Звёздная глубина',about:'Два портала связывают поле: влетаешь в один — выходишь из другого, а тело выползает следом. С ростом скорости появляются стены. Улучшение «Червоточина» не тратит ход в портале и даёт монеты. Событие «Невесомость»: края поля на 8 секунд работают как телепорт, а еда медленно дрейфует с отскоком от границ.',price:240,bg:'#080d22',dot:'rgba(120,170,255,.18)',preview:'radial-gradient(circle at 30% 35%,#5266a8,#11152d 60%,#050711)'},
  {id:'mint',name:'Мятный сад',desc:'Спокойные зелёные оттенки',about:'Периодически появляется пыльца (до 3 штук) — успей собрать, пока не исчезла: она даёт монеты и идёт в статистику. С ростом скорости появляются стены. Событие «Цветение»: разом появляется вся пыльца (3 шт.) и +2 еды, змейка медленнее на 12%, а каждая собранная пыльца и еда приносит +1 монету.',price:360,bg:'#0b211c',dot:'rgba(130,255,200,.16)',preview:'linear-gradient(135deg,#164b3c,#071711)'},
  {id:'lava',name:'Лавовая пещера',desc:'Жаркая красно-оранжевая карта',about:'С неба периодически падают 1–4 лавовые капли: красно-оранжевый круг показывает место падения, затем там остаётся лава на несколько секунд. Коснёшься — конец забега (если нет «Термостойкости»). С ростом скорости появляются стены. Событие «Волна жара»: два крайних ряда (сверху или снизу) на 8 секунд заливаются лавой — спасает «Термостойкость».',price:480,bg:'#24100e',dot:'rgba(255,130,70,.16)',preview:'linear-gradient(135deg,#71301b,#1b0908)'}
];
const QUESTS = [
  {id:'score20',title:'Разогрев',desc:'Набери 20 очков за один забег',goal:20,reward:35,kind:'score'},
  {id:'food15',title:'Большой аппетит',desc:'Съешь 15 кусочков еды',goal:15,reward:25,kind:'food'},
  {id:'bonus5',title:'Охотник за бонусами',desc:'Подбери 5 бонусов',goal:5,reward:30,kind:'bonuses'},
  {id:'score50',title:'Полтинник',desc:'Набери 50 очков за один забег',goal:50,reward:80,kind:'score'},
  {id:'food40',title:'Обжора',desc:'Съешь 40 кусочков еды суммарно',goal:40,reward:55,kind:'food'},
  {id:'bonus15',title:'Коллекционер бонусов',desc:'Подбери 15 бонусов суммарно',goal:15,reward:70,kind:'bonuses'},
  {id:'games10',title:'Завсегдатай',desc:'Сыграй 10 партий',goal:10,reward:45,kind:'games'},
  {id:'coins200',title:'Скопидом',desc:'Накопи 200 монет на счету',goal:200,reward:60,kind:'coins'},
  {id:'gold3',title:'Золотая лихорадка',desc:'Съешь 3 золотые блюда',goal:3,reward:90,kind:'gold'},
  {id:'pollen5',title:'Садовник',desc:'Собери 5 пыльцы в Мятном саду',goal:5,reward:75,kind:'pollen'},
  {id:'portal3',title:'Путешественник',desc:'Пройди 3 портала в Космосе',goal:3,reward:85,kind:'portal'},
  {id:'survive120',title:'Стойкий',desc:'Продержись 120 секунд в одном забеге',goal:120,reward:100,kind:'time'},
  {id:'score100',title:'Сотка',desc:'Набери 100 очков за один забег',goal:100,reward:180,kind:'score'},
  {id:'food100',title:'Обжора-про',desc:'Съешь 100 кусочков еды суммарно',goal:100,reward:130,kind:'food'},
  {id:'bonus30',title:'Магнат бонусов',desc:'Подбери 30 бонусов суммарно',goal:30,reward:140,kind:'bonuses'},
  {id:'games25',title:'Ветеран',desc:'Сыграй 25 партий',goal:25,reward:110,kind:'games'},
  {id:'coins500',title:'Казначей',desc:'Накопи 500 монет на счету',goal:500,reward:150,kind:'coins'},
  {id:'gold10',title:'Золотой король',desc:'Съешь 10 золотых блюд',goal:10,reward:200,kind:'gold'},
  {id:'pollen15',title:'Главный садовник',desc:'Собери 15 пыльцы в Мятном саду',goal:15,reward:170,kind:'pollen'},
  {id:'portal10',title:'Проводник',desc:'Пройди 10 порталов в Космосе',goal:10,reward:180,kind:'portal'},
  {id:'survive300',title:'Непробиваемый',desc:'Продержись 300 секунд в одном забеге',goal:300,reward:250,kind:'time'},
  {id:'shrink5',title:'Диета',desc:'Сожмись 5 раз бонусом Сжатие',goal:5,reward:120,kind:'shrink'},
  {id:'debuff5',title:'Рисковый',desc:'Подбери 5 красных дебафов',goal:5,reward:110,kind:'debuff'},
  {id:'combo5',title:'Серия',desc:'Собери 5 еды подряд без единой смерти',goal:5,reward:130,kind:'combo'},
  {id:'portal30',title:'Мастер порталов',desc:'Пройди 30 порталов в Космосе',goal:30,reward:240,kind:'portal'},
  {id:'portal50',title:'Хранитель червоточин',desc:'Пройди 50 порталов в Космосе',goal:50,reward:320,kind:'portal'},
  {id:'time600',title:'Стойкий-2',desc:'Продержись 10 минут суммарно в игре',goal:600,reward:220,kind:'totaltime'},
  {id:'gold15',title:'Золотая жила',desc:'Съешь 15 золотых блюд',goal:15,reward:230,kind:'gold'},
  {id:'combo10',title:'Комбо-мастер',desc:'Собери серию из 10 кусочков подряд',goal:10,reward:210,kind:'combo'},
  {id:'clean1',title:'Чистюля',desc:'Доиграй забег до конца без единого дебафа',goal:1,reward:200,kind:'clean'}
];
const ACHIEVEMENTS = [
  { id:'firstFood', icon:ICONS.food, title:'Первый шаг', desc:'Съесть первую еду', cond: () => (save.stats.food||0) >= 1 },
  { id:'food25', icon:ICONS.food, title:'Голодный', desc:'Съесть 25 единиц еды', cond: () => (save.stats.food||0) >= 25 },
  { id:'score30', icon:ICONS.record, title:'Рекордсмен', desc:'Набрать 30 очков за один забег', cond: () => Math.max(best||0, save.stats.bestRunScore||0) >= 30 },
  { id:'bonuses10', icon:ICONS.bonus, title:'Коллекционер', desc:'Подобрать 10 бонусов', cond: () => (save.stats.bonuses||0) >= 10 },
  { id:'coins250', icon:ICONS.coin, title:'Копилка', desc:'Накопить 250 монет', cond: () => (save.coins||0) >= 250 },
  { id:'games10', icon:ICONS.games, title:'Не сдаёмся', desc:'Сыграть 10 партий', cond: () => (save.stats.games||0) >= 10 },
  { id:'portals50', icon:ICONS.portal, title:'Проводник', desc:'Пройти 50 порталов в Космосе', cond: () => (save.stats.portals||0) >= 50 },
  { id:'bestTime300', icon:ICONS.time, title:'Марафонец', desc:'Продержаться 5 минут в одном забеге', cond: () => (save.stats.bestTime||0) >= 300 },
  { id:'clean1', icon:ICONS.clean, title:'Чистюля', desc:'Доиграть забег без единого дебафа', cond: () => (save.stats.cleanRuns||0) >= 1 },
  { id:'gold30', icon:ICONS.gold, title:'Тридцать золотых', desc:'Съесть 30 золотых блюд', cond: () => (save.stats.gold||0) >= 30 },
  { id:'combo10', icon:ICONS.combo, title:'Комбо-мастер', desc:'Собрать серию из 10 кусочков', cond: () => (save.stats.bestCombo||0) >= 10 },
  { id:'score50', icon:ICONS.record, title:'Полтинник', desc:'Набрать 50 очков за один забег', cond: () => Math.max(best||0, save.stats.bestRunScore||0) >= 50 },
  { id:'score100', icon:ICONS.record, title:'Сотка', desc:'Набрать 100 очков за один забег', cond: () => Math.max(best||0, save.stats.bestRunScore||0) >= 100 },
  { id:'score200', icon:ICONS.record, title:'Космический рекорд', desc:'Набрать 200 очков за один забег', cond: () => Math.max(best||0, save.stats.bestRunScore||0) >= 200 },
  { id:'food100', icon:ICONS.food, title:'Обжора', desc:'Съесть 100 единиц еды', cond: () => (save.stats.food||0) >= 100 },
  { id:'bonuses50', icon:ICONS.bonus, title:'Магнат бонусов', desc:'Подобрать 50 бонусов', cond: () => (save.stats.bonuses||0) >= 50 },
  { id:'games25', icon:ICONS.games, title:'Ветеран', desc:'Сыграть 25 партий', cond: () => (save.stats.games||0) >= 25 },
  { id:'games50', icon:ICONS.games, title:'Легенда', desc:'Сыграть 50 партий', cond: () => (save.stats.games||0) >= 50 },
  { id:'combo20', icon:ICONS.combo, title:'Спринтер', desc:'Собрать серию из 20 кусочков', cond: () => (save.stats.bestCombo||0) >= 20 },
  { id:'combo30', icon:ICONS.combo, title:'Неудержимый', desc:'Собрать серию из 30 кусочков', cond: () => (save.stats.bestCombo||0) >= 30 },
  { id:'portals10', icon:ICONS.portal, title:'Путешественник', desc:'Пройти 10 порталов в Космосе', cond: () => (save.stats.portals||0) >= 10 },
  { id:'portals100', icon:ICONS.portal, title:'Хранитель порталов', desc:'Пройти 100 порталов в Космосе', cond: () => (save.stats.portals||0) >= 100 },
  { id:'pollen10', icon:ICONS.pollen, title:'Садовник', desc:'Собрать 10 пыльцы в Мятном саду', cond: () => (save.stats.pollen||0) >= 10 },
  { id:'bestTime600', icon:ICONS.time, title:'Часовщик', desc:'Продержаться 10 минут в одном забеге', cond: () => (save.stats.bestTime||0) >= 600 },
  { id:'coins1000', icon:ICONS.coin, title:'Богач', desc:'Накопить 1000 монет', cond: () => (save.coins||0) >= 1000 },
  { id:'gold100', icon:ICONS.gold, title:'Золотой король', desc:'Съесть 100 золотых блюд', cond: () => (save.stats.gold||0) >= 100 },
  { id:'shrink10', icon:ICONS.shrink, title:'Диетолог', desc:'Сжать змейку 10 раз', cond: () => (save.stats.shrink||0) >= 10 },
  { id:'clean10', icon:ICONS.clean, title:'Идеалист', desc:'Доиграть 10 забегов без дебафов', cond: () => (save.stats.cleanRuns||0) >= 10 },
  { id:'maps4', icon:ICONS.maps, title:'Картограф', desc:'Открыть все карты', cond: () => (save.ownedMaps||[]).length >= 4 },
  { id:'skins5', icon:ICONS.skins, title:'Модник', desc:'Открыть 5 скинов', cond: () => (save.owned.skin||[]).length >= 5 },
  { id:'upg10', icon:ICONS.upgrades, title:'Прокачка', desc:'Купить 10 улучшений', cond: () => Object.values(save.upg||{}).reduce((n,v)=>n+(+v||0),0) >= 10 }
];

// ---------- каталог магазина ----------
const TRAILS = [
  { id: 'none',    name: 'Без следа', desc: 'Чистый минимализм',            price: 0,   pv: ICONS.trailNone },
  { id: 'sparks',  name: 'Искры',     desc: 'Белые искорки за хвостом',     price: 40,  pv: ICONS.trailSparks },
  { id: 'bubbles', name: 'Пузырьки',  desc: 'Лёгкие пузырьки всплывают',    price: 80,  pv: ICONS.trailBubbles },
  { id: 'ghost',   name: 'Призрак',   desc: 'Угасающий шлейф-эхо',          price: 120, pv: ICONS.trailGhost },
  { id: 'stars',   name: 'Звёзды',    desc: 'Золотые звёздочки',            price: 160, pv: ICONS.trailStars },
  { id: 'fire',    name: 'Огонь',     desc: 'Горящий след из углей',        price: 250, pv: ICONS.trailFire },
];
const SKINS = [
  { id: 'mono',  name: 'Классика', desc: 'Белый → чёрный',     price: 0,   head: [255,255,255], tail: [0,0,0] },
  { id: 'gold',  name: 'Золото',   desc: 'Тёплый золотой',     price: 100, head: [255,232,160], tail: [60,28,0] },
  { id: 'neon',  name: 'Неон',     desc: 'Бирюза → фиолет',    price: 150, head: [120,255,240], tail: [70,20,170] },
  { id: 'ember', name: 'Уголь',    desc: 'Янтарь → бордо',     price: 200, head: [255,190,110], tail: [90,0,25] },
  { id: 'ice',   name: 'Лёд',      desc: 'Голубой → тёмно-синий', price: 220, head: [210,240,255], tail: [10,30,90] },
  { id: 'bigeye', name: 'Большие глаза', desc: 'Крупные глаза и брови', price: 180, head: [255,255,255], tail: [40,40,48], eye: 1.65, brow: true },
  { id: 'stripes', name: 'Полосатая', desc: 'Чёрно-белые полосы по телу', price: 160, head: [255,255,255], tail: [0,0,0], stripes: true },
  { id: 'ghost',  name: 'Призрак', desc: 'Полупрозрачное тело', price: 200, head: [200,235,255], tail: [40,80,160], ghost: 0.55 },
  { id: 'tiger',  name: 'Тигр',   desc: 'Оранжево-чёрные полосы', price: 240, head: [255,170,60], tail: [30,15,0], stripes: true, stripeColor: [20,12,0] },
];
const SIZES = [
  { id: 's1',  name: 'Обычная голова',  desc: 'Захват только в своей клетке',                         price: 0,   mult: 1 },
  { id: 's13', name: 'Крупная голова',  desc: 'Захват с 4 соседних клеток (и дебафов рядом тоже)',    price: 100, mult: 1.3 },
  { id: 's16', name: 'Большая голова',  desc: 'Захват со всех 8 соседних клеток (включая дебафы)',    price: 200, mult: 1.6 },
  { id: 's2',  name: 'Огромная голова', desc: 'Захват предметов в радиусе 2 клеток (включая дебафы)', price: 350, mult: 2 },
];
const CATS = { trail: TRAILS, skin: SKINS, size: SIZES };
const UPGS = [
  { id: 'dur',   name: 'Долгие бонусы',  desc: '+25% к времени действия бонусов за уровень', prices: [120, 240,400], pv: ICONS.time },
  { id: 'life',  name: 'Живучие очки',   desc: 'Очки живут на 1 сек дольше за уровень',      prices: [100, 200,320], pv: ICONS.life },
  { id: 'coin',  name: 'Больше монет',   desc: 'Монеты за очки ×1.5, затем ×2',              prices: [240, 500],     pv: ICONS.coin },
  { id: 'start', name: 'Щит на старте',  desc: 'Неуязвимость в начале забега: 3, затем 6 сек', prices: [300, 600],   pv: ICONS.shield },
  { id: 'bonus', name: 'Частые бонусы',  desc: 'Бонус каждые 8, затем каждые 6 очков',       prices: [300, 600],     pv: ICONS.bonus },
  { id: 'magnet',name: 'Магнит',         desc: 'Еда притягивается к голове с 6 клеток, затем с 9', prices: [360, 640], pv: ICONS.magnet },
  { id: 'gold',  name: 'Золотая жила',   desc: 'Золотая еда даёт 3 очка вместо 2; шанс 9%, затем 12% вместо 6%', prices: [400,720], pv: ICONS.gold },
  { id: 'pollen',name: 'Пчеловод',       desc: 'Пыльца в Мятном саду даёт 3, затем 4 монеты вместо 2', prices: [320, 560],   pv: ICONS.pollen },
  { id: 'portal',name: 'Червоточина',    desc: 'Порталы в Космосе не тратят ход и дают +2, затем +3 монеты', prices: [440,760], pv: ICONS.portal },
  { id: 'lava',  name: 'Термостойкость', desc: 'Магма в Лавовой пещере не убивает, а отбрасывает и даёт щит', prices: [480, 800], pv: ICONS.lava },
  { id: 'shrink',name: 'Сжатие+',        desc: 'Сжатие снимает 6, затем 8 сегментов вместо 4', prices: [340, 600],    pv: ICONS.shrink },
  { id: 'speed', name: 'Разгон',         desc: 'Стартовая скорость 140 мс, затем 120 мс вместо 160', prices: [380, 680], pv: ICONS.speed },
];

// ---------- сохранение ----------
const SHOP_TAB_IDS = ['trail', 'skin', 'size', 'upg'];
const MAP_IDS = MAPS.map(m => m.id);
const THEME_IDS = THEMES.map(t => t.id);
const SAVE_FIELDS = ['coins', 'owned', 'eq', 'upg', 'stats', 'nickname', 'map', 'ownedMaps', 'quests', 'achievements', 'ui', 'bestByMap', 'mapStats', 'daily'];
