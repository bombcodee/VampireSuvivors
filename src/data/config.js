/**
 * 게임 설정 파일 (Config)
 * - 모든 게임 수치를 한 곳에서 관리한다
 * - 밸런스 조정 시 이 파일만 수정하면 된다
 * - 코드에 직접 숫자를 쓰지 않고(매직넘버 금지) 여기서 가져다 쓴다
 */

// ===== 캔버스/화면 설정 =====
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

// ===== 플레이어 설정 =====
export const PLAYER = {
    SPEED: 200,             // 이동 속도 (px/초)
    MAX_HP: 100,            // 최대 체력
    RADIUS: 16,             // 충돌 반경 (px)
    COLOR: '#4fc3f7',       // 플레이어 색상 (하늘색)
    INVINCIBLE_TIME: 1.0,   // 피격 후 무적 시간 (초)
    PICKUP_RANGE: 60,       // 보석 자동 흡수 범위 (px)
};

// ===== 캐릭터 설정 =====
export const CHARACTERS = {
    ELYSSA: {
        NAME: '엘리사',
        DESCRIPTION: '경험치 +10%',
        SUBTITLE: '금지된 지식으로 뱀파이어를 사냥하는 마법사',
        COLOR: '#ce93d8',       // 보라색 (폴백용)
        BONUS: { stat: 'expMultiplier', value: 0.1 },
        START_WEAPON: 'MAGIC_WAND',
        PORTRAIT: 'assets/characters/elyssa_portrait.png',  // 선택 화면 일러스트
        GAME_SPRITE: 'assets/characters/elyssa_game.png',   // 인게임 스프라이트
    },
    RAVEN: {
        NAME: '레이븐',
        DESCRIPTION: '공격력 +10%',
        SUBTITLE: '피와 어둠의 힘으로 적을 압도하는 뱀파이어',
        COLOR: '#ef5350',       // 빨간색 (폴백용)
        BONUS: { stat: 'damageMultiplier', value: 0.1 },
        START_WEAPON: 'MAGIC_WAND',
        PORTRAIT: 'assets/characters/raven_portrait.png',   // 선택 화면 일러스트
        GAME_SPRITE: 'assets/characters/raven_game.png',    // 인게임 스프라이트
    },
};

// ===== 스프라이트 렌더 설정 =====
export const SPRITE = {
    PLAYER_HEIGHT_MUL: 5.2,     // 플레이어 스프라이트 높이 = radius × 이 값 (키움: 4.2→5.2)
    PLAYER_FOOT_MUL: 0.5,       // 발 위치 = 중심 y + radius × 이 값 (아래로)
    ENEMY_FOOT_MUL: 0.5,
    BOB_AMPLITUDE: 1.2,         // 걷기 들썩임 높이(px) — 둥둥 느낌 완화 (2.5→1.2)
    BOB_SPEED: 9,               // 들썩임 속도 (11→9)

    // 적 종류별 스프라이트 (종횡비가 달라서 높이 배수를 개별 지정)
    // 없는 종류(SKELETON/BOSS 등)는 기존 원으로 폴백
    ENEMY: {
        BAT:      { src: 'assets/enemies/bat.png',      heightMul: 2.4 },  // 날개가 넓어 작게
        ZOMBIE:   { src: 'assets/enemies/zombie.png',   heightMul: 4.0 },
        SKELETON: { src: 'assets/enemies/skeleton.png', heightMul: 4.2 },  // 검 든 전사, 좀 큼
        BOSS:     { src: 'assets/enemies/boss.png',     heightMul: 4.0 },  // 데스나이트 (radius40 → ~160px)
        DRACULA:  { src: 'assets/enemies/dracula.png',  heightMul: 4.2 },  // 최종보스 (radius50 → ~210px)
    },
};

// ===== 보스 오러(연기) 설정 =====
// 보스/드라큘라 발밑에서 "진짜 연기처럼" 피어오르는 가산(lighter) 오러.
// 2겹 구조: ① 몸 중심의 밝은 3단 코어(흰빛, 플리커) + ② 세로 타원 아지랑이 위습 입자.
// 수치는 대부분 스프라이트 높이(spriteH) 기준 비율. (Enemy._updateAndRenderAura 사용)
export const AURA = {
    // 보스(데스나이트) — 적색 오러 "살짝" (코어 약하게, 위습 적게)
    BOSS: {
        color: '225, 70, 60',   // 외곽 적색
        rate: 20,               // 초당 생성 입자 수
        life: 1.3,              // 입자 수명(초, 개별 ±랜덤)
        rise: 0.8,              // 상승 높이 = spriteH × 이 값 (상단 짧게)
        spread: 0.6,            // 발밑 좌우 시작 퍼짐 (× spriteH, 넓게)
        size: 0.24,             // 입자 기본 크기 (× spriteH)
        alpha: 0.32,            // 위습 최대 투명도 (살짝)
        drift: 24,              // 수평 표류 속도 범위(px/s)
        stretch: 1.7,           // 입자 세로 늘임(아지랑이 가닥)
        coreColor: '255, 120, 95',  // 코어 중간색 (밝은 주홍)
        coreTip: '255, 215, 190',   // 코어 중심 흰빛
        coreAlpha: 0.22,        // 코어 강도 (살짝)
        coreW: 0.3,             // 코어 가로반경 (× spriteH)
        coreH: 0.44,            // 코어 세로반경 (× spriteH)
    },
    // 드라큘라(최종보스) — 보라색, 화려하고 공포스럽게
    DRACULA: {
        color: '175, 60, 225',  // 외곽 보라 (조금 더 밝게)
        rate: 26,               // 연기는 거들기만 (대칭 캡슐 방지 → 낮춤)
        life: 1.75,
        rise: 0.855,            // 상단 짧게 (머리 위로 안 뻗음)
        spread: 0.855,          // 넓게 (아지랑이)
        size: 0.261,
        alpha: 0.32,            // 연기 옅게 (림라이트가 주역)
        drift: 41.4,            // 옆으로 번지는 가닥 (아지랑이)
        stretch: 2.1,           // 세로 타원 아지랑이(길쭉)
        coreColor: '205, 165, 242', // 코어 중간색 — 채도 낮춘 라벤더
        coreTip: '255, 225, 255',   // 코어 중심 흰빛
        coreTipMul: 0.7,        // 흰빛(중심)만 줄이는 전용 배율
        coreAlpha: 0.16,        // 발밑 바닥 기운만 살짝 (대칭 후광 방지)
        coreW: 0.297,           // 코어 가로반경
        coreH: 0.42,            // 코어 세로반경 (낮게 — 바닥 위주)

        // ===== 림라이트(백라이트 후광) — 실루엣 윤곽을 빛나게 =====
        rimColor: '158, 50, 235',   // 림 보라
        rimAlpha: 0.55,         // 바깥 소프트 글로우 강도
        rimBlur: 15,            // 바깥 글로우 블러(px)
        rimGrow: 0.12,          // 실루엣 확대 비율(윤곽 밖 번짐)
        rimInnerAlpha: 0.5,     // 안쪽 또렷한 림 강도
        rimInnerBlur: 5,        // 안쪽 림 블러(px)
    },
};

// ===== 맵 소품(장식) 설정 =====
// 무한 월드에 결정론적 스캐터로 배치 (셀 해시). 순수 장식(충돌 없음).
export const DECOR = {
    CELL_SIZE: 260,         // 소품 배치 격자 크기 (작을수록 촘촘)
    DENSITY: 0.42,          // 셀당 소품이 있을 확률 (0~1)
    JITTER: 0.16,           // 셀 중앙 기준 흔들림 비율 (작을수록 중앙 고정 → 소품끼리 안 붙음)
    PROPS: [
        // size = 월드 기준 높이(px). ground=true면 바닥 데칼(평평, 그림자 없음)
        // ※ 펜타그램은 장식에서 제외 → RITUAL(소환 제단) 시스템으로 분리됨
        { src: 'assets/props/torch.png',     size: 90, weight: 3, ground: false },
        { src: 'assets/props/statue.png',    size: 84, weight: 2, ground: false },
        { src: 'assets/props/grave.png',     size: 60, weight: 3, ground: false },
    ],
};

// ===== 소환 제단(펜타그램) 설정 =====
// 맵에 항상 1개만 존재. 1.5초 채널링 → 체력 제물 → 색깔별 랜덤 효과 발동 → 증발 후 재생성.
// 완전 독립 시스템(이동·충돌·스폰 로직 안 건드림). 모든 수치는 여기서 조정.
export const RITUAL = {
    SRC: 'assets/props/pentagram.png',  // 펜타그램 이미지 (기존 소품 재활용)
    TILE_SIZE: 150,             // 바닥에 그릴 크기(px)
    SPAWN_MIN_DIST: 350,        // 플레이어로부터 최소 생성 거리(px)
    SPAWN_MAX_DIST: 650,        // 최대 생성 거리(px) — 적당히 돌아다녀야 만남
    TRIGGER_RADIUS: 70,         // 이 반경 안에 있으면 채널링 진행(px)
    CHANNEL_TIME: 1.5,          // 채널링(마법진 완성) 시간(초)
    REVEAL_LEAD: 0.5,           // 완성 몇 초 전에 색(결과) 공개
    HP_COST_RATIO: 0.05,        // 체력 제물 비율 (최대 체력 대비, 5%)
    VANISH_TIME: 0.8,           // 발동 후 공중으로 증발하는 연출 시간(초)

    // 색깔별 결과 (weight = 등장 가중치). color는 "r, g, b" 문자열(글로우/게이지용)
    IDLE_COLOR: '150, 40, 60',  // 공개 전 기본 붉은 마법진 색
    OUTCOMES: [
        { key: 'SUPPLY', weight: 40, color: '255, 215, 0'  },  // 🟡 노랑 — 보급(상자)
        { key: 'BUFF',   weight: 40, color: '90, 160, 255' },  // 🔵 청 — 순간 강버프
        { key: 'HORDE',  weight: 20, color: '255, 45, 45'  },  // 🔴 적 — 적 떼 소환
    ],

    // 🟡 SUPPLY: 보급 상자
    SUPPLY_OFFSET_Y: -10,       // 상자 생성 y 오프셋

    // 🔵 BUFF: 순간 강버프 (5초, 꽤 강력)
    BUFF_DURATION: 5.0,         // 지속 시간(초)
    BUFF_DAMAGE_MUL: 2.0,       // 공격력 ×2
    BUFF_SPEED_MUL: 1.5,        // 이동 속도 ×1.5

    // 🔴 HORDE: 적 떼 즉시 소환
    HORDE_COUNT: 12,            // 소환 마리 수
    HORDE_TYPE: 'ZOMBIE',       // 소환할 적 종류
    HORDE_RADIUS: 130,          // 플레이어(제단) 주변 소환 반경(px)
};

// ===== 적(Enemy) 설정 =====
export const ENEMY = {
    // 기본 적 (박쥐)
    BAT: {
        HP: 10,
        SPEED: 85,
        DAMAGE: 5,
        RADIUS: 12,
        COLOR: '#ef5350',       // 빨간색
        EXP_VALUE: 1,           // 드롭 경험치
    },
    // 중간 적 (좀비)
    ZOMBIE: {
        HP: 25,
        SPEED: 50,
        DAMAGE: 10,
        RADIUS: 16,
        COLOR: '#ab47bc',       // 보라색
        EXP_VALUE: 3,
    },
    // 강한 적 (스켈레톤)
    SKELETON: {
        HP: 50,
        SPEED: 60,
        DAMAGE: 15,
        RADIUS: 18,
        COLOR: '#ffee58',       // 노란색
        EXP_VALUE: 5,
    },
    // 보스
    BOSS: {
        HP: 1500,
        SPEED: 72,              // 이동속도 상향 (40→72, 스켈레톤보다 빠르게 → 위협적)
        DAMAGE: 30,
        RADIUS: 40,
        COLOR: '#ff1744',       // 진한 빨강
        EXP_VALUE: 50,
        KNOCKBACK_MUL: 0.22,    // 넉백 저항 (일반 적 1.0 → 보스는 거의 안 밀림)
    },
    // 최종 보스 (드라큘라) — 20분에 등장, 처치해야 승리
    DRACULA: {
        HP: 6000,               // 일반 보스(1500)의 4배
        SPEED: 88,              // 이동속도 상향 (45→88, 보스보다 빠른 최종보스 압박감)
        DAMAGE: 50,             // 보스(30)의 1.7배
        RADIUS: 50,             // 보스(40)보다 큼
        COLOR: '#4a0080',       // 어두운 보라색 (드라큘라 느낌)
        EXP_VALUE: 200,
        KNOCKBACK_MUL: 0.12,    // 최종보스 → 넉백 거의 무시 (압박감)
    },
};

// ===== 적 스폰 설정 =====
export const SPAWNER = {
    SPAWN_DISTANCE: 500,        // 플레이어로부터 스폰 거리 (px)
    INITIAL_INTERVAL: 1.5,      // 초기 스폰 간격 (초)
    MIN_INTERVAL: 0.3,          // 최소 스폰 간격 (초)
    MAX_ENEMIES: 200,           // 최대 동시 적 수
    DESPAWN_DISTANCE: 800,      // 이 거리 이상 멀어지면 디스폰 (px)
    // 시간대별 스폰 설정 (초 단위) — 20분(1200초) 전체 커버
    // 난이도 곡선: 초반 완만 → 중반 가속 → 후반 극한 → 드라큘라 직전 최고조
    WAVES: [
        // === 초반: 입문 (0~2분) ===
        { time: 0, types: ['BAT'], spawnCount: 1, interval: 1.5 },   // 0:00 입문
        { time: 30, types: ['BAT'], spawnCount: 2, interval: 1.2 },   // 0:30 적응
        // === 초중반: 긴장감 시작 (2~4분) ===
        { time: 60, types: ['BAT', 'ZOMBIE'], spawnCount: 2, interval: 1.0 },   // 1:00 좀비 등장
        { time: 120, types: ['BAT', 'ZOMBIE'], spawnCount: 3, interval: 0.8 },   // 2:00 압박 증가
        // === 중반: 본격 전투 (4~8분) ===
        { time: 180, types: ['ZOMBIE', 'SKELETON'], spawnCount: 3, interval: 0.7 },   // 3:00 스켈레톤 등장
        { time: 240, types: ['ZOMBIE', 'SKELETON'], spawnCount: 4, interval: 0.6 },   // 4:00 첫 보스 구간
        { time: 300, types: ['SKELETON'], spawnCount: 4, interval: 0.55 },  // 5:00 강적 중심
        { time: 360, types: ['SKELETON', 'ZOMBIE'], spawnCount: 5, interval: 0.5 },   // 6:00 밀도 상승
        // === 후반: 고밀도 (8~14분) ===
        { time: 450, types: ['SKELETON'], spawnCount: 5, interval: 0.45 },  // 7:30 후반 진입
        { time: 540, types: ['SKELETON'], spawnCount: 6, interval: 0.4 },   // 9:00 고밀도
        { time: 630, types: ['SKELETON'], spawnCount: 7, interval: 0.35 },  // 10:30 극한 시작
        { time: 720, types: ['SKELETON'], spawnCount: 8, interval: 0.3 },   // 12:00 생존 테스트
        // === 극한: 최고조 (14~20분) ===
        { time: 840, types: ['SKELETON'], spawnCount: 9, interval: 0.25 },  // 14:00 극한
        { time: 960, types: ['SKELETON'], spawnCount: 10, interval: 0.22 },  // 16:00 최고조
        { time: 1080, types: ['SKELETON'], spawnCount: 12, interval: 0.2 },   // 18:00 드라큘라 직전
    ],
    BOSS_SPAWN_TIME: 240,       // 보스 첫 등장 시간 (4분 = 240초)
    BOSS_RESPAWN_INTERVAL: 90,  // 보스 재등장 간격 (1.5분 = 90초)
    DRACULA_WARNING_TIME: 1170, // 드라큘라 경고 시점 (19분 30초)
    DRACULA_SPAWN_TIME: 1200,   // 드라큘라 등장 시점 (20분 = GAME_DURATION)
    DRACULA_WARN_INTERVAL: 5,   // 드라큘라 경고음 반복 간격 (초)
    // 시간 경과에 따른 적 스탯 스케일링 (4분 이후 적용)
    SCALING_START_TIME: 240,    // 스케일링 시작 시간 (초)
    SCALING_HP_PER_MIN: 0.15,   // 분당 HP 증가율 (15%)
    SCALING_DMG_PER_MIN: 0.10,  // 분당 데미지 증가율 (10%)
    SCALING_SPD_PER_MIN: 0.12,  // 분당 이동속도 증가율 (12%)
};

// ===== 무기 설정 =====
export const WEAPONS = {
    // 매직 완드: 가장 가까운 적에게 투사체 발사
    MAGIC_WAND: {
        NAME: 'Magic Wand',
        DESCRIPTION: '가장 가까운 적에게 투사체를 발사한다',
        COLOR: '#ffab40',       // 주황색 투사체
        SPREAD_ANGLE: 0.15,     // 투사체 분산 각도 (라디안)
        LEVELS: [
            { damage: 10, cooldown: 1.0, speed: 350, count: 1, size: 6 },
            { damage: 15, cooldown: 0.9, speed: 370, count: 1, size: 7 },
            { damage: 15, cooldown: 0.85, speed: 390, count: 2, size: 7 },
            { damage: 20, cooldown: 0.75, speed: 410, count: 2, size: 8 },
            { damage: 25, cooldown: 0.65, speed: 430, count: 3, size: 9 },
        ],
        MAX_LEVEL: 5,
    },
    // 갈릭(마늘): 플레이어 주변 범위 피해
    GARLIC: {
        NAME: 'Garlic',
        DESCRIPTION: '주변의 적에게 지속적으로 피해를 준다',
        COLOR: 'rgba(200, 230, 201, 0.3)',  // 연두색 반투명
        LEVELS: [
            { damage: 5, cooldown: 1.0, radius: 80, knockback: 10 },
            { damage: 7, cooldown: 0.9, radius: 90, knockback: 15 },
            { damage: 9, cooldown: 0.8, radius: 100, knockback: 20 },
            { damage: 12, cooldown: 0.7, radius: 115, knockback: 25 },
            { damage: 15, cooldown: 0.6, radius: 130, knockback: 30 },
        ],
        MAX_LEVEL: 5,
    },
    // 성수: 바닥에 설치되는 장판 데미지
    HOLY_WATER: {
        NAME: 'Holy Water',
        DESCRIPTION: '바닥에 성수 웅덩이를 만들어 적에게 지속 피해를 준다',
        COLOR: 'rgba(100, 181, 246, 0.4)',  // 파란색 반투명
        LEVELS: [
            { damage: 8, cooldown: 3.0, radius: 50, duration: 2.5, tickRate: 0.5 },
            { damage: 10, cooldown: 2.8, radius: 55, duration: 3.0, tickRate: 0.45 },
            { damage: 12, cooldown: 2.5, radius: 60, duration: 3.5, tickRate: 0.4 },
            { damage: 15, cooldown: 2.2, radius: 70, duration: 4.0, tickRate: 0.35 },
            { damage: 20, cooldown: 2.0, radius: 80, duration: 4.5, tickRate: 0.3 },
        ],
        MAX_LEVEL: 5,
    },
    // 킹 바이블: 플레이어 주변을 회전하는 투사체
    KING_BIBLE: {
        NAME: 'King Bible',
        DESCRIPTION: '플레이어 주변을 회전하며 적을 공격한다',
        COLOR: '#ce93d8',          // 보라색
        HIT_COOLDOWN: 0.3,         // 같은 적 중복 히트 방지 시간
        COLLISION_RADIUS: 10,      // 책 충돌 반지름
        LEVELS: [
            { damage: 8, cooldown: 3.5, orbitRadius: 80, count: 1, duration: 3.0, speed: 2.5 },
            { damage: 10, cooldown: 3.2, orbitRadius: 85, count: 2, duration: 3.0, speed: 2.7 },
            { damage: 12, cooldown: 3.0, orbitRadius: 90, count: 2, duration: 3.5, speed: 2.9 },
            { damage: 15, cooldown: 2.8, orbitRadius: 95, count: 3, duration: 3.5, speed: 3.1 },
            { damage: 20, cooldown: 2.5, orbitRadius: 100, count: 3, duration: 4.0, speed: 3.3 },
        ],
        MAX_LEVEL: 5,
    },
    // 파이어 완드: 관통하는 불꽃 투사체
    FIRE_WAND: {
        NAME: 'Fire Wand',
        DESCRIPTION: '적을 관통하는 불꽃을 발사한다',
        COLOR: '#ff7043',          // 주황빨강
        SPREAD_ANGLE: 0.2,         // 투사체 분산 각도 (라디안)
        LEVELS: [
            { damage: 20, cooldown: 1.5, speed: 300, count: 1, size: 8, pierce: 2 },
            { damage: 25, cooldown: 1.4, speed: 320, count: 1, size: 9, pierce: 2 },
            { damage: 30, cooldown: 1.3, speed: 340, count: 1, size: 10, pierce: 3 },
            { damage: 35, cooldown: 1.1, speed: 360, count: 2, size: 10, pierce: 3 },
            { damage: 45, cooldown: 1.0, speed: 380, count: 2, size: 12, pierce: 4 },
        ],
        MAX_LEVEL: 5,
    },
    // 나이프: 빠르고 많이 발사하는 투사체
    KNIFE: {
        NAME: 'Knife',
        DESCRIPTION: '빠른 나이프를 여러 개 연속 발사한다',
        COLOR: '#b0bec5',          // 은색
        SPREAD_ANGLE: 0.12,        // 투사체 분산 각도 (라디안)
        LEVELS: [
            { damage: 6, cooldown: 0.5, speed: 500, count: 1, size: 4 },
            { damage: 7, cooldown: 0.45, speed: 520, count: 1, size: 4 },
            { damage: 8, cooldown: 0.4, speed: 540, count: 2, size: 5 },
            { damage: 10, cooldown: 0.35, speed: 560, count: 2, size: 5 },
            { damage: 12, cooldown: 0.3, speed: 580, count: 3, size: 5 },
        ],
        MAX_LEVEL: 5,
    },
    // 라이트닝 링: 무작위 적에게 번개
    LIGHTNING_RING: {
        NAME: 'Lightning Ring',
        DESCRIPTION: '무작위 적에게 번개를 내린다',
        COLOR: '#ffeb3b',          // 노란색
        LEVELS: [
            { damage: 15, cooldown: 2.0, count: 1, range: 300 },
            { damage: 18, cooldown: 1.8, count: 1, range: 320 },
            { damage: 22, cooldown: 1.6, count: 2, range: 340 },
            { damage: 28, cooldown: 1.4, count: 2, range: 360 },
            { damage: 35, cooldown: 1.2, count: 3, range: 400 },
        ],
        MAX_LEVEL: 5,
    },
    // 채찍: 전방 근접 공격
    WHIP: {
        NAME: 'Whip',
        DESCRIPTION: '전방의 적을 채찍으로 공격한다',
        COLOR: '#8d6e63',          // 갈색
        LEVELS: [
            { damage: 15, cooldown: 1.2, range: 100, knockback: 15 },
            { damage: 20, cooldown: 1.1, range: 110, knockback: 18 },
            { damage: 25, cooldown: 1.0, range: 120, knockback: 20 },
            { damage: 35, cooldown: 0.9, range: 130, knockback: 22 },
            { damage: 45, cooldown: 0.8, range: 145, knockback: 25 },
        ],
        MAX_LEVEL: 5,
    },
};

// ===== 패시브 아이템 설정 =====
export const PASSIVES = {
    MOVE_SPEED: {
        NAME: 'Speed Boost',
        DESCRIPTION: '이동 속도 +10%',
        EFFECT: { stat: 'speedMultiplier', value: 0.1 },
        MAX_LEVEL: 5,
        COLOR: '#81d4fa',
    },
    MAX_HP_UP: {
        NAME: 'HP Boost',
        DESCRIPTION: '최대 체력 +20, 체력 회복',
        EFFECT: { stat: 'maxHp', value: 20 },
        MAX_LEVEL: 5,
        COLOR: '#ef9a9a',
    },
    PICKUP_RANGE: {
        NAME: 'Magnet',
        DESCRIPTION: '보석 흡수 범위 +20%',
        EFFECT: { stat: 'pickupMultiplier', value: 0.2 },
        MAX_LEVEL: 5,
        COLOR: '#ce93d8',
    },
    ARMOR: {
        NAME: 'Armor',
        DESCRIPTION: '받는 피해 -1',
        EFFECT: { stat: 'armor', value: 1 },
        MAX_LEVEL: 5,
        COLOR: '#a5d6a7',
    },
};

// ===== 경험치/레벨 설정 =====
export const EXP = {
    BASE_TO_LEVEL: 5,           // 레벨 2가 되는데 필요한 경험치
    GROWTH_RATE: 1.3,           // 레벨당 필요 경험치 증가율 (1.3배씩)
    GEM_RADIUS: 8,              // 보석 크기(폴백)
    GEM_COLOR: '#69f0ae',       // 보석 색상(폴백, 초록)
    GEM_MAGNET_SPEED: 400,      // 자석에 끌릴 때 이동 속도
    GEM_LIFETIME: 30,           // 보석 수명 (초) — 이 시간 후 자동 소멸
    GEM_BLINK_TIME: 5,          // 소멸 전 깜빡임 시작 시간 (초)
    LEVELUP_CHOICES: 3,         // 레벨업 시 선택지 개수

    // 경험치 값별 보석 등급 (값 ≤ max 인 첫 등급 적용)
    // size=반경, main=윗면, light=하이라이트면, dark=아랫면, glow="r,g,b"(발광), pulse=맥동
    GEM_TIERS: [
        { max: 2,        size: 4.6,  main: '#29b6f6', light: '#81d4fa', dark: '#0277bd', glow: '79,195,247',  pulse: false }, // 파랑 (박쥐1)
        { max: 4,        size: 5.6,  main: '#69f0ae', light: '#b9f6ca', dark: '#2e9e6b', glow: '105,240,174', pulse: false }, // 초록 (좀비3)
        { max: 9,        size: 6.65, main: '#b388ff', light: '#e1b4ff', dark: '#7c4dff', glow: '179,136,255', pulse: false }, // 보라 (해골5)
        { max: 99,       size: 8.4,  main: '#ffd54f', light: '#fff59d', dark: '#ff8f00', glow: '255,193,7',   pulse: true  }, // 금 (보스50)
        { max: Infinity, size: 10.5, main: '#ff8a65', light: '#ffccbc', dark: '#e64a19', glow: '255,61,0',    pulse: true  }, // 주황금 (드라큘라200)
    ],
    // 영혼 불꽃 프레임 애니메이션 (흰색 시트 1×8 → 등급색 틴팅)
    // 여러 후보 세트 — 디버그 J키로 순환하며 비교 후 하나로 고정 예정
    SOUL_SHEETS: [
        'assets/effects/soul_sheet.png',    // set1
        'assets/effects/soul_sheet_b.png',  // set2
        'assets/effects/soul_sheet_c.png',  // set3
    ],
    SOUL_SHEET_INDEX: 1,      // 활성 세트 인덱스 (set2 확정)
    SOUL_FRAMES: 8,           // 시트 프레임 수(가로 배열)
    // 중심 부피감 — 불꽃 가운데에 가산 코어를 겹쳐 꽉 찬 느낌. 세트별로 분리.
    // r=반경(w대비), y=밑동에서 높이(h대비), alpha=세기
    SOUL_CORE: [
        { r: 0.34, y: 0.42, alpha: 0.36 },  // set1 — 부피감 ↑
        { r: 0.34, y: 0.42, alpha: 0.36 },  // set2 — 부피감 ↑
        { r: 0.30, y: 0.42, alpha: 0.26 },  // set3 — 기존 유지
    ],
    SOUL_FPS: 11,             // 초당 프레임 (불꽃 재생 속도)
    SOUL_SCALE: 3.21,         // 그릴 높이 = tier.size × 이 값 (set1·2·3 공통 +7%)
};

// ===== UI 설정 =====
export const UI = {
    HP_BAR_WIDTH: 200,
    HP_BAR_HEIGHT: 16,
    HP_BAR_COLOR: '#ef5350',
    HP_BAR_BG: '#424242',
    EXP_BAR_HEIGHT: 8,
    EXP_BAR_COLOR: '#69f0ae',
    EXP_BAR_BG: '#2e2e2e',
    FONT_FAMILY: 'Arial, sans-serif',
    FONT_COLOR: '#ffffff',
    OVERLAY_COLOR: 'rgba(0, 0, 0, 0.7)',
};

// ===== 흡혈 VFX 설정 =====
export const LIFESTEAL_VFX = {
    TEXT_COLOR: '#69f0ae',              // 힐 텍스트 색상 (초록)
    TEXT_PREFIX: '+',                   // 텍스트 접두사
    GLOW_COLOR: 'rgba(105, 240, 174, 0.5)',  // 플레이어 글로우 색상
    GLOW_DURATION: 0.5,                 // 플레이어 글로우 지속 시간 (초)
    GLOW_RADIUS_ADD: 12,                // 글로우 추가 반경
    HP_FLASH_COLOR: '#69f0ae',          // HP바 플래시 색상
    HP_FLASH_DURATION: 0.25,            // HP바 플래시 지속 시간 (초)
    HEAL_HIGHLIGHT_DURATION: 0.4,       // 회복 구간 하이라이트 지속 시간 (초)
    HEAL_HIGHLIGHT_COLOR: '#b9f6ca',    // 회복 구간 색상 (화이트 민트 — 체력바 초록과 구분)
};

// ===== 투사체 설정 =====
export const PROJECTILE = {
    MAX_LIFETIME: 3.0,          // 투사체 최대 생존 시간 (초)
    MAX_DISTANCE: 600,          // 투사체 최대 이동 거리 (px)
};

// ===== 풀 사이즈 설정 =====
export const POOL_SIZES = {
    ENEMIES: 250,
    PROJECTILES: 150,
    GEMS: 400,
    DAMAGE_TEXTS: 30,
    CHESTS: 5,
};

// ===== 카메라 설정 =====
export const CAMERA = {
    SHAKE_INTENSITY: 5,         // 화면 흔들림 강도 (px)
    SHAKE_DURATION: 0.15,       // 화면 흔들림 지속 시간 (초)
};

// ===== 보물 상자 설정 =====
export const CHEST = {
    RADIUS: 18,                 // 상자 크기
    COLOR: '#ffd700',           // 금색
    OPEN_SHEET: 'assets/effects/chest_sheet.png',  // 오픈 연출 3프레임(닫힘/반열림/활짝)
    OPEN_FRAMES: 3,
    PICKUP_RADIUS: 30,          // 자동 수집 범위
    BOB_SPEED: 2,               // 위아래 흔들림 속도
    GLOW_COLOR: 'rgba(255, 215, 0, 0.3)',
    FALLBACK_HEAL: 30,          // 진화 불가 시 체력 회복량
    FALLBACK_EXP: 50,           // 진화 불가 시 경험치 보상
};

// ===== 무기 진화 설정 =====
export const EVOLUTIONS = {
    // Magic Wand (Lv5) + Armor = Holy Wand
    HOLY_WAND: {
        NAME: 'Holy Wand',
        DESCRIPTION: '신성한 마법탄이 적을 관통한다',
        BASE_WEAPON: 'MAGIC_WAND',
        REQUIRED_PASSIVE: 'ARMOR',
        COLOR: '#e1f5fe',
        DAMAGE_TEXT_COLOR: '#ffd700',   // 히트 파티클(HIT_SPARK) 색상과 통일
        SPREAD_ANGLE: 0.15,
        STATS: { damage: 30, cooldown: 0.5, speed: 500, count: 4, size: 10, pierce: 2 },
    },
    // Garlic (Lv5) + HP Boost = Soul Eater
    SOUL_EATER: {
        NAME: 'Soul Eater',
        DESCRIPTION: '거대한 영혼 폭풍이 적의 생명력을 흡수한다',
        BASE_WEAPON: 'GARLIC',
        REQUIRED_PASSIVE: 'MAX_HP_UP',
        COLOR: '#b388ff',
        DAMAGE_TEXT_COLOR: '#66bb6a',   // 히트 파티클(HIT_POISON) 색상과 통일
        STATS: { damage: 18, cooldown: 0.6, radius: 150, knockback: 40, lifesteal: 1 },
    },
    // Whip (Lv5) + Speed Boost = Bloody Tear
    BLOODY_TEAR: {
        NAME: 'Bloody Tear',
        DESCRIPTION: '전방위 피의 채찍이 적을 찢고 생명력을 흡수한다',
        BASE_WEAPON: 'WHIP',
        REQUIRED_PASSIVE: 'MOVE_SPEED',
        COLOR: '#d50000',
        DAMAGE_TEXT_COLOR: '#ff1744',   // 히트 파티클(HIT_SLASH) 색상과 통일
        STATS: { damage: 40, cooldown: 0.8, range: 150, knockback: 30, lifesteal: 2 },
    },
    // Knife (Lv5) + Magnet = Thousand Edge
    THOUSAND_EDGE: {
        NAME: 'Thousand Edge',
        DESCRIPTION: '사방으로 수많은 나이프를 쏟아낸다',
        BASE_WEAPON: 'KNIFE',
        REQUIRED_PASSIVE: 'PICKUP_RANGE',
        COLOR: '#cfd8dc',
        STATS: { damage: 12, cooldown: 0.3, speed: 650, count: 6, size: 5 },
    },
    // Holy Water (Lv5) + Magnet = La Borra
    LA_BORRA: {
        NAME: 'La Borra',
        DESCRIPTION: '플레이어를 따라다니는 거대한 성수 장판',
        BASE_WEAPON: 'HOLY_WATER',
        REQUIRED_PASSIVE: 'PICKUP_RANGE',
        COLOR: '#42a5f5',
        STATS: { damage: 12, cooldown: 0.3, radius: 100, tickRate: 0.35 },
    },
    // King Bible (Lv5) + Armor = Unholy Vespers
    UNHOLY_VESPERS: {
        NAME: 'Unholy Vespers',
        DESCRIPTION: '영원히 회전하는 6권의 성서 궤도',
        BASE_WEAPON: 'KING_BIBLE',
        REQUIRED_PASSIVE: 'ARMOR',
        COLOR: '#ea80fc',
        DAMAGE_TEXT_COLOR: '#ce93d8',   // 히트 파티클(HIT_HOLY) 색상과 통일
        HIT_COOLDOWN: 0.25,
        COLLISION_RADIUS: 14,
        STATS: { damage: 15, orbitRadius: 120, count: 6, speed: 3.5 },
    },
    // Fire Wand (Lv5) + HP Boost = Hellfire
    HELLFIRE: {
        NAME: 'Hellfire',
        DESCRIPTION: '거대한 관통 화염구를 발사한다',
        BASE_WEAPON: 'FIRE_WAND',
        REQUIRED_PASSIVE: 'MAX_HP_UP',
        COLOR: '#ff3d00',
        DAMAGE_TEXT_COLOR: '#ff7043',   // 히트 파티클(HIT_FIRE) 색상과 통일
        SPREAD_ANGLE: 0.25,
        STATS: { damage: 40, cooldown: 0.8, speed: 350, count: 2, size: 16, pierce: 6 },
    },
    // Lightning Ring (Lv5) + Speed Boost = Thunder Loop
    THUNDER_LOOP: {
        NAME: 'Thunder Loop',
        DESCRIPTION: '5개 대상에게 연쇄 번개를 내린다',
        BASE_WEAPON: 'LIGHTNING_RING',
        REQUIRED_PASSIVE: 'MOVE_SPEED',
        COLOR: '#87ceeb',
        STATS: { damage: 25, cooldown: 0.8, count: 5, range: 450 },
    },
};

// ===== 골드 설정 =====
export const GOLD = {
    BAT: 1,                     // 박쥐 처치 골드
    ZOMBIE: 2,                  // 좀비 처치 골드
    SKELETON: 3,                // 스켈레톤 처치 골드
    BOSS: 25,                   // 보스 처치 골드
    DRACULA: 100,               // 드라큘라 처치 골드
    TIME_BONUS_INTERVAL: 300,   // 시간 보너스 간격 (5분 = 300초)
    TIME_BONUS_RATE: 0.2,       // 간격당 보너스 증가율 (+20%)
    TIME_BONUS_MAX: 1.2,        // 최대 시간 보너스 (+120%)
};

// ===== 영구 업그레이드 설정 =====
export const UPGRADES = {
    MOVE_SPEED: {
        NAME: '이동 속도',
        DESCRIPTION: '이동 속도 +5%',
        STAT: 'speedMultiplier',
        TYPE: 'multiply',       // multiply: 기존값에 += value
        VALUES: [0.05, 0.05, 0.05, 0.05, 0.05],
        COSTS: [100, 200, 400, 800, 1500],
        COLOR: '#4fc3f7',
    },
    MAX_HP: {
        NAME: '최대 체력',
        DESCRIPTION: '최대 HP +10',
        STAT: 'maxHp',
        TYPE: 'add',            // add: 기존값에 += value
        VALUES: [10, 10, 10, 10, 10],
        COSTS: [100, 200, 400, 800, 1500],
        COLOR: '#ef5350',
    },
    ARMOR: {
        NAME: '방어력',
        DESCRIPTION: '방어력 +1',
        STAT: 'armor',
        TYPE: 'add',
        VALUES: [1, 1, 1, 1, 1],
        COSTS: [150, 300, 600, 1200, 2000],
        COLOR: '#78909c',
    },
    DAMAGE: {
        NAME: '공격력',
        DESCRIPTION: '공격력 +5%',
        STAT: 'damageMultiplier',
        TYPE: 'multiply',
        VALUES: [0.05, 0.05, 0.05, 0.05, 0.05],
        COSTS: [150, 300, 600, 1200, 2000],
        COLOR: '#ff7043',
    },
    EXP_GAIN: {
        NAME: '경험치 획득',
        DESCRIPTION: '경험치 획득 +8%',
        STAT: 'expMultiplier',
        TYPE: 'multiply',
        VALUES: [0.08, 0.08, 0.08, 0.08, 0.08],
        COSTS: [200, 400, 800, 1500, 2500],
        COLOR: '#69f0ae',
    },
    GOLD_GAIN: {
        NAME: '골드 획득',
        DESCRIPTION: '골드 획득 +10%',
        STAT: 'goldMultiplier',
        TYPE: 'multiply',
        VALUES: [0.1, 0.1, 0.1, 0.1, 0.1],
        COSTS: [200, 400, 800, 1500, 2500],
        COLOR: '#ffd54f',
    },
};

// ===== 파티클 설정 =====
export const PARTICLES = {
    MAX_COUNT: 400,             // 최대 동시 파티클 수 (히트 파티클 추가로 증설)
    DEATH_BURST: { count: 5, speed: 150, life: 0.4, size: 3, gravity: 80 },
    GEM_SPARKLE: { count: 3, speed: 50, life: 0.25, size: 2, gravity: 0, color: '#69f0ae' },
    LEVELUP_RING: { count: 8, speed: 200, life: 0.5, size: 4, gravity: 0, color: '#ffd54f' },
    EVOLUTION_FLASH: { count: 12, speed: 250, life: 0.6, size: 5, gravity: 0, color: '#ffd700' },
    // === 히트 파티클 (무기별 피격 이펙트) ===
    HIT_SPARK: { count: 6, speed: 180, life: 0.3, size: 4, gravity: 0, color: '#ffd700', shape: 'star' },   // MagicWand/HolyWand: 금색 십자 스파크
    HIT_POISON: { count: 5, speed: 100, life: 0.4, size: 5, gravity: -30, color: '#66bb6a', shape: 'ring' },   // Garlic/SoulEater: 초록 독 안개 (위로)
    HIT_SLASH: { count: 7, speed: 200, life: 0.25, size: 3.5, gravity: 100, color: '#ff1744', shape: 'line' },   // Whip/BloodyTear: 빨간 참격선 (아래로)
    HIT_METAL: { count: 5, speed: 220, life: 0.25, size: 3.5, gravity: 80, color: '#cfd8dc', shape: 'line' },   // Knife/ThousandEdge: 금속 파편선
    HIT_BUBBLE: { count: 5, speed: 80, life: 0.4, size: 5.5, gravity: -20, color: '#42a5f5', shape: 'ring' },   // HolyWater/LaBorra: 파란 물거품 (위로)
    HIT_HOLY: { count: 5, speed: 120, life: 0.35, size: 4, gravity: 0, color: '#ce93d8', shape: 'star' },   // KingBible/UnholyVespers: 보라 빛 십자
    HIT_FIRE: { count: 7, speed: 160, life: 0.35, size: 5, gravity: -50, color: '#ff7043', shape: 'circle' }, // FireWand/Hellfire: 불똥 (위로)
    HIT_ELECTRIC: { count: 4, speed: 250, life: 0.2, size: 3.5, gravity: 0, color: '#87ceeb', shape: 'line' },   // LightningRing/ThunderLoop: 하늘색 전기선
};

// ===== 화면 효과 설정 =====
export const SCREEN_FX = {
    FREEZE_DURATION: 0.03,      // Hit Freeze 지속 시간 (초)
    FLASH_ALPHA: 0.4,           // 플래시 최대 알파값
};

// ===== 적중 글로우 이펙트 설정 =====
export const HIT_GLOW = {
    DURATION: 0.15,             // 글로우 지속 시간 (초)
    RADIUS_ADD: 4,              // 글로우 추가 반경 (px)
    KILL_FREEZE: 0,             // 일반 적 처치 시 히트프리즈 (비활성: 스프라이트 없이 렉처럼 느껴짐)
    BOSS_HIT_FREEZE: 0,        // 보스 피격 시 히트프리즈 (비활성)
    BOSS_KILL_FREEZE: 0,       // 보스 처치 시 히트프리즈 (비활성)
    // 무기별 적중 글로우 색상
    COLORS: {
        MAGIC_WAND: '#ffd700',      // 금색 (성스러운)
        HOLY_WAND: '#ffd700',
        GARLIC: '#66bb6a',          // 초록 (마늘 독)
        SOUL_EATER: '#66bb6a',
        WHIP: '#ff1744',            // 빨강 (피)
        BLOODY_TEAR: '#ff1744',
        KNIFE: '#cfd8dc',           // 은색
        THOUSAND_EDGE: '#cfd8dc',
        HOLY_WATER: '#42a5f5',      // 파랑 (성수)
        LA_BORRA: '#42a5f5',
        KING_BIBLE: '#ce93d8',      // 보라 (성서)
        UNHOLY_VESPERS: '#ce93d8',
        FIRE_WAND: '#ff7043',       // 주황 (불꽃)
        HELLFIRE: '#ff7043',
        LIGHTNING_RING: '#87ceeb',  // 하늘색 (번개)
        THUNDER_LOOP: '#87ceeb',
    },
    // hitColor → 히트 파티클 프리셋 매핑
    PARTICLE_MAP: {
        '#ffd700': 'HIT_SPARK',     // MagicWand/HolyWand
        '#66bb6a': 'HIT_POISON',    // Garlic/SoulEater
        '#ff1744': 'HIT_SLASH',     // Whip/BloodyTear
        '#cfd8dc': 'HIT_METAL',     // Knife/ThousandEdge
        '#42a5f5': 'HIT_BUBBLE',    // HolyWater/LaBorra
        '#ce93d8': 'HIT_HOLY',      // KingBible/UnholyVespers
        '#ff7043': 'HIT_FIRE',      // FireWand/Hellfire
        '#87ceeb': 'HIT_ELECTRIC',  // LightningRing/ThunderLoop
    },
};

// ===== 사운드 설정 =====
export const SOUNDS = {
    MASTER_VOLUME: 0.7,         // 마스터 볼륨 (0.0 ~ 1.0)
    SFX_VOLUME: 0.9,            // 효과음 볼륨
    BGM_VOLUME: 0.3,            // BGM 볼륨 (향후 사용)
    DEBOUNCE_TIME: 0.05,        // 같은 소리 최소 간격 (초)
};

// ===== 게임 전체 설정 =====
export const GAME = {
    GAME_DURATION: 1200,        // 게임 제한 시간 (20분 = 1200초)
    BACKGROUND_GRID_SIZE: 64,   // 배경 격자 크기 (px) — 타일 로딩 실패 시 폴백용
    BACKGROUND_COLOR: '#1a1a2e',
    BACKGROUND_LINE_COLOR: '#16213e',
    FLOOR_TILE_SRC: 'assets/tiles/floor_stone.png',  // 바닥 타일 이미지 경로
    FLOOR_TILE_SIZE: 256,       // 바닥 타일 1장을 화면에 그릴 크기 (px) — 작을수록 반복 잦음

    // 분위기 오버레이 (비네트 + 안개 + 컬러 그레이드)
    ATMOSPHERE: {
        VIGNETTE_RGB: '8, 5, 16',     // 비네트 색 (어두운 자주)
        VIGNETTE_INNER: 0.26,         // 투명 영역 반경 비율 (작을수록 넓게 어두워짐)
        VIGNETTE_OUTER: 0.78,         // 완전 어두워지는 반경 비율
        VIGNETTE_STRENGTH: 0.80,      // 가장자리 어둠 강도 (0~1)
        FOG_MODE: 'texture',          // 안개 방식: 'texture'(구름, 기본) | 'haze'(단순)
        // 공통 / haze 모드
        FOG_RGB: '155, 145, 185',     // 안개 색 (밝은 보라회색 → 어두운 배경에 뚜렷)
        FOG_ALPHA: 0.35,              // haze 투명도
        FOG_LAYERS: 3,                // haze 겹 수
        FOG_SPEED: 0.04,              // haze 흐르는 속도
        // A: 텍스처 스크롤 (구름 질감)
        FOG_TEX_SRC: 'assets/effects/fog.png',
        FOG_TEX_SIZE: 620,            // 화면에 그릴 타일 크기(px)
        FOG_TEX_ALPHA: 0.11,          // 각 겹 투명도 (진하게: ↑)
        FOG_TEX_SCROLL: 47,           // 스크롤 속도(px/s)
        TINT: 'rgba(40, 20, 60, 0.06)', // 전체 보라빛 틴트
    },
};
