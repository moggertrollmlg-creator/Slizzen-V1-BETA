// Конфигурация: иконки, темы, каталоги, награды, параметры баланса

const ICONS = {
  record: '🏆', coin: '🪙', length: '📏', bonus: '✨', combo: '🔥', food: '🍎',
  games: '🎮', portal: '🌀', time: '⏱', clean: '🧼', gold: '🟡', pollen: '🌿',
  shrink: '📉', debuff: '⚠', life: '❤', shield: '🛡', magnet: '🧲', lava: '🌋', speed: '⚡',
  maps: '🗺', shop: '🛒', play: '▶', goals: '🎯', profile: '🐛', pause: '⏸',
  skins: '🎨', upgrades: '⚙', xp: '⭐', level: '📈', daily: '📅', luck: '🍀', reaction: '⚡', quest: '📜', task: '📋',
  fever: '🌶', slow: '🐌', wall: '🧱', sprout: '🌱',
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
// ---------- цели: задания, квесты, достижения ----------
// Задания (QUESTS): 30 исходных + 20 видов × 54 = 1110
// Квесты (QUESTS_BIG): 20 видов × 52 = 1040
// Достижения (ACHIEVEMENTS): 20 видов × 25 + 2 особых = 502, с редкостью

const RARITIES = {
  common:    { id:'common',    name:'Обычное',    plural:'Обычные',    color:'#9ca3af', rank:1 },
  uncommon:  { id:'uncommon',  name:'Необычное',  plural:'Необычные',  color:'#4ade80', rank:2 },
  rare:      { id:'rare',      name:'Редкое',     plural:'Редкие',     color:'#38bdf8', rank:3 },
  epic:      { id:'epic',      name:'Эпическое',  plural:'Эпические',  color:'#c084fc', rank:4 },
  legendary: { id:'legendary', name:'Легендарное',plural:'Легендарные',color:'#ffd23f', rank:5, coins:true }
};
const RARITY_ORDER = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];

const GOAL_KINDS = {
  score: {
    icon: ICONS.record, weight: 4,
    anchors: [10,20,30,50,80,120,200,350,600,1000,2000,5000],
    desc: g => `Набери ${g} очков за один забег`,
    names: ['Разгон','Точный старт','Рывок','Скоростной','Полтинник','Сотня','Рекордсмен','Виртуоз','Гроза полей','Мастер трассы','Космический рекорд','Легенда трассы'],
    quests: ['Испытание скорости','Забег на грани','Охота за рекордом','Турнир чемпионов','Гонка за славой','Предел скорости','Дорога к вершине','Легенда арены','Тропа чемпиона','Забег мечты','Корона рекордсмена','Вершина мастерства']
  },
  food: {
    icon: ICONS.food, weight: 2,
    anchors: [1,5,10,25,50,100,200,400,800,1500,3000,8000],
    desc: g => `Съешь ${g} единиц еды`,
    names: ['Первый кусок','Голодный','Лакомка','Обжора','Гурман','Пир на весь мир','Сытый удав','Король стола','Аппетит змея','Пожиратель','Банкет','Кулинарный триумф'],
    quests: ['Обеденный переполох','Пиршество','Кладовая сладостей','Большой обед','Королевский пир','Охота за угощением','Праздник живота','Стол на весь мир','Вкусная тропа','Пир до рассвета','Гастрономический тур','Легенда об обжоре']
  },
  bonuses: {
    icon: ICONS.bonus, weight: 3,
    anchors: [1,3,5,10,20,35,60,100,180,320,600,1200],
    desc: g => `Подбери ${g} бонусов`,
    names: ['Первый бонус','Счастливчик','Ловец удачи','Коллекционер','Охотник за бонусами','Магнат бонусов','Бонусный король','Хозяин стихий','Талисман удачи','Собиратель чудес','Повелитель бонусов','Легенда бонусов'],
    quests: ['Тропа сокровищ','Охота за талисманами','Собиратель чудес','Ярмарка бонусов','Карусель удачи','Звёздный час','Охота за искрами','Кладовая чудес','Парад талисманов','Магия мгновений','Путь собирателя','Легенда о талисмане']
  },
  games: {
    icon: ICONS.games, weight: 4,
    anchors: [1,3,5,10,20,35,60,100,160,250,400,700],
    desc: g => `Сыграй ${g} партий`,
    names: ['Первая партия','Новичок','Завсегдатай','Ветеран','Опытный игрок','Мастер подземелья','Странник','Испытатель','Гроза карт','Упорный','Несгибаемый','Легенда Slizzen'],
    quests: ['Первый шаг','Испытание новичка','Путь странника','Школа выживания','Турнир смельчаков','Марафон партий','Испытание воли','Круг почёта','Арена чемпионов','Большой забег','Зал славы','Легенда арены']
  },
  coins: {
    icon: ICONS.coin, weight: 0.5,
    anchors: [50,100,200,400,750,1500,3000,6000,12000,25000,50000,100000],
    desc: g => `Накопи ${g} монет на счету`,
    names: ['Первая монетка','Копилка','Скопидом','Казначей','Богач','Золотой мешок','Кладоискатель','Хранитель казны','Финансист','Миллионер','Сокровищница','Император монет'],
    quests: ['Звонкая монета','Поход за золотом','Кладовая гнома','Сундук богача','Ярмарка сокровищ','Золотая жила','Путь торговца','Казначейство','Охота за кладом','Сокровища пещеры','Золотой запас','Легенда о кладе']
  },
  totalCoins: {
    icon: ICONS.coin, weight: 0.35,
    anchors: [50,150,300,600,1200,2500,5000,10000,22000,50000,120000,300000],
    desc: g => `Заработай ${g} монет за всё время`,
    names: ['Заработок','Первая сотня','Добытчик','Старатель','Золотоискатель','Мастер прибыли','Золотая жила','Прибыльный промысел','Магнат','Золотой поток','Казначей империи','Несметное богатство'],
    quests: ['Золотая тропа','Промысел старателя','В погоне за прибылью','Биржа удачи','Золотой прииск','Путь к богатству','Караван монет','Золотая лихорадка','Мастерская прибыли','Река золота','Империя монет','Легенда о золотом змее']
  },
  gold: {
    icon: ICONS.gold, weight: 3,
    anchors: [1,3,5,10,20,40,75,150,300,600,1200,2500],
    desc: g => `Съешь ${g} золотых блюд`,
    names: ['Золотая крошка','Золотой привкус','Любитель золота','Золотая лихорадка','Собиратель золота','Золотой гурман','Золотой король','Сияющий','Блеск и золото','Золотой дракон','Сокровище на тарелке','Властелин золота'],
    quests: ['Сияющая трапеза','Охота за золотом','Пир золотого дракона','Золотое меню','Сокровища на тарелке','Золотой марафон','Охота за блеском','Тропа золотого тельца','Банкет сияния','Золотая коллекция','Властелин золота','Легенда о золотом блюде']
  },
  pollen: {
    icon: ICONS.pollen, weight: 3,
    anchors: [1,3,5,10,20,40,75,150,300,600,1200,2500],
    desc: g => `Собери ${g} пыльцы в Мятном саду`,
    names: ['Первая пылинка','Садовник','Пчеловод','Сборщик нектара','Мятный садовник','Хранитель сада','Мастер пыльцы','Цветочный эльф','Король опыления','Садовая легенда','Повелитель цветов','Дух Мятного сада'],
    quests: ['Тропа пыльцы','Мятный рассвет','Сад чудес','Цветочный сбор','Пчелиная тропа','Весенний марафон','Охота за нектаром','Царство цветов','Мятное королевство','Бал пыльцы','Сад вечного цветения','Легенда о Мятном саде']
  },
  portals: {
    icon: ICONS.portal, weight: 3,
    anchors: [1,3,5,10,20,40,75,150,300,600,1200,2500],
    desc: g => `Пройди ${g} порталов в Космосе`,
    names: ['Первый прыжок','Путешественник','Покоритель пространства','Проводник','Червоточина','Прыгун','Исследователь','Мастер порталов','Хранитель червоточин','Гость галактик','Покоритель космоса','Легенда червоточин'],
    quests: ['Первый портал','Межзвёздный прыжок','Тропа червоточин','Экспедиция','Космический рейс','Галактический маршрут','Окольный путь','Мосты пространства','Звёздная одиссея','Врата галактики','Повелитель порталов','Легенда космоса']
  },
  time: {
    icon: ICONS.time, weight: 3,
    anchors: [15,30,45,60,90,120,180,240,300,450,600,900],
    desc: g => `Продержись ${g} секунд в одном забеге`,
    names: ['Первые секунды','Стойкий','Терпеливый','Выносливый','Марафонец','Долгожитель','Несгибаемый','Часовщик','Хранитель времени','Стальной нерв','Вечный странник','Легенда выдержки'],
    quests: ['Испытание временем','Долгая дорога','Часы испытаний','Марафон стойкости','Тропа терпения','Гонка со временем','Секунды на счету','Осада','Крепость духа','Вечный забег','Хранитель времени','Легенда выдержки']
  },
  totaltime: {
    icon: ICONS.time, weight: 0.4,
    anchors: [60,180,300,600,1200,1800,3600,7200,14400,28800,57600,108000],
    desc: g => `Проведи в игре ${g} секунд`,
    names: ['Первая минута','Любитель игры','Завсегдатай','Постоянный игрок','Ветеран','Старожил','Хранитель времени','Мастер досуга','Неутомимый','Легенда Slizzen','Хозяин времени','Вечный игрок'],
    quests: ['Долгий вечер','Путь игрока','Хроники Slizzen','Марафон дней','Верность игре','Большое путешествие','Книга времени','Орден ветеранов','Клуб полуночников','Хранители традиций','Зал вечности','Легенда времени']
  },
  shrink: {
    icon: ICONS.shrink, weight: 3,
    anchors: [1,2,3,5,8,12,20,35,60,100,180,350],
    desc: g => `Примени бонус «Сжатие» ${g} раз`,
    names: ['Худышка','Диетолог','Лёгкий','Стройный','Компактный','Минималист','Мастер сжатия','Короткая тропа','Тонкая настройка','Элегантный','Сжатый идеал','Легенда сжатия'],
    quests: ['Диета змейки','Тонкая талия','Путь минимализма','Фокус','Сжатая форма','Элегантность','Искусство краткости','Лаконичность','Короткий путь','Минимум','Мастер компактности','Легенда о коротком хвосте']
  },
  debuff: {
    icon: ICONS.debuff, weight: 3,
    anchors: [1,2,3,5,8,12,20,35,60,100,180,350],
    desc: g => `Подбери ${g} красных дебафов`,
    names: ['Рисковый','Бесстрашный','Сорвиголова','Смельчак','Искатель приключений','Без тормозов','Ходок по краю','Игрок на нервах','Покоритель опасностей','Безумный','Храбрец','Легенда риска'],
    quests: ['Игра с огнём','Опасный поворот','Тропа смельчака','На краю','Риск ради славы','Бесстрашный забег','Мимо ловушек','Испытание нервов','Охота на неприятности','Без страха','Дорога храбреца','Легенда о сорвиголове']
  },
  combo: {
    icon: ICONS.combo, weight: 3,
    anchors: [2,3,5,8,10,15,20,30,45,70,100,180],
    desc: g => `Собери серию из ${g} кусочков подряд`,
    names: ['Серия','Комбо','Цепочка','Точность','Серийный мастер','Комбо-мастер','Неудержимый','Виртуоз','Цепная реакция','Мастер серий','Король комбо','Легенда комбо'],
    quests: ['Цепная реакция','Тропа комбо','Серийный забег','Точный расчёт','Поток','Ритм','Каскад','Непрерывность','Идеальная серия','Вихрь','Мастер цепочки','Легенда о великой серии']
  },
  clean: {
    icon: ICONS.clean, weight: 4,
    anchors: [1,2,3,5,8,12,20,35,60,100,180,350],
    desc: g => `Заверши ${g} забегов без единого дебафа`,
    names: ['Чистюля','Аккуратный','Идеалист','Безупречный','Чистая работа','Без пятен','Мастер чистоты','Стерильно','Безукоризненный','Кристальная игра','Совершенство','Легенда чистоты'],
    quests: ['Чистый лист','Безупречная тропа','Идеальный забег','Без единой ошибки','Кристальный путь','Искусство чистоты','Стерильный марафон','Аккуратный ход','Чистая серия','Безукоризненно','Великолепный финиш','Легенда о чистом забеге']
  },
  xp: {
    icon: ICONS.xp || ICONS.bonus, weight: 0.6,
    anchors: [50,150,300,600,1200,2500,5000,10000,20000,40000,80000,150000],
    desc: g => `Набери ${g} опыта`,
    names: ['Первые крохи опыта','Ученик','Школьник','Практикант','Знаток','Опытный','Мастер','Профессор','Гуру','Архимаг','Хранитель знаний','Легенда знаний'],
    quests: ['Урок первый','Тетрадь практики','Экзамен','Путь ученика','Академия','Лекция мастера','Испытание знаний','Диплом','Курс молодого змея','Научная работа','Защита диссертации','Легенда академии']
  },
  level: {
    icon: ICONS.level || ICONS.record, weight: 6,
    anchors: [2,3,4,5,7,9,12,16,22,30,45,100],
    desc: g => `Достигни ${g}-го уровня`,
    names: ['Уровень первый','Растущий','Ступень','Покоритель вершин','Элита','Высший круг','Ас','Гранд','Магистр','Великий','Небожитель','Легенда уровней'],
    quests: ['Первая ступень','Лестница вверх','Путь к вершине','Испытание роста','Восхождение','Круг избранных','Высокая башня','Орден мастеров','Зал славы','Вершина','Пик славы','Легенда о вершине']
  },
  upgrades: {
    icon: ICONS.upgrades, weight: 5, cap: 26,
    anchors: [1,2,4,6,8,10,12,15,18,21,24,26],
    desc: g => `Купи ${g} улучшений`,
    names: ['Первое улучшение','Мастерская','Изобретатель','Инженер','Улучшатель','Технолог','Конструктор','Механик','Изобретательный','Модернизатор','Мастер апгрейдов','Легенда улучшений'],
    quests: ['Сборка','Первая деталь','Мастерская','Чертёж','Механизмы','Улучшение за улучшением','Инженерный проект','Великая стройка','Фабрика','Технопарк','Полигон','Легенда о великом мастере']
  },
  dailyStreak: {
    icon: ICONS.daily || ICONS.games, weight: 5,
    anchors: [1,2,3,4,5,6,7,10,14,21,30,365],
    desc: g => `Заходи в игру ${g} дней подряд`,
    names: ['Первый день','Верный','Постоянный','Каждый день','Дисциплина','Серия дней','Привычка','Неделя','Месяц','Хранитель серии','Неразлучный','Легенда верности'],
    quests: ['Утро доброе','Распорядок','Путь постоянства','Календарь','Традиция','Ежедневник','Хроника дней','Клуб верных','Марафон дней','Серия побед','Неразлучные','Легенда о верном игроке']
  },
  luck: {
    icon: ICONS.luck || ICONS.shield, weight: 3, cap: 1000,
    anchors: [10,25,50,80,120,170,230,300,400,550,750,1000],
    desc: g => `Прокачай навык «Удача» до ${g}`,
    names: ['Везунчик','Счастливчик','Талисман','Любимец судьбы','Везучий','Колесо фортуны','Барон удачи','Магнит везения','Король удачи','Избранник судьбы','Повелитель фортуны','Легенда удачи'],
    quests: ['Поймай удачу','Счастливый случай','Фортуна','Тропа везения','Талисман','Звезда удачи','Колесо фортуны','Джекпот','Золотая подкова','Дар судьбы','Улыбка фортуны','Легенда о везунчике']
  },
  reaction: {
    icon: ICONS.reaction || ICONS.speed, weight: 3, cap: 1000,
    anchors: [10,25,50,80,120,170,230,300,400,550,750,1000],
    desc: g => `Прокачай навык «Реакция» до ${g}`,
    names: ['Быстрый глаз','Ловкач','Реактивный','Молниеносный','Стремительный','Мастер реакции','Скоростной','Неуловимый','Вспышка','Гроза секунд','Повелитель скорости','Легенда реакции'],
    quests: ['Молниеносный ход','Секунда','Реакция','Точный момент','Быстрый шаг','Скорость света','Вспышка','Не успеть моргнуть','Мгновение','Звуковой барьер','Предел реакции','Легенда о молнии']
  },
  maps: {
    icon: ICONS.maps, weight: 0,
    anchors: [1,4],
    desc: g => `Открой ${g} карт`,
    names: ['Картограф'], quests: ['Картограф']
  },
  skins: {
    icon: ICONS.skins, weight: 0,
    anchors: [1,9],
    desc: g => `Открой ${g} скинов`,
    names: ['Модник'], quests: ['Модник']
  }
};

function goalValue(kind){
  const st = (typeof save !== 'undefined' && save && save.stats) ? save.stats : {};
  switch (kind){
    case 'score': return Math.max(best || 0, st.bestRunScore || 0, (typeof runMaxScore !== 'undefined' ? runMaxScore : 0) || 0, (typeof score !== 'undefined' ? score : 0) || 0);
    case 'food': return st.food || 0;
    case 'bonuses': return st.bonuses || 0;
    case 'games': return st.games || 0;
    case 'coins': return Math.floor((typeof save !== 'undefined' && save && save.coins) || 0);
    case 'totalCoins': return st.totalCoins || 0;
    case 'gold': return st.gold || 0;
    case 'pollen': return st.pollen || 0;
    case 'portals': return st.portals || 0;
    case 'time': return Math.max(Math.floor(((typeof runTime !== 'undefined' ? runTime : 0) || 0) / 1000), st.bestTime || 0);
    case 'totaltime': return Math.floor((st.time || 0) / 1000);
    case 'shrink': return st.shrink || 0;
    case 'debuff': return st.debuffs || 0;
    case 'combo': return st.bestCombo || 0;
    case 'clean': return st.cleanRuns || 0;
    case 'xp': return st.xp || 0;
    case 'level': return Math.floor(Math.sqrt(Math.max(0, st.xp || 0) / 100)) + 1;
    case 'upgrades': return Object.values((typeof save !== 'undefined' && save && save.upg) || {}).reduce((n, v) => n + (+v || 0), 0);
    case 'dailyStreak': return (typeof save !== 'undefined' && save && save.daily && save.daily.streak) || 0;
    case 'luck': return st.luck || 0;
    case 'reaction': return st.reaction || 0;
    case 'maps': return (((typeof save !== 'undefined' && save && save.ownedMaps) || []).length);
    case 'skins': return (((typeof save !== 'undefined' && save && save.owned && save.owned.skin) || []).length);
  }
  return 0;
}

function roundGoal(v){
  if (v <= 20) return Math.max(1, Math.round(v));
  if (v <= 100) return Math.round(v / 5) * 5;
  if (v <= 500) return Math.round(v / 10) * 10;
  if (v <= 2000) return Math.round(v / 25) * 25;
  if (v <= 10000) return Math.round(v / 50) * 50;
  if (v <= 100000) return Math.round(v / 500) * 500;
  return Math.round(v / 1000) * 1000;
}
function sampleGoals(anchors, n, cap){
  const out = [];
  for (let k = 0; k < n; k++){
    const pos = n === 1 ? 0 : k / (n - 1) * (anchors.length - 1);
    const i = Math.min(anchors.length - 2, Math.floor(pos));
    const f = pos - i;
    const a = anchors[i], b = anchors[i + 1];
    let v = f <= 0 ? a : a * Math.pow(b / a, f);
    let g = roundGoal(v);
    if (cap) g = Math.min(cap, g);
    if (out.length && g <= out[out.length - 1]) g = out[out.length - 1] + 1;
    if (cap && g > cap) g = cap;
    out.push(g);
  }
  if (cap){
    for (let i = out.length - 2; i >= 0; i--) if (out[i] >= out[i + 1]) out[i] = out[i + 1] - 1;
  }
  for (let i = 1; i < out.length; i++) if (out[i] <= out[i - 1]) out[i] = out[i - 1] + 1;
  return out;
}
function goalTierSuffix(k, baseLen){
  const t = Math.floor(k / baseLen);
  return t > 0 && ROMAN[t - 1] ? ' ' + ROMAN[t - 1] : '';
}
function goalReward(kind, goal, isQuest){
  const meta = GOAL_KINDS[kind];
  let base = Math.pow(Math.max(1, goal), 0.6) * (meta.weight || 2);
  if (isQuest) base *= 2.2;
  return Math.max(15, Math.round(base / 5) * 5);
}

// ---------- задания ----------
const LEGACY_TASKS = [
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
  {id:'portal3',title:'Путешественник',desc:'Пройди 3 портала в Космосе',goal:3,reward:85,kind:'portals'},
  {id:'survive120',title:'Стойкий',desc:'Продержись 120 секунд в одном забеге',goal:120,reward:100,kind:'time'},
  {id:'score100',title:'Сотка',desc:'Набери 100 очков за один забег',goal:100,reward:180,kind:'score'},
  {id:'food100',title:'Обжора-про',desc:'Съешь 100 кусочков еды суммарно',goal:100,reward:130,kind:'food'},
  {id:'bonus30',title:'Магнат бонусов',desc:'Подбери 30 бонусов суммарно',goal:30,reward:140,kind:'bonuses'},
  {id:'games25',title:'Ветеран',desc:'Сыграй 25 партий',goal:25,reward:110,kind:'games'},
  {id:'coins500',title:'Казначей',desc:'Накопи 500 монет на счету',goal:500,reward:150,kind:'coins'},
  {id:'gold10',title:'Золотой король',desc:'Съешь 10 золотых блюд',goal:10,reward:200,kind:'gold'},
  {id:'pollen15',title:'Главный садовник',desc:'Собери 15 пыльцы в Мятном саду',goal:15,reward:170,kind:'pollen'},
  {id:'portal10',title:'Проводник',desc:'Пройди 10 порталов в Космосе',goal:10,reward:180,kind:'portals'},
  {id:'survive300',title:'Непробиваемый',desc:'Продержись 300 секунд в одном забеге',goal:300,reward:250,kind:'time'},
  {id:'shrink5',title:'Диета',desc:'Сожмись 5 раз бонусом Сжатие',goal:5,reward:120,kind:'shrink'},
  {id:'debuff5',title:'Рисковый',desc:'Подбери 5 красных дебафов',goal:5,reward:110,kind:'debuff'},
  {id:'combo5',title:'Серия',desc:'Собери 5 еды подряд без единой смерти',goal:5,reward:130,kind:'combo'},
  {id:'portal30',title:'Мастер порталов',desc:'Пройди 30 порталов в Космосе',goal:30,reward:240,kind:'portals'},
  {id:'portal50',title:'Хранитель червоточин',desc:'Пройди 50 порталов в Космосе',goal:50,reward:320,kind:'portals'},
  {id:'time600',title:'Стойкий-2',desc:'Продержись 10 минут суммарно в игре',goal:600,reward:220,kind:'totaltime'},
  {id:'gold15',title:'Золотая жила',desc:'Съешь 15 золотых блюд',goal:15,reward:230,kind:'gold'},
  {id:'combo10',title:'Комбо-мастер',desc:'Собери серию из 10 кусочков подряд',goal:10,reward:210,kind:'combo'},
  {id:'clean1',title:'Чистюля',desc:'Доиграй забег до конца без единого дебафа',goal:1,reward:200,kind:'clean'}
];
const TASK_KINDS = ['score','food','bonuses','games','coins','totalCoins','gold','pollen','portals','time','totaltime','shrink','debuff','combo','clean','xp','level','dailyStreak','luck','reaction'];
const TASK_PER_KIND = 54;
const QUESTS = LEGACY_TASKS.slice();
const LEGACY_TASK_KEYS = new Set(LEGACY_TASKS.map(q => q.kind + ':' + q.goal));
for (const kind of TASK_KINDS){
  const meta = GOAL_KINDS[kind];
  const goals = sampleGoals(meta.anchors, TASK_PER_KIND, meta.cap);
  goals.forEach((goal, k) => {
    if (LEGACY_TASK_KEYS.has(kind + ':' + goal)) return;
    QUESTS.push({
      id: `t_${kind}_${goal}`,
      title: meta.names[k % meta.names.length] + goalTierSuffix(k, meta.names.length),
      desc: meta.desc(goal),
      goal, reward: goalReward(kind, goal, false), kind
    });
  });
}

// ---------- квесты ----------
const QUESTS_BIG = [];
const QUEST_PER_KIND = 52;
for (const kind of TASK_KINDS){
  const meta = GOAL_KINDS[kind];
  const goals = sampleGoals(meta.anchors.slice(1), QUEST_PER_KIND, meta.cap);
  goals.forEach((goal, k) => {
    const tier = 1 + Math.min(4, Math.floor(k / Math.ceil(QUEST_PER_KIND / 5)));
    QUESTS_BIG.push({
      id: `q_${kind}_${goal}`,
      title: meta.quests[k % meta.quests.length] + goalTierSuffix(k, meta.quests.length),
      desc: meta.desc(goal),
      goal, reward: goalReward(kind, goal, true), kind, tier
    });
  });
}

// ---------- достижения ----------
const ACH_KINDS = ['score','food','bonuses','games','totalCoins','gold','pollen','portals','time','totaltime','shrink','debuff','combo','clean','xp','level','upgrades','dailyStreak','luck','reaction'];
const ACH_PER_KIND = 25;
const ACH_PATTERN_A = [...Array(13).fill('common'), ...Array(6).fill('uncommon'), ...Array(4).fill('rare'), 'epic', 'legendary'];
const ACH_PATTERN_B = [...Array(12).fill('common'), ...Array(7).fill('uncommon'), ...Array(4).fill('rare'), 'epic', 'epic'];
const LEGENDARY_REWARDS = [500, 700, 900, 1100, 1300, 1600, 1900, 2300, 2800, 3500];
const ACHIEVEMENTS = [];
let achLegendaryIndex = 0;
function achTitle(meta, r, rarity){
  const N = meta.names;
  if (rarity === 'legendary') return N[11];
  if (rarity === 'epic') return N[9] + (r >= 24 ? ' V' : ' IV');
  if (rarity === 'rare') return N[7 + (r - 19) % 4] + ' III';
  if (rarity === 'uncommon') return N[4 + (r - 13) % 7] + ' II';
  return N[r % 11] + (r >= 11 ? ' II' : '');
}
ACH_KINDS.forEach((kind, idx) => {
  const meta = GOAL_KINDS[kind];
  const goals = sampleGoals(meta.anchors, ACH_PER_KIND, meta.cap);
  const pattern = idx % 2 === 0 ? ACH_PATTERN_A : ACH_PATTERN_B;
  goals.forEach((goal, r) => {
    const rarity = pattern[r];
    const reward = rarity === 'legendary' ? (LEGENDARY_REWARDS[achLegendaryIndex++] || 500) : 0;
    ACHIEVEMENTS.push({
      id: `a_${kind}_${goal}`,
      icon: meta.icon,
      title: achTitle(meta, r, rarity),
      desc: meta.desc(goal),
      kind, goal, rarity, reward
    });
  });
});
ACHIEVEMENTS.push(
  { id:'a_maps_4', icon:ICONS.maps, title:'Картограф', desc:'Открыть все карты', kind:'maps', goal:4, rarity:'rare', reward:0 },
  { id:'a_skins_5', icon:ICONS.skins, title:'Модник', desc:'Открыть 5 скинов', kind:'skins', goal:5, rarity:'rare', reward:0 }
);
const ACHIEVEMENTS_SORTED = ACHIEVEMENTS.slice().sort((a, b) =>
  (RARITIES[b.rarity].rank - RARITIES[a.rarity].rank) || (a.goal - b.goal) || a.title.localeCompare(b.title, 'ru'));

// Совместимость со старыми сохранениями: старые id достижений → ближайшие новые
const LEGACY_ACH = {
  firstFood:['food',1], food25:['food',25], score30:['score',30], bonuses10:['bonuses',10], coins250:['totalCoins',250],
  games10:['games',10], portals50:['portals',50], bestTime300:['time',300], clean1:['clean',1], gold30:['gold',30],
  combo10:['combo',10], score50:['score',50], score100:['score',100], score200:['score',200], food100:['food',100],
  bonuses50:['bonuses',50], games25:['games',25], games50:['games',50], combo20:['combo',20], combo30:['combo',30],
  portals10:['portals',10], portals100:['portals',100], pollen10:['pollen',10], bestTime600:['time',600],
  coins1000:['totalCoins',1000], gold100:['gold',100], shrink10:['shrink',10], clean10:['clean',10],
  upg10:['upgrades',10], maps4:['maps',4], skins5:['skins',5]
};
const LEGACY_ACH_ALIAS = {};
for (const [oldId, [kind, goal]] of Object.entries(LEGACY_ACH)){
  const list = ACHIEVEMENTS.filter(a => a.kind === kind).sort((a, b) => a.goal - b.goal);
  if (!list.length) continue;
  const match = list.find(a => a.goal >= goal) || list[list.length - 1];
  LEGACY_ACH_ALIAS[oldId] = match.id;
}

// Скрытые достижения: до получения показываются под «?»
const HIDDEN_ACH_RARITIES = ['rare'];
const isAchSecret = a => HIDDEN_ACH_RARITIES.includes(a.rarity) && !(typeof save !== 'undefined' && save.achievements && save.achievements[a.id]);
function localDayKey(date){
  const d = date instanceof Date ? date : new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// ---------- каталог магазина ----------
const TRAILS = [
  { id: 'none',      name: 'Без следа',    desc: 'Чистый минимализм',                    price: 0,    pv: ICONS.trailNone },
  { id: 'sparks',    name: 'Искры',        desc: 'Белые искорки за хвостом',             price: 40,   pv: ICONS.trailSparks },
  { id: 'bubbles',   name: 'Пузырьки',     desc: 'Лёгкие пузырьки всплывают',            price: 80,   pv: ICONS.trailBubbles },
  { id: 'ghost',     name: 'Призрак',      desc: 'Угасающий шлейф-эхо',                  price: 120,  pv: ICONS.trailGhost },
  { id: 'stars',     name: 'Звёзды',       desc: 'Золотые звёздочки',                    price: 160,  pv: ICONS.trailStars },
  { id: 'fire',      name: 'Огонь',        desc: 'Горящий след из углей',                price: 250,  pv: ICONS.trailFire },
  { id: 'hearts',    name: 'Сердечки',     desc: 'Алые сердечки взлетают вверх',         price: 200,  pv: '❤' },
  { id: 'snow',      name: 'Снежинки',     desc: 'Морозные кристаллики за хвостом',      price: 220,  pv: '❄' },
  { id: 'leaves',    name: 'Листопад',     desc: 'Осенние листья кружатся вниз',         price: 240,  pv: '🍃' },
  { id: 'confetti',  name: 'Конфетти',     desc: 'Разноцветные брызги праздника',        price: 280,  pv: '🎉' },
  { id: 'diamonds',  name: 'Кристаллы',    desc: 'Сверкающие алмазные искры',            price: 320,  pv: '💎' },
  { id: 'notes',     name: 'Ноты',         desc: 'Музыкальные нотки в такт движению',    price: 300,  pv: '♪' },
  { id: 'petals',    name: 'Лепестки',     desc: 'Нежные розовые лепестки',              price: 340,  pv: '🌸' },
  { id: 'clover',    name: 'Клевер',       desc: 'Зелёные листочки на удачу',            price: 360,  pv: '🍀' },
  { id: 'rainbow',   name: 'Радуга',       desc: 'Разноцветные сияющие точки',           price: 420,  pv: '🌈' },
  { id: 'embers',    name: 'Угольки',      desc: 'Тлеющие оранжевые искры',              price: 380,  pv: '🔥' },
  { id: 'sparkles',  name: 'Звёздная пыль',desc: 'Мерцающие пылинки',                    price: 400,  pv: '✨' },
  { id: 'neon',      name: 'Неон',         desc: 'Яркие бирюзовые огоньки',              price: 450,  pv: '💠' },
  { id: 'wave',      name: 'Волна',        desc: 'Синие пузырьки всплывают',             price: 300,  pv: '💧' },
  { id: 'love',      name: 'Розовый шлейф',desc: 'Розовые сердечки',                     price: 460,  pv: '💗' },
  { id: 'lightning', name: 'Молнии',       desc: 'Колючие электрические разряды',        price: 520,  pv: '⚡' },
  { id: 'moon',      name: 'Лунный след',  desc: 'Полумесяцы и звёзды',                  price: 500,  pv: '🌙' },
  { id: 'honeycomb', name: 'Соты',         desc: 'Золотые шестиугольники',               price: 550,  pv: '⬡' },
  { id: 'pixels',    name: 'Пиксели',      desc: 'Ретро-крестики',                       price: 480,  pv: '➕' },
  { id: 'shards',    name: 'Осколки',      desc: 'Острые треугольники',                  price: 560,  pv: '🔺' },
  { id: 'clouds',    name: 'Облачка',      desc: 'Мягкие белые облачка',                 price: 580,  pv: '☁' },
  { id: 'bluefire',  name: 'Синее пламя',  desc: 'Холодное синее пламя',                 price: 620,  pv: '💙' },
  { id: 'toxic',     name: 'Токсин',       desc: 'Едкие зелёные пузыри',                 price: 640,  pv: '☢' },
  { id: 'magic',     name: 'Магия',        desc: 'Фиолетовые искры',                     price: 680,  pv: '🔮' },
  { id: 'golddust',  name: 'Золотая пыль', desc: 'Роскошная золотая взвесь',             price: 750,  pv: '🌟' },
  { id: 'sakura',    name: 'Сакура',       desc: 'Вихрь розовых лепестков',              price: 800,  pv: '🌸' },
  { id: 'frost',     name: 'Иней',         desc: 'Ледяные кристаллы',                    price: 850,  pv: '❄' },
  { id: 'void',      name: 'Пустота',      desc: 'Тёмные сгустки с фиолетовым свечением',price: 900,  pv: '🕳' },
  { id: 'coral',     name: 'Коралл',       desc: 'Тёплые коралловые точки',              price: 950,  pv: '🐚' },
  { id: 'aurora',    name: 'Сияние',       desc: 'Северное сияние',                      price: 1100, pv: '🌌' },
  { id: 'chrono',    name: 'Хроно',        desc: 'Часовые песчинки',                     price: 1200, pv: '⏳' },
  { id: 'phoenix',   name: 'Феникс',       desc: 'Огненные перья',                       price: 1400, pv: '🦅' },
  { id: 'dragon',    name: 'Дракон',       desc: 'Чешуйки дракона',                      price: 1600, pv: '🐉' },
  { id: 'galaxy',    name: 'Галактика',    desc: 'Звёздный вихрь',                       price: 1900, pv: '🌠' },
  { id: 'royal',     name: 'Королевский',  desc: 'Золото и рубины',                      price: 2400, pv: '👑' }
];
const SKINS = [
  { id: 'mono',     name: 'Классика',    desc: 'Белый → чёрный',                price: 0,    head: [255,255,255], tail: [0,0,0] },
  { id: 'gold',     name: 'Золото',      desc: 'Тёплый золотой',                price: 100,  head: [255,232,160], tail: [60,28,0] },
  { id: 'neon',     name: 'Неон',        desc: 'Бирюза → фиолет',               price: 150,  head: [120,255,240], tail: [70,20,170] },
  { id: 'ember',    name: 'Уголь',       desc: 'Янтарь → бордо',                price: 200,  head: [255,190,110], tail: [90,0,25] },
  { id: 'ice',      name: 'Лёд',         desc: 'Голубой → тёмно-синий',         price: 220,  head: [210,240,255], tail: [10,30,90] },
  { id: 'bigeye',   name: 'Большие глаза',desc: 'Крупные глаза и брови',        price: 180,  head: [255,255,255], tail: [40,40,48], eye: 1.65, brow: true },
  { id: 'stripes',  name: 'Полосатая',   desc: 'Чёрно-белые полосы по телу',    price: 160,  head: [255,255,255], tail: [0,0,0], stripes: true },
  { id: 'ghost',    name: 'Призрак',     desc: 'Полупрозрачное тело',           price: 200,  head: [200,235,255], tail: [40,80,160], ghost: 0.55 },
  { id: 'tiger',    name: 'Тигр',        desc: 'Оранжево-чёрные полосы',        price: 240,  head: [255,170,60], tail: [30,15,0], stripes: true, stripeColor: [20,12,0] },
  { id: 'sunset',   name: 'Закат',       desc: 'Оранжевый → пурпурный',         price: 120,  head: [255,170,90], tail: [120,20,90] },
  { id: 'ocean',    name: 'Океан',       desc: 'Лазурь → глубокая синь',        price: 140,  head: [140,230,255], tail: [5,40,110] },
  { id: 'mint',     name: 'Мята',        desc: 'Светлая мята → изумруд',        price: 140,  head: [200,255,225], tail: [10,110,80] },
  { id: 'rose',     name: 'Роза',        desc: 'Пудровый → бордовый',           price: 150,  head: [255,200,215], tail: [130,15,55] },
  { id: 'lemon',    name: 'Лимон',       desc: 'Яркий жёлтый → лайм',           price: 150,  head: [255,250,150], tail: [60,140,20] },
  { id: 'cherry',   name: 'Вишня',       desc: 'Алый → тёмный шоколад',         price: 160,  head: [255,90,100], tail: [60,10,15] },
  { id: 'sky',      name: 'Небо',        desc: 'Голубой → белый',               price: 160,  head: [120,190,255], tail: [240,250,255] },
  { id: 'violet',   name: 'Фиалка',      desc: 'Сиреневый → индиго',            price: 170,  head: [215,180,255], tail: [50,20,120] },
  { id: 'coffee',   name: 'Латте',       desc: 'Кремовый → кофе',               price: 170,  head: [245,225,195], tail: [80,45,20] },
  { id: 'lime',     name: 'Лайм',        desc: 'Кислотный → тёмно-зелёный',     price: 180,  head: [220,255,120], tail: [25,80,10] },
  { id: 'coral',    name: 'Коралл',      desc: 'Персиковый → коралловый',       price: 180,  head: [255,215,185], tail: [200,60,70] },
  { id: 'midnight', name: 'Полночь',     desc: 'Тёмно-синий → чёрный',          price: 190,  head: [90,120,220], tail: [5,5,25] },
  { id: 'peach',    name: 'Персик',      desc: 'Нежный персик → абрикос',       price: 190,  head: [255,230,210], tail: [230,110,60] },
  { id: 'storm',    name: 'Гроза',       desc: 'Стальной → грозовой',           price: 200,  head: [190,205,225], tail: [35,45,70] },
  { id: 'tox',      name: 'Токсин',      desc: 'Ядовито-зелёный → чёрный',      price: 210,  head: [180,255,60], tail: [10,35,5] },
  { id: 'lava',     name: 'Лава',        desc: 'Раскалённый → чёрный уголь',    price: 220,  head: [255,240,150], tail: [120,15,0] },
  { id: 'sapphire', name: 'Сапфир',      desc: 'Бриллиантовый синий',           price: 220,  head: [170,220,255], tail: [10,30,130] },
  { id: 'ruby',     name: 'Рубин',       desc: 'Алый камень',                   price: 220,  head: [255,160,170], tail: [110,0,25] },
  { id: 'emerald',  name: 'Изумруд',     desc: 'Зелёный камень',                price: 220,  head: [160,255,200], tail: [0,80,45] },
  { id: 'amethyst', name: 'Аметист',     desc: 'Фиолетовый камень',             price: 220,  head: [225,190,255], tail: [75,15,120] },
  { id: 'bronze',   name: 'Бронза',      desc: 'Тёплый металл',                 price: 240,  head: [255,200,140], tail: [95,50,15] },
  { id: 'silver',   name: 'Серебро',     desc: 'Холодный металл',               price: 240,  head: [245,250,255], tail: [70,80,95] },
  { id: 'snow',     name: 'Снежная',     desc: 'Белоснежная с голубым',         price: 200,  head: [255,255,255], tail: [160,215,255] },
  { id: 'frost',    name: 'Мороз',       desc: 'Ледяной голубой, полупрозрачный',price: 230, head: [220,250,255], tail: [40,110,190], ghost: 0.75 },
  { id: 'zebra',    name: 'Зебра',       desc: 'Белые полосы на чёрном',        price: 210,  head: [250,250,250], tail: [30,30,35], stripes: true, stripeColor: [255,255,255] },
  { id: 'panda',    name: 'Панда',       desc: 'Чёрно-белый окрас',             price: 220,  head: [250,250,250], tail: [20,20,25], stripes: true, stripeColor: [25,25,30] },
  { id: 'bee',      name: 'Пчела',       desc: 'Жёлто-чёрные полосы',           price: 230,  head: [255,215,60], tail: [40,25,0], stripes: true, stripeColor: [20,15,0] },
  { id: 'wasp',     name: 'Оса',         desc: 'Оранжево-чёрные полосы',        price: 230,  head: [255,140,40], tail: [35,15,0], stripes: true, stripeColor: [15,8,0] },
  { id: 'candy',    name: 'Карамель',    desc: 'Розово-белые полосы',           price: 240,  head: [255,170,200], tail: [200,40,100], stripes: true, stripeColor: [255,240,245] },
  { id: 'shadow',   name: 'Тень',        desc: 'Тёмный полупрозрачный силуэт',  price: 950,  head: [70,75,95], tail: [5,5,10], ghost: 0.85 },
  { id: 'platinum',  name: 'Платина',    desc: 'Белый металл с блеском',        price: 900,  head: [255,255,255], tail: [120,140,160] },
  { id: 'owl',       name: 'Совёнок',    desc: 'Огромные глаза и брови',        price: 700,  head: [250,235,210], tail: [90,60,35], eye: 1.9, brow: true },
  { id: 'cat',       name: 'Котик',      desc: 'Большие глаза и полоски',       price: 1100, head: [255,190,120], tail: [60,30,10], eye: 1.7, brow: true, stripes: true, stripeColor: [40,20,5] },
  { id: 'fox',       name: 'Лис',        desc: 'Рыжий с тёмными полосами',      price: 650,  head: [255,150,70], tail: [80,25,5], eye: 1.4, stripes: true, stripeColor: [60,20,0] },
  { id: 'spirit',    name: 'Дух',        desc: 'Призрачный изумруд',            price: 1200, head: [200,255,230], tail: [20,90,70], ghost: 0.45 },
  { id: 'dragon',    name: 'Дракон',     desc: 'Изумрудная чешуя',              price: 1400, head: [140,255,160], tail: [0,70,50], stripes: true, stripeColor: [0,40,30] },
  { id: 'disco',     name: 'Диско',      desc: 'Яркие большие глаза и брови',   price: 1600, head: [255,120,220], tail: [60,140,255], eye: 1.5, brow: true },
  { id: 'cosmos',    name: 'Космос',     desc: 'Тёмный с фиолетовым отливом',   price: 1800, head: [180,140,255], tail: [10,5,40], ghost: 0.85 },
  { id: 'phantom',   name: 'Фантом',     desc: 'Почти невидимый',               price: 2200, head: [220,240,255], tail: [60,90,200], ghost: 0.28 }
];
const SIZES = [
  { id: 's1',  name: 'Обычная голова',      desc: 'Захват только в своей клетке',                          price: 0,    mult: 1 },
  { id: 's13', name: 'Крупная голова',      desc: 'Захват с 4 соседних клеток (и дебафов рядом тоже)',     price: 100,  mult: 1.3 },
  { id: 's16', name: 'Большая голова',      desc: 'Захват со всех 8 соседних клеток (включая дебафы)',     price: 200,  mult: 1.6 },
  { id: 's2',  name: 'Огромная голова',     desc: 'Захват предметов в радиусе 2 клеток (включая дебафы)',  price: 350,  mult: 2 },
  { id: 's23', name: 'Гигантская голова',   desc: 'Захват по ромбу радиуса 3 клетки (включая дебафы)',     price: 700,  mult: 2.3 },
  { id: 's26', name: 'Колоссальная голова', desc: 'Захват по квадрату 5×5 клеток (включая дебафы)',        price: 1200, mult: 2.6 }
];
const CATS = { trail: TRAILS, skin: SKINS, size: SIZES };
const UPGS = [
  { id: 'dur',       name: 'Долгие бонусы',     desc: '+25% к времени действия бонусов за уровень',                 prices: [120, 240, 400], pv: ICONS.time },
  { id: 'life',      name: 'Живучие очки',      desc: 'Еда живёт на 1 сек дольше за уровень',                      prices: [100, 200, 320], pv: ICONS.life },
  { id: 'coin',      name: 'Больше монет',      desc: 'Монеты за очки ×1.5, затем ×2',                              prices: [240, 500],      pv: ICONS.coin },
  { id: 'start',     name: 'Щит на старте',     desc: 'Неуязвимость в начале забега: 3, затем 6 сек',              prices: [300, 600],      pv: ICONS.shield },
  { id: 'bonus',     name: 'Частые бонусы',     desc: 'Бонус каждые 8, затем каждые 6 очков',                       prices: [300, 600],      pv: ICONS.bonus },
  { id: 'magnet',    name: 'Магнит',            desc: 'Еда притягивается к голове с 6 клеток, затем с 9',           prices: [360, 640],      pv: ICONS.magnet },
  { id: 'gold',      name: 'Золотая жила',      desc: 'Золотая еда даёт 3 очка вместо 2; шанс 9%, затем 12% вместо 6%', prices: [400, 720],  pv: ICONS.gold },
  { id: 'pollen',    name: 'Пчеловод',          desc: 'Пыльца в Мятном саду даёт 3, затем 4 монеты вместо 2',       prices: [320, 560],      pv: ICONS.pollen },
  { id: 'portal',    name: 'Червоточина',       desc: 'Порталы в Космосе не тратят ход и дают +2, затем +3 монеты', prices: [440, 760],      pv: ICONS.portal },
  { id: 'lava',      name: 'Термостойкость',    desc: 'Магма в Лавовой пещере не убивает, а отбрасывает и даёт щит', prices: [480, 800],     pv: ICONS.lava },
  { id: 'shrink',    name: 'Сжатие+',           desc: 'Сжатие снимает 6, затем 8 сегментов вместо 4',               prices: [340, 600],      pv: ICONS.shrink },
  { id: 'speed',     name: 'Разгон',            desc: 'Стартовая скорость 140 мс, затем 120 мс вместо 160',         prices: [380, 680],      pv: ICONS.speed },
  { id: 'comboTime', name: 'Долгая серия',      desc: 'Окно комбо длится на 0,7 сек дольше за уровень',            prices: [180, 360, 620], pv: ICONS.combo },
  { id: 'fever',     name: 'Жар лихорадки',     desc: 'Лихорадка длится на 1,5 сек дольше за уровень',             prices: [320, 600, 980], pv: ICONS.fever },
  { id: 'feverAt',   name: 'Быстрая лихорадка', desc: 'Лихорадка начинается с 8, затем с 6 кусочков подряд',       prices: [420, 780],      pv: ICONS.combo },
  { id: 'magnetPow', name: 'Сила магнита',      desc: 'Еда притягивается быстрее на 0,6 клетки/сек за уровень',    prices: [260, 480, 820], pv: ICONS.magnet },
  { id: 'goldCoin',  name: 'Блеск золота',      desc: '+1 монета за каждое золотое блюдо за уровень',              prices: [280, 520, 900], pv: ICONS.gold },
  { id: 'shieldTime',name: 'Крепкий щит',       desc: 'Бонус «Неуязвимость» дольше на 1,2 сек за уровень',         prices: [300, 560, 940], pv: ICONS.shield },
  { id: 'slowPower', name: 'Густое замедление', desc: 'Бонус «Замедление» сильнее ещё на 10% за уровень',          prices: [280, 520, 880], pv: ICONS.slow },
  { id: 'debuffDelay',name:'Тихие углы',        desc: 'Дебафы появляются на 4 сек реже за уровень',                prices: [240, 460, 800], pv: ICONS.debuff },
  { id: 'walls',     name: 'Тонкие стены',      desc: 'Стены появляются на 1 реже за уровень (вплоть до исчезновения)', prices: [500, 950],  pv: ICONS.wall },
  { id: 'food',      name: 'Изобилие',          desc: 'На поле на 1 еду больше за уровень',                        prices: [600, 1100],     pv: ICONS.food },
  { id: 'pollenTime',name: 'Долгая пыльца',     desc: 'Пыльца в Мятном саду живёт на 2 сек дольше за уровень',     prices: [260, 480],      pv: ICONS.pollen },
  { id: 'lavaCalm',  name: 'Хладнокровие',      desc: 'Лавовые капли падают на 1,5 сек реже за уровень',           prices: [340, 620, 980], pv: ICONS.lava },
  { id: 'portalCd',  name: 'Быстрый портал',    desc: 'Перезарядка портала короче на 2 хода за уровень',           prices: [360, 680],      pv: ICONS.portal },
  { id: 'survival',  name: 'Щедрый дозор',      desc: '+4 монеты к награде за каждые 30 сек выживания за уровень', prices: [220, 420, 760], pv: ICONS.time },
  { id: 'foodFast',  name: 'Частый урожай',     desc: 'Еда появляется быстрее на 0,25 сек за уровень',             prices: [300, 560, 960], pv: ICONS.sprout }
];

// ---------- сохранение ----------
const SHOP_TAB_IDS = ['trail', 'skin', 'size', 'upg'];
const MAP_IDS = MAPS.map(m => m.id);
const THEME_IDS = THEMES.map(t => t.id);
const SAVE_FIELDS = ['coins', 'owned', 'eq', 'upg', 'stats', 'nickname', 'map', 'ownedMaps', 'quests', 'achievements', 'ui', 'bestByMap', 'mapStats', 'daily', 'tasksDay'];
