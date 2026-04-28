/**
 * DND 图谱地图 - 配置常量
 */

// 存储键名
const STORAGEKEY = "dnd_graphmap_fullkit_v1";

// 常量配置
const HISTORY_MAX_LENGTH = 50;
const COORD_RANGE = 300;
const DEFAULT_TEMP = 0.7;
const DEFAULT_MAX_TOKENS = 1200;
const DEFAULT_TIMEOUT_SEC = 60;
const LAYOUT_ANIMATION_DELAY = 650;
const TOAST_DURATION = 3000;
const DEBOUNCE_DELAY = 300;

// 字符串长度限制
const MAX_STRING_LENGTH = {
  name: 80,
  label: 60,
  desc: 500
};

// 有效节点类型
const VALID_NODE_TYPES = [
  // 聚落类
  "city", "village", "town", "port", "camp",
  // 自然类
  "forest", "mountain", "swamp", "desert", "ocean", "lake", "plains", "wilderness",
  // 建筑类
  "castle", "temple", "tower", "ruins", "mine", "cemetery", "dungeon",
  // 特殊类
  "portal", "shop", "tavern", "waystation", "faction", "poi"
];

// 有效实体类型
const VALID_ENT_TYPES = ["npc", "prop", "container", "item", "mech", "trap", "poi"];
const VALID_ENT_KINDS = ["npc", "prop", "poi", "itemOnMap"];

// 节点图标 SVG - 默认（经典）风格
const NODE_ICONS_CLASSIC = {
  // 聚落类
  city: `<svg viewBox="0 0 64 64"><path fill="#4a3728" d="M32 4L8 28v28h48V28L32 4zm0 8l16 16v20H16V28l16-16z"/><rect fill="#4a3728" x="28" y="40" width="8" height="12"/><rect fill="#6d5a45" x="18" y="32" width="4" height="6"/><rect fill="#6d5a45" x="42" y="32" width="4" height="6"/></svg>`,
  village: `<svg viewBox="0 0 64 64"><path fill="#5d4e37" d="M32 8L12 28v24h40V28L32 8z"/><rect fill="#4a3f35" x="26" y="38" width="12" height="14"/><path fill="#8b7355" d="M8 52h48v4H8z"/></svg>`,
  town: `<svg viewBox="0 0 64 64"><path fill="#5a4a3a" d="M24 16L8 32v24h20V16zm16 0l16 16v24H36V16z"/><rect fill="#4a3728" x="26" y="24" width="12" height="32"/><path fill="#8b7355" d="M26 8l6-4 6 4v16H26z"/></svg>`,
  port: `<svg viewBox="0 0 64 64"><path fill="#4682b4" d="M4 40h56v12H4z"/><path fill="#5d4e37" d="M16 20h32v20H16z"/><path fill="#4a3728" d="M12 16h12v24H12z"/><rect fill="#8b4513" x="28" y="28" width="2" height="24"/><path fill="#f5f5dc" d="M30 28l12 8v-16z"/></svg>`,
  camp: `<svg viewBox="0 0 64 64"><path fill="#8b7355" d="M32 8L8 40h48L32 8z"/><path fill="#c9b896" d="M32 16L16 36h32L32 16z"/><circle fill="#ff6347" cx="32" cy="50" r="6"/><path fill="#ff8c00" d="M32 44l3 6-3-2-3 2z"/></svg>`,
  // 自然类
  forest: `<svg viewBox="0 0 64 64"><path fill="#228b22" d="M32 4L16 28h8L14 44h10L16 56h32l-8-12h10L40 28h8L32 4z"/><rect fill="#8b4513" x="28" y="52" width="8" height="8"/></svg>`,
  mountain: `<svg viewBox="0 0 64 64"><path fill="#696969" d="M32 4L4 56h56L32 4z"/><path fill="#a9a9a9" d="M32 4L20 28h24L32 4z"/><path fill="#fff" d="M32 4l-8 16h16L32 4z"/></svg>`,
  swamp: `<svg viewBox="0 0 64 64"><ellipse fill="#556b2f" cx="32" cy="44" rx="28" ry="12"/><path fill="#6b8e23" d="M20 28c0-8 5-16 12-16s12 8 12 16c0 0-6-4-12-4s-12 4-12 4z"/><path fill="#8fbc8f" d="M28 20c-4 0-6 4-6 8h12c0-4-2-8-6-8z"/><circle fill="#32cd32" cx="44" cy="36" r="4"/></svg>`,
  desert: `<svg viewBox="0 0 64 64"><path fill="#daa520" d="M4 56h56L50 36c-4-8-12-8-18 0L22 56z"/><path fill="#f4a460" d="M20 56l-10-16c-2-4-6-4-8 0l-2 16z"/><circle fill="#ffd700" cx="52" cy="12" r="8"/></svg>`,
  ocean: `<svg viewBox="0 0 64 64"><rect fill="#4169e1" x="4" y="24" width="56" height="32"/><path fill="#87ceeb" d="M4 24c8 0 12 4 20 4s12-4 20-4 12 4 16 4v-8c-4 0-8-4-16-4s-12 4-20 4-12-4-20-4v8z"/><path fill="#1e90ff" d="M4 40c8 0 12-4 20-4s12 4 20 4 12-4 16-4v8c-4 0-8 4-16 4s-12-4-20-4-12 4-20 4v-8z"/></svg>`,
  lake: `<svg viewBox="0 0 64 64"><ellipse fill="#4682b4" cx="32" cy="40" rx="26" ry="16"/><ellipse fill="#87ceeb" cx="28" cy="36" rx="12" ry="6"/><path fill="#228b22" d="M8 32c-2-6 2-12 8-12 4 0 6 2 6 2s2-6 8-6c8 0 10 8 10 8s4-4 10-4c6 0 8 6 6 12"/></svg>`,
  plains: `<svg viewBox="0 0 64 64"><rect fill="#9acd32" x="4" y="32" width="56" height="24"/><path fill="#6b8e23" d="M4 32c8-4 16 0 24-4s16 0 24-4 8 4 8 4H4z"/><circle fill="#ffd700" cx="48" cy="16" r="6"/><path fill="#32cd32" d="M12 44v8M20 40v12M40 42v10M52 44v8" stroke="#228b22" stroke-width="2"/></svg>`,
  wilderness: `<svg viewBox="0 0 64 64"><path fill="#228b22" d="M20 56l12-24 12 24z"/><path fill="#2e8b57" d="M8 56l10-20 10 20z"/><path fill="#006400" d="M36 56l14-28 14 28z"/><rect fill="#8b4513" x="14" y="52" width="4" height="4"/><rect fill="#8b4513" x="30" y="52" width="4" height="4"/></svg>`,
  // 建筑类
  castle: `<svg viewBox="0 0 64 64"><rect fill="#696969" x="12" y="24" width="40" height="32"/><rect fill="#808080" x="8" y="16" width="12" height="40"/><rect fill="#808080" x="44" y="16" width="12" height="40"/><path fill="#a9a9a9" d="M8 16h4v-4h4v4h4v-4h4v4h4V8h-4v4h-4V8h-4v4h-4V8H8z M44 16h4v-4h4v4h4v-4h4v4h4V8h-4v4h-4V8h-4v4h-4V8h-4z"/><rect fill="#4a3728" x="26" y="40" width="12" height="16"/></svg>`,
  temple: `<svg viewBox="0 0 64 64"><rect fill="#d4af37" x="16" y="28" width="32" height="28"/><path fill="#ffd700" d="M8 28h48L32 8z"/><circle fill="#fff" cx="32" cy="40" r="8"/><rect fill="#c9b896" x="12" y="24" width="4" height="32"/><rect fill="#c9b896" x="48" y="24" width="4" height="32"/></svg>`,
  tower: `<svg viewBox="0 0 64 64"><rect fill="#696969" x="20" y="16" width="24" height="40"/><path fill="#808080" d="M20 16l12-12 12 12z"/><rect fill="#a9a9a9" x="20" y="8" width="6" height="8"/><rect fill="#a9a9a9" x="38" y="8" width="6" height="8"/><rect fill="#4a3728" x="28" y="44" width="8" height="12"/><circle fill="#87ceeb" cx="32" cy="28" r="4"/></svg>`,
  ruins: `<svg viewBox="0 0 64 64"><rect fill="#808080" x="8" y="32" width="8" height="24"/><rect fill="#696969" x="20" y="24" width="6" height="32"/><path fill="#a9a9a9" d="M32 16l-6 12h12z"/><rect fill="#808080" x="36" y="28" width="8" height="28" transform="rotate(10 40 42)"/><rect fill="#696969" x="50" y="36" width="6" height="20"/><ellipse fill="#556b2f" cx="32" cy="52" rx="24" ry="6"/></svg>`,
  mine: `<svg viewBox="0 0 64 64"><ellipse fill="#2f2f2f" cx="32" cy="44" rx="20" ry="12"/><path fill="#4a4a4a" d="M12 44V32c0-8 9-16 20-16s20 8 20 16v12"/><rect fill="#8b4513" x="28" y="24" width="8" height="32"/><rect fill="#8b4513" x="18" y="36" width="28" height="4"/><circle fill="#ffd700" cx="20" cy="48" r="3"/><circle fill="#ffd700" cx="44" cy="46" r="2"/></svg>`,
  cemetery: `<svg viewBox="0 0 64 64"><rect fill="#696969" x="28" y="20" width="8" height="24"/><rect fill="#808080" x="24" y="24" width="16" height="4"/><rect fill="#696969" x="12" y="28" width="6" height="16"/><rect fill="#808080" x="10" y="32" width="10" height="3"/><rect fill="#696969" x="46" y="26" width="6" height="18"/><rect fill="#808080" x="44" y="30" width="10" height="3"/><path fill="#2f4f2f" d="M4 56h56c0-8-12-12-28-12s-28 4-28 12z"/></svg>`,
  dungeon: `<svg viewBox="0 0 64 64"><ellipse fill="#1a1a1a" cx="32" cy="48" rx="24" ry="10"/><path fill="#2f2f2f" d="M12 20c0-11 9-16 20-16s20 5 20 16v28c0 5-9 10-20 10s-20-5-20-10V20z"/><rect fill="#4a4a4a" x="24" y="32" width="16" height="4"/><rect fill="#4a4a4a" x="24" y="40" width="16" height="4"/><path fill="#8b0000" d="M28 24l4 8 4-8z"/></svg>`,
  // 特殊类
  portal: `<svg viewBox="0 0 64 64"><ellipse fill="#9400d3" cx="32" cy="32" rx="20" ry="24"/><ellipse fill="#4b0082" cx="32" cy="32" rx="14" ry="18"/><ellipse fill="#8a2be2" cx="32" cy="32" rx="8" ry="12"/><path fill="#dda0dd" d="M28 20c4 8 4 16 0 24M36 20c-4 8-4 16 0 24"/></svg>`,
  shop: `<svg viewBox="0 0 64 64"><rect fill="#deb887" x="12" y="28" width="40" height="28"/><path fill="#8b4513" d="M8 28h48L52 16H12z"/><path fill="#b22222" d="M8 16h12L16 8H4zM24 16h16l-4-8H28zM44 16h12l4-8H48z"/><rect fill="#4a3728" x="26" y="40" width="12" height="16"/><circle fill="#ffd700" cx="36" cy="48" r="2"/></svg>`,
  tavern: `<svg viewBox="0 0 64 64"><rect fill="#8b4513" x="12" y="24" width="40" height="32"/><path fill="#a0522d" d="M8 24h48L32 4z"/><rect fill="#4a3728" x="26" y="40" width="12" height="16"/><circle fill="#ffa500" cx="20" cy="34" r="4"/><circle fill="#ffa500" cx="44" cy="34" r="4"/><ellipse fill="#daa520" cx="32" cy="14" rx="4" ry="3"/></svg>`,
  waystation: `<svg viewBox="0 0 64 64"><rect fill="#8b7355" x="16" y="32" width="32" height="24"/><path fill="#a0522d" d="M12 32h40L32 16z"/><rect fill="#4a3728" x="28" y="44" width="8" height="12"/><circle fill="#228b22" cx="12" cy="48" r="6"/><circle fill="#228b22" cx="52" cy="48" r="6"/><path fill="#d2691e" d="M6 56h52v4H6z"/></svg>`,
  faction: `<svg viewBox="0 0 64 64"><rect fill="#8b4513" x="10" y="8" width="6" height="48"/><path fill="#b22222" d="M16 8h38v24l-8 6 8 6v12H16V8z"/><path fill="#ffd700" d="M28 20l4 8 4-8-4 4z"/></svg>`,
  poi: `<svg viewBox="0 0 64 64"><path fill="#daa520" d="M32 4l8 16 18 3-13 13 3 18-16-8-16 8 3-18L6 23l18-3z"/></svg>`
};

// DND 简洁符号风格 - 纯几何图形
const NODE_ICONS_DND = {
  // 聚落类
  city: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="12"/><circle cx="32" cy="32" r="4" fill="#3d2914"/></g></svg>`,
  town: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><circle cx="32" cy="32" r="16"/><circle cx="32" cy="32" r="5" fill="#3d2914"/></g></svg>`,
  village: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="#3d2914"><circle cx="32" cy="32" r="8"/><circle cx="20" cy="44" r="3"/><circle cx="44" cy="44" r="3"/></g></svg>`,
  port: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linecap="round"><circle cx="32" cy="16" r="6"/><path d="M32 22 L32 52"/><path d="M32 52 Q20 52 16 42"/><path d="M32 52 Q44 52 48 42"/><path d="M24 36 L40 36"/></g></svg>`,
  camp: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M32 12 L52 52 L12 52 Z"/><path d="M26 52 L32 40 L38 52"/></g></svg>`,
  // 自然类
  forest: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="round"><path d="M32 8 L42 28 L22 28 Z"/><path d="M16 24 L26 44 L6 44 Z"/><path d="M48 24 L58 44 L38 44 Z"/><path d="M32 28 L32 56"/><path d="M16 44 L16 56"/><path d="M48 44 L48 56"/></g></svg>`,
  mountain: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M4 52 L20 24 L28 36 L40 16 L52 32 L60 52"/><path d="M36 22 L40 16 L44 22"/></g></svg>`,
  swamp: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M8 32 Q16 28 24 32 Q32 36 40 32 Q48 28 56 32"/><path d="M8 44 Q16 40 24 44 Q32 48 40 44 Q48 40 56 44"/><path d="M16 20 L16 32"/><path d="M32 16 L32 32"/><path d="M48 20 L48 32"/></g></svg>`,
  desert: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 36 Q16 28 28 36 Q40 44 52 36 L60 32"/><path d="M8 48 Q20 40 32 48 Q44 56 56 48"/><circle cx="52" cy="16" r="8" stroke-width="2"/></g></svg>`,
  ocean: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linecap="round"><path d="M4 24 Q16 16 28 24 Q40 32 52 24 L60 20"/><path d="M4 40 Q16 32 28 40 Q40 48 52 40 L60 36"/><path d="M4 56 Q16 48 28 56 Q40 64 52 56"/></g></svg>`,
  lake: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><ellipse cx="32" cy="32" rx="24" ry="16"/><path d="M20 32 Q28 28 36 32 Q44 36 50 32" stroke-width="1.5"/></g></svg>`,
  plains: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M8 48 L56 48"/><path d="M16 48 L16 36 Q18 32 20 36"/><path d="M32 48 L32 32 Q34 28 36 32"/><path d="M48 48 L48 38 Q50 34 52 38"/></g></svg>`,
  wilderness: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linecap="round"><path d="M32 56 L32 20"/><path d="M32 32 L20 20"/><path d="M32 28 L44 16"/><path d="M32 40 L24 32"/><path d="M32 36 L40 28"/></g></svg>`,
  // 建筑类
  castle: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="round"><path d="M12 52 L12 24 L16 24 L16 20 L20 20 L20 24 L28 24 L28 16 L32 12 L36 16 L36 24 L44 24 L44 20 L48 20 L48 24 L52 24 L52 52"/><path d="M28 52 L28 40 L36 40 L36 52"/></g></svg>`,
  temple: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M12 24 L32 10 L52 24"/><path d="M16 24 L16 48"/><path d="M28 24 L28 48"/><path d="M36 24 L36 48"/><path d="M48 24 L48 48"/><path d="M12 48 L52 48"/><path d="M8 52 L56 52"/></g></svg>`,
  tower: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M24 52 L24 20 L32 8 L40 20 L40 52"/><path d="M24 36 L40 36"/><circle cx="32" cy="28" r="4"/></g></svg>`,
  ruins: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linecap="round"><path d="M16 52 L16 28"/><path d="M28 52 L28 36"/><path d="M40 52 L40 32"/><path d="M12 28 L20 28"/><path d="M24 36 L32 36"/><ellipse cx="52" cy="50" rx="6" ry="3"/></g></svg>`,
  mine: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linecap="round"><path d="M20 44 L44 20"/><path d="M44 20 L48 16 L52 20 L48 24"/><path d="M44 20 L40 16 L44 12 L48 16"/><circle cx="28" cy="48" r="4"/><circle cx="40" cy="52" r="3"/></g></svg>`,
  cemetery: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M32 12 L32 52"/><path d="M20 24 L44 24"/><path d="M16 52 L16 44 Q18 42 22 44 L22 52"/><path d="M46 52 L46 46 Q48 44 52 46 L52 52"/></g></svg>`,
  dungeon: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M12 44 Q16 28 32 24 Q48 28 52 44"/><ellipse cx="32" cy="40" rx="12" ry="8" fill="#3d2914" opacity="0.3"/><path d="M24 48 L40 48"/></g></svg>`,
  // 特殊类
  portal: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M16 52 L16 20 Q16 8 32 8 Q48 8 48 20 L48 52"/><path d="M20 52 L20 22 Q20 14 32 14 Q44 14 44 22 L44 52"/><circle cx="32" cy="32" r="6"/></g></svg>`,
  shop: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M32 12 L32 52"/><path d="M16 24 L48 24"/><path d="M16 24 L12 36 Q16 40 20 36 L16 24"/><path d="M48 24 L44 36 Q48 40 52 36 L48 24"/></g></svg>`,
  tavern: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M20 16 L20 36 Q20 44 32 44 Q44 44 44 36 L44 16"/><path d="M20 16 L44 16"/><path d="M32 44 L32 52"/><path d="M24 52 L40 52"/></g></svg>`,
  waystation: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M16 20 Q16 44 32 52 Q48 44 48 20"/><circle cx="20" cy="28" r="3" fill="#3d2914"/><circle cx="44" cy="28" r="3" fill="#3d2914"/><circle cx="24" cy="40" r="3" fill="#3d2914"/><circle cx="40" cy="40" r="3" fill="#3d2914"/></g></svg>`,
  faction: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M16 52 L16 8"/><path d="M16 12 L48 12 L48 32 L16 32"/><path d="M16 22 L48 22"/></g></svg>`,
  poi: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5"><path d="M32 8 L36 24 L52 24 L40 34 L44 52 L32 42 L20 52 L24 34 L12 24 L28 24 Z"/></g></svg>`
};

// COC 扭曲有机风格 - 全曲线，需要SVG滤镜
const NODE_ICONS_COC = {
  // 聚落类
  city: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M32 8 Q56 8 56 32 Q56 56 32 56 Q8 56 8 32 Q8 16 24 12 Q40 8 48 24 Q52 40 36 48 Q20 52 16 36 Q14 24 28 20 Q40 18 44 32"/><ellipse cx="32" cy="32" rx="6" ry="4"/><circle cx="32" cy="32" r="2" fill="#3d2914"/></g></svg>`,
  town: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M20 48 Q8 44 12 32 Q8 20 20 16 Q32 8 44 16 Q56 20 52 32 Q56 44 44 48 Q32 56 20 48"/><circle cx="32" cy="32" r="6"/><circle cx="32" cy="32" r="2" fill="#3d2914"/></g></svg>`,
  village: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="#3d2914" stroke-width="1"><ellipse cx="32" cy="28" rx="6" ry="4"/><ellipse cx="20" cy="40" rx="5" ry="3"/><ellipse cx="44" cy="42" rx="4" ry="3"/><path d="M32 28 Q26 34 20 40" stroke-width="1" fill="none"/><path d="M32 28 Q38 34 44 42" stroke-width="1" fill="none"/></g></svg>`,
  port: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 48 Q16 40 28 48 Q40 56 52 48 Q58 44 62 48"/><path d="M24 48 Q20 40 24 32 Q20 24 26 18"/><path d="M40 48 Q44 42 40 36 Q44 30 38 24"/><circle cx="26" cy="16" r="3"/><circle cx="26" cy="16" r="1" fill="#3d2914"/></g></svg>`,
  camp: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M16 52 Q20 40 28 28 Q32 20 36 28 Q44 40 48 52"/><path d="M16 52 Q32 56 48 52"/><path d="M32 20 Q30 28 32 52"/></g></svg>`,
  // 自然类
  forest: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M16 56 Q12 44 16 32 Q12 24 18 16 Q14 10 22 6"/><path d="M32 56 Q28 42 32 28 Q28 18 34 10"/><path d="M48 56 Q52 44 48 34 Q52 26 46 20"/><ellipse cx="32" cy="36" rx="4" ry="2"/><circle cx="32" cy="36" r="1" fill="#3d2914"/></g></svg>`,
  mountain: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 56 Q12 48 20 36 Q28 24 36 12 Q44 24 52 36 Q56 44 60 56"/><path d="M24 32 Q32 28 40 32"/><circle cx="36" cy="20" r="4"/></g></svg>`,
  swamp: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 44 Q16 36 28 44 Q40 52 52 44 Q60 40 64 44"/><path d="M20 44 Q16 36 20 28 Q16 22 22 16"/><path d="M36 44 Q40 38 36 32 Q42 28 36 22"/><circle cx="28" cy="48" r="2"/></g></svg>`,
  desert: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 48 Q16 36 28 44 Q40 52 52 40 Q60 34 64 40"/><ellipse cx="24" cy="44" rx="5" ry="3"/><circle cx="22" cy="43" r="1" fill="#3d2914"/><circle cx="26" cy="43" r="1" fill="#3d2914"/><circle cx="50" cy="16" r="6"/></g></svg>`,
  ocean: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 20 Q16 12 28 20 Q40 28 52 20 Q60 16 64 20"/><path d="M4 36 Q16 28 28 36 Q40 44 52 36"/><path d="M4 52 Q16 44 28 52 Q40 60 52 52"/><path d="M32 52 Q28 44 32 36 Q28 28 34 20 Q30 14 36 8" stroke-width="3"/></g></svg>`,
  lake: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><ellipse cx="32" cy="32" rx="24" ry="18"/><ellipse cx="32" cy="34" rx="16" ry="12"/><ellipse cx="32" cy="36" rx="8" ry="6" fill="#3d2914" opacity="0.3"/></g></svg>`,
  plains: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 48 Q32 44 60 48"/><path d="M12 48 Q10 40 14 32 Q10 28 16 24"/><path d="M32 48 Q30 38 34 30"/><path d="M48 48 Q50 42 46 36"/><circle cx="52" cy="36" r="4"/><circle cx="52" cy="36" r="1.5" fill="#3d2914"/></g></svg>`,
  wilderness: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M28 56 Q24 44 28 32 Q22 24 28 14 Q24 8 32 4"/><path d="M28 24 Q18 18 12 10"/><path d="M28 30 Q38 24 46 16"/><path d="M48 28 Q52 24 56 28"/></g></svg>`,
  // 建筑类
  castle: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M12 52 Q8 40 12 28 Q8 20 16 12"/><path d="M32 52 Q28 36 32 24 Q28 16 32 8"/><path d="M52 52 Q56 40 52 28 Q56 20 48 12"/><path d="M12 52 L52 52"/><path d="M26 52 Q24 46 28 42 Q32 38 36 42 Q40 46 38 52"/></g></svg>`,
  temple: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M8 32 Q20 24 32 16 Q44 24 56 32"/><path d="M16 32 Q16 44 16 52"/><path d="M32 32 Q32 44 32 52"/><path d="M48 32 Q48 44 48 52"/><path d="M12 52 L52 52"/><ellipse cx="32" cy="24" rx="6" ry="4"/><circle cx="32" cy="24" r="2" fill="#3d2914"/></g></svg>`,
  tower: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M24 52 Q20 40 24 28 Q20 20 28 12 Q24 8 32 4"/><path d="M40 52 Q44 40 40 28 Q44 20 36 12"/><ellipse cx="32" cy="32" rx="4" ry="6"/><circle cx="32" cy="30" r="1.5" fill="#3d2914"/></g></svg>`,
  ruins: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M12 52 Q8 44 14 36 Q10 32 16 26"/><path d="M28 52 Q32 44 26 36"/><path d="M44 52 Q40 48 46 42 Q42 38 48 34"/><ellipse cx="54" cy="50" rx="5" ry="3"/></g></svg>`,
  mine: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2" stroke-linecap="round"><path d="M16 48 Q20 40 32 36 Q44 40 48 48"/><ellipse cx="32" cy="42" rx="8" ry="6" fill="#3d2914" opacity="0.3"/><path d="M50 32 L56 26"/><path d="M56 26 Q58 24 60 26"/></g></svg>`,
  cemetery: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M32 12 Q28 24 32 36 Q28 44 32 52"/><path d="M20 24 Q28 20 36 24 Q44 28 44 24"/><path d="M12 52 Q10 48 14 44 Q18 46 18 52"/><path d="M48 52 Q52 48 50 46 Q46 48 48 52"/></g></svg>`,
  dungeon: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M12 48 Q8 40 16 32 Q12 24 24 20 Q32 16 40 20 Q52 24 48 32 Q56 40 52 48"/><ellipse cx="32" cy="38" rx="12" ry="8" fill="#3d2914" opacity="0.4"/><circle cx="28" cy="36" r="2" fill="#3d2914"/><circle cx="36" cy="36" r="2" fill="#3d2914"/></g></svg>`,
  // 特殊类
  portal: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M16 52 Q8 40 12 28 Q8 16 24 8 Q32 4 40 8 Q56 16 52 28 Q56 40 48 52"/><ellipse cx="32" cy="32" rx="14" ry="18"/><ellipse cx="32" cy="32" rx="8" ry="12"/><circle cx="32" cy="30" r="2" fill="#3d2914"/></g></svg>`,
  shop: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M12 52 Q8 40 16 28 Q12 20 32 14 Q52 20 48 28 Q56 40 52 52"/><ellipse cx="32" cy="22" rx="6" ry="4"/><circle cx="32" cy="22" r="2" fill="#3d2914"/></g></svg>`,
  tavern: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M16 52 Q12 40 16 28 Q12 20 20 16 Q28 12 36 16 Q44 12 48 16 Q56 20 52 28 Q56 40 52 52"/><path d="M28 52 Q26 46 30 42 Q34 46 32 52"/></g></svg>`,
  waystation: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M20 48 Q16 40 24 32 Q20 24 32 20 Q44 24 40 32 Q48 40 44 48"/><path d="M4 56 Q32 52 60 56"/></g></svg>`,
  faction: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M20 56 Q16 44 20 28 Q16 16 20 8"/><path d="M20 12 Q32 8 44 16 Q52 24 48 16 Q52 28 44 32 Q36 40 20 36"/><path d="M28 20 Q32 24 28 28"/><path d="M36 18 Q40 22 36 26"/></g></svg>`,
  poi: `<svg viewBox="0 0 64 64"><g filter="url(#iconWarp)" stroke="#3d2914" fill="none" stroke-width="2"><path d="M32 8 Q36 20 44 24 Q36 28 36 40 Q32 32 28 40 Q28 28 20 24 Q28 20 32 8"/><circle cx="32" cy="32" r="24"/><ellipse cx="32" cy="32" rx="6" ry="4"/><circle cx="32" cy="32" r="2" fill="#3d2914"/></g></svg>`
};

// W40K 硬边几何风格 - 六边形/八边形/菱形
const NODE_ICONS_W40K = {
  // 聚落类
  city: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M32 6 L54 18 L54 42 L32 54 L10 42 L10 18 Z"/><path d="M32 14 L46 22 L46 38 L32 46 L18 38 L18 22 Z"/><path d="M32 22 L40 28 L40 36 L32 42 L24 36 L24 28 Z" fill="#3d2914" opacity="0.3"/></g></svg>`,
  town: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M24 8 L40 8 L52 20 L52 44 L40 56 L24 56 L12 44 L12 20 Z"/><path d="M28 16 L36 16 L44 24 L44 40 L36 48 L28 48 L20 40 L20 24 Z"/><path d="M32 24 L32 40 M24 32 L40 32" stroke-width="3"/></g></svg>`,
  village: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M32 12 L44 36 L20 36 Z"/><path d="M20 36 L32 52 L8 52 Z"/><path d="M44 36 L56 52 L32 52 Z"/><circle cx="32" cy="28" r="3" fill="#3d2914"/></g></svg>`,
  port: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M32 8 L48 32 L48 48 L40 56 L24 56 L16 48 L16 32 Z"/><path d="M32 8 L32 24"/><path d="M24 32 L40 32"/><rect x="20" y="52" width="8" height="6"/><rect x="36" y="52" width="8" height="6"/></g></svg>`,
  camp: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M32 8 L56 32 L32 56 L8 32 Z"/><path d="M32 16 L48 32 L32 48 L16 32 Z"/><rect x="28" y="28" width="8" height="8" fill="#3d2914" opacity="0.3"/></g></svg>`,
  // 自然类
  forest: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M32 4 L44 28 L20 28 Z"/><path d="M16 20 L28 44 L4 44 Z"/><path d="M48 20 L60 44 L36 44 Z"/><path d="M32 28 L32 56" stroke-width="3"/><path d="M16 44 L16 56" stroke-width="2"/><path d="M48 44 L48 56" stroke-width="2"/></g></svg>`,
  mountain: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="miter"><path d="M4 56 L16 32 L24 44 L36 16 L48 40 L56 28 L60 56"/><circle cx="36" cy="12" r="4"/><path d="M36 8 L36 6 M36 16 L36 18 M32 12 L30 12 M40 12 L42 12"/></g></svg>`,
  swamp: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M16 28 L32 20 L48 28 L48 44 L32 52 L16 44 Z"/><path d="M24 32 L32 28 L40 32 L40 40 L32 44 L24 40 Z" fill="#3d2914" opacity="0.2"/><path d="M8 24 L16 28"/><rect x="4" y="20" width="6" height="8"/></g></svg>`,
  desert: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M20 48 L32 24 L44 48 Z"/><path d="M28 40 L36 40"/><path d="M4 52 L60 52"/><circle cx="52" cy="48" r="4"/></g></svg>`,
  ocean: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="miter"><path d="M4 20 L12 16 L20 24 L28 16 L36 24 L44 16 L52 24 L60 20"/><path d="M4 36 L12 32 L20 40 L28 32 L36 40 L44 32 L52 40 L60 36"/><path d="M4 52 L12 48 L20 56 L28 48 L36 56 L44 48 L52 56 L60 52"/></g></svg>`,
  lake: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2"><ellipse cx="32" cy="36" rx="24" ry="16"/><ellipse cx="32" cy="36" rx="16" ry="10" fill="#3d2914" opacity="0.15"/><path d="M28 28 L32 20 L36 28 Z" stroke-width="2"/><circle cx="32" cy="27" r="0.5" fill="#3d2914"/></g></svg>`,
  plains: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M4 44 L60 44"/><path d="M8 44 L8 52 L24 52 L24 44"/><path d="M28 44 L28 36 L40 40 L48 36 L48 44"/><path d="M54 44 L54 28"/><path d="M50 34 L58 34"/></g></svg>`,
  wilderness: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M12 52 L12 28 L20 28 L20 36"/><path d="M28 52 L28 32 L36 24 L44 32 L44 52"/><rect x="48" y="48" width="8" height="6"/><path d="M56 40 L56 20"/><path d="M56 24 L64 28 L56 32"/></g></svg>`,
  // 建筑类
  castle: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M32 4 L38 20 L56 20 L42 32 L48 52 L32 40 L16 52 L22 32 L8 20 L26 20 Z"/><path d="M32 16 L36 24 L44 24 L38 30 L40 40 L32 34 L24 40 L26 30 L20 24 L28 24 Z"/><circle cx="32" cy="28" r="4" fill="#3d2914" opacity="0.3"/></g></svg>`,
  temple: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M8 28 L32 8 L56 28"/><path d="M24 20 L28 16 L32 20 L36 16 L40 20"/><path d="M16 28 L16 52"/><path d="M28 28 L28 52"/><path d="M36 28 L36 52"/><path d="M48 28 L48 52"/><path d="M12 52 L52 52"/><path d="M8 56 L56 56"/></g></svg>`,
  tower: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M24 56 L24 16 L32 4 L40 16 L40 56"/><path d="M32 4 L32 0" stroke-width="3"/><path d="M24 24 L40 24"/><path d="M24 36 L40 36"/><path d="M20 8 L16 8"/><path d="M44 8 L48 8"/></g></svg>`,
  ruins: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="miter"><path d="M12 52 L12 28" transform="rotate(-5 12 40)"/><path d="M28 52 L28 20" transform="rotate(8 28 36)"/><path d="M44 52 L44 32" transform="rotate(-10 44 42)"/><path d="M52 48 L56 44 L60 48 L56 52 Z"/></g></svg>`,
  mine: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M20 56 L20 16 L44 16 L44 56"/><path d="M20 16 L32 4 L44 16"/><path d="M20 28 L44 28"/><path d="M20 40 L44 40"/><circle cx="32" cy="10" r="4"/><path d="M32 6 L32 4 M32 14 L32 16 M28 10 L26 10 M36 10 L38 10"/></g></svg>`,
  cemetery: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="miter"><path d="M32 8 L32 52"/><path d="M20 20 L44 20"/><path d="M20 20 L12 16 L8 20 L16 24"/><path d="M44 20 L52 16 L56 20 L48 24"/><path d="M12 52 L12 44 L20 44 L20 52"/><path d="M48 52 L48 46 L56 46 L56 52"/></g></svg>`,
  dungeon: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M20 28 L28 20 L36 20 L44 28 L44 44 L36 52 L28 52 L20 44 Z"/><path d="M24 32 L32 28 L40 32 L40 40 L32 44 L24 40 Z" fill="#3d2914" opacity="0.3"/><circle cx="32" cy="36" r="6"/><path d="M32 30 L32 28 M32 42 L32 44 M26 36 L24 36 M38 36 L40 36"/></g></svg>`,
  // 特殊类
  portal: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M20 8 L44 8 L56 20 L56 52 L44 56 L20 56 L8 52 L8 20 Z"/><path d="M24 16 L40 16 L48 24 L48 48 L40 52 L24 52 L16 48 L16 24 Z"/><ellipse cx="32" cy="34" rx="10" ry="14"/><ellipse cx="32" cy="34" rx="5" ry="8"/><circle cx="12" cy="24" r="3"/><circle cx="52" cy="24" r="3"/></g></svg>`,
  shop: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M12 52 L12 24 L32 12 L52 24 L52 52"/><circle cx="32" cy="24" r="6"/><path d="M32 18 L32 16 M32 30 L32 32 M26 24 L24 24 M38 24 L40 24"/><path d="M20 36 L20 48" stroke-width="3"/><path d="M16 40 L24 40"/><path d="M44 36 L44 48" stroke-width="3"/><path d="M40 40 L48 40"/></g></svg>`,
  tavern: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M12 52 L12 24 L32 12 L52 24 L52 52"/><path d="M28 52 L28 40 L36 40 L36 52"/><rect x="16" y="32" width="8" height="8"/><rect x="40" y="32" width="8" height="8"/><circle cx="56" cy="36" r="4"/></g></svg>`,
  waystation: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M16 48 L16 24 L32 12 L48 24 L48 48"/><rect x="4" y="40" width="12" height="12"/><rect x="48" y="40" width="12" height="12"/><path d="M0 56 L64 56" stroke-width="3"/></g></svg>`,
  faction: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2" stroke-linejoin="miter"><path d="M16 56 L16 4" stroke-width="3"/><path d="M16 8 L52 8 L52 32 L16 32"/><path d="M16 20 L52 20"/><path d="M28 12 L32 8 L36 12"/><path d="M28 16 L32 12 L36 16"/><path d="M32 40 L24 44 L24 52 L32 56 L40 52 L40 44 Z"/></g></svg>`,
  poi: `<svg viewBox="0 0 64 64"><g stroke="#3d2914" fill="none" stroke-width="2.5" stroke-linejoin="miter"><circle cx="32" cy="32" r="22"/><path d="M32 8 L32 10 M32 54 L32 56 M8 32 L10 32 M54 32 L56 32"/><path d="M15 15 L17 17 M49 15 L47 17 M15 49 L17 47 M49 49 L47 47"/><circle cx="32" cy="32" r="14"/><ellipse cx="32" cy="32" rx="8" ry="5"/><circle cx="32" cy="32" r="3" fill="#3d2914"/></g></svg>`
};

// 图标风格配置
const ICON_STYLES = {
  classic: { name: '经典', desc: '原版彩色填充图标', icons: 'NODE_ICONS_CLASSIC' },
  dnd: { name: 'DND简洁', desc: '纯几何符号，圆形/三角形/直线', icons: 'NODE_ICONS_DND' },
  coc: { name: 'COC扭曲', desc: '全曲线无直线，螺旋/触手造型', icons: 'NODE_ICONS_COC' },
  w40k: { name: 'W40K机械', desc: '六边形/八边形，硬边几何', icons: 'NODE_ICONS_W40K' }
};

// 当前激活的图标风格
let currentIconStyle = 'classic';

// 获取当前图标集
function getNodeIcons() {
  switch (currentIconStyle) {
    case 'dnd': return NODE_ICONS_DND;
    case 'coc': return NODE_ICONS_COC;
    case 'w40k': return NODE_ICONS_W40K;
    default: return NODE_ICONS_CLASSIC;
  }
}

// 设置图标风格
function setIconStyle(style) {
  if (ICON_STYLES[style]) {
    currentIconStyle = style;
    return true;
  }
  return false;
}

// 获取当前图标风格
function getIconStyle() {
  return currentIconStyle;
}

// 兼容性：NODE_ICONS 指向当前激活的图标集
const NODE_ICONS = NODE_ICONS_CLASSIC;

// 节点类型尺寸缩放配置（默认值）
// 值表示相对基准大小的缩放比例（1.0 = 基准大小 = 80px）
// 影响节点的视觉大小，让地图更有层次感
// 可在设置中调节每个类型的大小
const NODE_SIZE_SCALE = {
  // 1.15 最大
  city: 1.15,       // 城市
  castle: 1.15,     // 城堡

  // 1.1 大地标
  forest: 1.1,      // 森林
  desert: 1.1,      // 沙漠
  mountain: 1.1,    // 山脉
  ocean: 1.1,       // 海洋
  wilderness: 1.1,  // 荒野

  // 1.08 中等偏大
  town: 1.08,       // 城镇
  swamp: 1.08,      // 沼泽

  // 1.05 中等
  port: 1.05,       // 港口
  temple: 1.05,     // 神殿

  // 1.0 标准
  lake: 1.0,        // 湖泊
  plains: 1.0,      // 平原
  tower: 1.0,       // 塔楼

  // 0.9 较小
  village: 0.9,     // 村庄
  ruins: 0.9,       // 废墟
  faction: 0.9,     // 势力

  // 0.85 小
  camp: 0.85,       // 营地
  mine: 0.85,       // 矿洞
  tavern: 0.85,     // 酒馆
  cemetery: 0.85,   // 墓地
  portal: 0.85,     // 传送门

  // 0.75 最小
  shop: 0.75,       // 商铺
  waystation: 0.75, // 驿站
  poi: 0.75,        // 兴趣点
  dungeon: 0.75     // 地下城
};

// 节点类型默认图标透明度配置（0-1，可在设置中调节）
const NODE_TYPE_OPACITY = {
  // 聚落类
  city: 0.45,
  town: 0.45,
  village: 0.45,
  port: 0.45,
  camp: 0.45,
  // 自然类
  forest: 0.50,
  mountain: 0.55,
  swamp: 0.45,
  desert: 0.50,
  ocean: 0.40,
  lake: 0.40,
  plains: 0.45,
  wilderness: 0.50,
  // 建筑类
  castle: 0.50,
  temple: 0.50,
  tower: 0.48,
  ruins: 0.45,
  mine: 0.45,
  cemetery: 0.45,
  dungeon: 0.45,
  // 特殊类
  portal: 0.55,
  shop: 0.42,
  tavern: 0.45,
  waystation: 0.42,
  faction: 0.48,
  poi: 0.45
};

// 节点类型海拔等级映射（1-5级）
// 用于本地推断海拔，无需AI生成
// 1=水域/低地, 2=平原, 3=普通地面, 4=高地, 5=山地/高峰
const NODE_ALTITUDE_LEVEL = {
  // 海拔1：水域/低地
  ocean: 1,
  lake: 1,
  port: 1,
  swamp: 1,

  // 海拔2：平原/低洼
  plains: 2,
  village: 2,
  camp: 2,
  waystation: 2,

  // 海拔3：普通地面（默认）
  city: 3,
  town: 3,
  forest: 3,
  tavern: 3,
  shop: 3,
  ruins: 3,
  cemetery: 3,
  faction: 3,
  poi: 3,

  // 海拔4：高地/建筑
  castle: 4,
  temple: 4,
  tower: 4,
  dungeon: 4,
  mine: 4,

  // 海拔5：山地/高峰
  mountain: 5,
  desert: 4,      // 沙漠高原
  wilderness: 4,  // 荒野高地
  portal: 5       // 传送门通常在高处
};

// 节点半径（用于边线偏移计算）
const NODE_BASE_RADIUS = 45; // 基准节点半径（像素）- 适配80px图标

// 节点类型标签
const TYPE_LABELS = {
  // 聚落类
  city: '城市', village: '村庄', town: '城镇', port: '港口', camp: '营地',
  // 自然类
  forest: '森林', mountain: '山脉', swamp: '沼泽', desert: '沙漠',
  ocean: '海洋', lake: '湖泊', plains: '平原', wilderness: '荒野',
  // 建筑类
  castle: '城堡', temple: '神殿', tower: '塔楼', ruins: '废墟',
  mine: '矿洞', cemetery: '墓地', dungeon: '地下城',
  // 特殊类
  portal: '传送门', shop: '商铺', tavern: '酒馆', waystation: '驿站',
  faction: '势力', poi: '兴趣点'
};

// 规则系统配置映射
const RULE_SYSTEM_CONFIG = {
  "dnd5e": { name: "D&D 5e", checkType: "D20+修正值 vs DC", hpStyle: "HD职业生命骰", crRange: "CR 1/8 - CR 30", keywords: "先攻、优势/劣势、豁免检定、技能检定、法术位" },
  "dnd3.5": { name: "D&D 3.5", checkType: "D20+修正值 vs DC", hpStyle: "HD生命骰+体质修正", crRange: "ECL/CR 1-20+", keywords: "BAB、豁免、专长树、法术等级0-9" },
  "pf2e": { name: "Pathfinder 2e", checkType: "D20+修正值 vs DC（四级成功）", hpStyle: "职业HP+体质修正", crRange: "等级 -1 到 25", keywords: "三动作系统、反应、专注、英雄点" },
  "pf1e": { name: "Pathfinder 1e", checkType: "D20+修正值 vs DC", hpStyle: "HD+体质修正", crRange: "CR 1/3 - CR 30", keywords: "CMB/CMD、专长、技能点、法术位" },
  "coc7": { name: "克苏鲁的呼唤 7版", checkType: "D100 ≤ 技能值（大成功/困难/极难）", hpStyle: "体质+体型/10", crRange: "无等级，致命性高", keywords: "理智值SAN、幸运、推进检定、奖励骰/惩罚骰" },
  "coc6": { name: "克苏鲁的呼唤 6版", checkType: "D100 ≤ 技能值", hpStyle: "体质+体型/2", crRange: "无等级", keywords: "理智值SAN、灵感、信用评级" },
  "swn": { name: "Stars Without Number", checkType: "2D6+修正值 vs 难度", hpStyle: "职业HD", crRange: "HD-based", keywords: "技能检定2D6、星际旅行、赛博改造、灵能" },
  "fate": { name: "FATE", checkType: "4DF+技能 vs 被动/主动对抗", hpStyle: "压力槽+后果", crRange: "叙事驱动", keywords: "形象、命运点、强迫、创造优势" },
  "pbta": { name: "PbtA系列", checkType: "2D6+属性（6-/7-9/10+）", hpStyle: "伤害轨/状态", crRange: "叙事驱动", keywords: "行动触发、软/硬动作、羁绊" },
  "wfrp": { name: "战锤幻想角色扮演", checkType: "D100 ≤ 属性/技能", hpStyle: "伤害+伤口", crRange: "黑暗幻想高致命", keywords: "腐化、命运点、职业路径" },
  "shadowrun": { name: "暗影狂奔", checkType: "D6骰池计成功数", hpStyle: "物理/晕眩伤害轨", crRange: "专业级+", keywords: "骇入矩阵、法术流失、精华值、街头声望" },
  "custom": { name: "自定义/通用", checkType: "自定", hpStyle: "自定", crRange: "自定", keywords: "通用TTRPG" }
};

// 难度层级配置
const DIFFICULTY_TIER_CONFIG = {
  "tier1": { level: "1-4级", desc: "入门冒险者，本地威胁", enemies: "地精、强盗、骷髅、低级亡灵", rewards: "金币、普通魔法物品" },
  "tier2": { level: "5-10级", desc: "区域英雄，影响一方", enemies: "食人魔、吸血鬼衍体、元素生物", rewards: "稀有魔法物品、地产" },
  "tier3": { level: "11-16级", desc: "王国守护者，大陆知名", enemies: "巨龙成年体、巫妖、深渊恶魔", rewards: "极稀有物品、爵位" },
  "tier4": { level: "17-20级", desc: "传奇人物，位面级威胁", enemies: "远古龙、大恶魔、神裔", rewards: "传说物品、神器碎片" }
};

// 默认地图数据
const DEFAULT_MAP = {
  version: 3,
  title: "未命名地图",
  style: "dark",
  scope: "region",
  createdAt: new Date().toISOString(),
  nodes: [
    { id: "start", name: "起点：旅人驿站", type: "city", x: 0, y: 0, discovered: true, summary: "冒险开始之地。", secrets: "老板认识一个失踪案的关键证人。", detailMap: "" },
    { id: "fork", name: "岔路石碑", type: "wilderness", x: 160, y: 80, discovered: true, summary: "通往不同区域的分叉点。", secrets: "夜里石碑会短暂发光，指向隐藏小径。", detailMap: "" },
  ],
  edges: [{ id: "e1", source: "start", target: "fork", label: "驿道" }]
};

// 导出配置（为兼容性保留全局变量）
window.AppConfig = {
  STORAGEKEY,
  HISTORY_MAX_LENGTH,
  COORD_RANGE,
  DEFAULT_TEMP,
  DEFAULT_MAX_TOKENS,
  DEFAULT_TIMEOUT_SEC,
  LAYOUT_ANIMATION_DELAY,
  TOAST_DURATION,
  DEBOUNCE_DELAY,
  MAX_STRING_LENGTH,
  VALID_NODE_TYPES,
  VALID_ENT_TYPES,
  VALID_ENT_KINDS,
  NODE_ICONS,
  NODE_ICONS_CLASSIC,
  NODE_ICONS_DND,
  NODE_ICONS_COC,
  NODE_ICONS_W40K,
  ICON_STYLES,
  getNodeIcons,
  setIconStyle,
  getIconStyle,
  NODE_SIZE_SCALE,
  NODE_TYPE_OPACITY,
  NODE_ALTITUDE_LEVEL,
  NODE_BASE_RADIUS,
  TYPE_LABELS,
  RULE_SYSTEM_CONFIG,
  DIFFICULTY_TIER_CONFIG,
  DEFAULT_MAP
};